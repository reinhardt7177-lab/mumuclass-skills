import {spawn,spawnSync} from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
export async function chrome(w=1280,h=720){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'cdp-'));
  const exe=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(x=>fs.existsSync(x)); if(!exe) throw new Error('크롬이나 엣지를 찾지 못했습니다');
  const p=spawn(exe,['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,`--window-size=${w},${h}`,'--hide-scrollbars','--no-first-run','--mute-audio','about:blank'],{stdio:'ignore'});
  const f=path.join(dir,'DevToolsActivePort'); for(let i=0;i<400&&!fs.existsSync(f);i++) await sleep(100); await sleep(200); // 느린 PC는 뜨는 데 수십 초 걸린다
  if(!fs.existsSync(f)){ if(process.platform==='win32') spawnSync('taskkill',['/PID',String(p.pid),'/T','/F'],{stdio:'ignore'}); else p.kill(); throw new Error('브라우저가 40초 안에 뜨지 않았습니다. PC가 바쁘면 잠시 뒤 다시 하세요'); }
  const port=fs.readFileSync(f,'utf8').split('\n')[0];
  const t=(await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==='page');
  const ws=new WebSocket(t.webSocketDebuggerUrl); await new Promise(r=>ws.onopen=r);
  let id=0; const wait=new Map(), logs=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data); if(m.id){const [r,j]=wait.get(m.id); wait.delete(m.id); m.error?j(new Error(m.error.message)):r(m.result)}
    else if(m.method==='Runtime.exceptionThrown') logs.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text)};
  const send=(method,params={})=>new Promise((r,j)=>{wait.set(++id,[r,j]); ws.send(JSON.stringify({id,method,params}))});
  await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});
  return {send,logs,
    go:async u=>{await send('Page.navigate',{url:u}); for(let i=0;i<150;i++){await sleep(100); if((await send('Runtime.evaluate',{expression:'document.readyState'})).result.value==='complete')break}},
    js:async x=>{const r=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true}); if(r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value},
    key:async k=>{const c={ArrowRight:39,ArrowLeft:37}[k]; for(const type of ['keyDown','keyUp']) await send('Input.dispatchKeyEvent',{type,key:k,code:k,windowsVirtualKeyCode:c})},
    shot:async(q=60)=>Buffer.from((await send('Page.captureScreenshot',{format:'jpeg',quality:q})).data,'base64'),
    close:async()=>{ // 응답 없이 끊길 수 있어 기다리는 시간을 정해 두고, 남으면 우리가 띄운 것만 끝낸다
      const gone=new Promise(r=>p.exitCode!==null?r():p.once('exit',r));
      send('Browser.close').catch(()=>{}); await Promise.race([gone,sleep(3000)]); ws.close();
      if(p.exitCode===null){ if(process.platform==='win32') spawnSync('taskkill',['/PID',String(p.pid),'/T','/F'],{stdio:'ignore',timeout:5000}); else p.kill(); }
      p.unref(); for(let i=0;i<5;i++){try{fs.rmSync(dir,{recursive:true,force:true});break}catch{await sleep(300)}} }}
}
export const sleep=ms=>new Promise(r=>setTimeout(r,ms));
