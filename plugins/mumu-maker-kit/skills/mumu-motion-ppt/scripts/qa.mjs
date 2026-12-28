// node qa.mjs deck.html  → 모든 박자를 찍고 자동 점검. 결과: qa/001.jpg…, qa/sheet.jpg
import { chrome } from './cdp.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const f = path.resolve(process.argv[2]), out = path.join(path.dirname(f), 'qa'), url = pathToFileURL(f).href;
fs.mkdirSync(out, { recursive: true }); for (const x of fs.readdirSync(out)) if (/^(\d{3}|sheet)\.jpg$/.test(x)) fs.unlinkSync(path.join(out, x));
const b = await chrome(1920, 1080), bad = [];
try {
  await b.go(url + '?b=1'); if (b.logs.length) throw new Error(b.logs.join('\n')); await b.js('deck.ready');
  const n = await b.js('deck.beats.length');
  for (const m of await b.js("[...document.querySelectorAll('[data-broken]')].map(m=>m.getAttribute('src').slice(0,80))")) bad.push(`그림이 열리지 않음: ${m}`);
  for (let i = 0; i < n; i++) {
    await b.js(`deck.go(${i},true)`);
    const r = await b.js(`(()=>{const B=deck.beats[${i}],o=[],t=[];const vis=Object.keys(B.st).filter(k=>B.st[k].o>.05);
      const lum=c=>{const a=c.match(/[\\d.]+/g).map(Number);return [.2126,.7152,.0722].reduce((s,w,i)=>{const v=a[i]/255;return s+w*(v<=.03928?v/12.92:((v+.055)/1.055)**2.4)},0)};
      for(const id of vis){const {o:n,a}=deck.el[id];const w=document.createTreeWalker(n,4);let x;const rs=[];let ch=0,min=999;
        while(x=w.nextNode()){if(!x.data.trim())continue;const g=document.createRange();g.selectNodeContents(x);const r=g.getBoundingClientRect();if(!r.width)continue;rs.push(r);ch+=x.data.trim().length;
          const cs=getComputedStyle(x.parentElement),px=parseFloat(cs.fontSize)*B.st[id].s*(a.ui?1:B.cam.s);if(px<min)min=px;
          let p=x.parentElement,bg;while(p){const c=getComputedStyle(p);if(c.backgroundImage!=='none'){bg=null;break}if(!/, 0\\)|transparent/.test(c.backgroundColor)){bg=c.backgroundColor;break}p=p.parentElement}
          if(bg){const l1=lum(cs.color),l2=lum(bg),k=(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);if(k<(px>=48?3:4.5))o.push(id+': 대비 '+k.toFixed(1)+':1 ('+x.data.trim().slice(0,12)+')')}}
        if(!rs.length)continue;const R={l:Math.min(...rs.map(r=>r.left)),t:Math.min(...rs.map(r=>r.top)),r:Math.max(...rs.map(r=>r.right)),b:Math.max(...rs.map(r=>r.bottom))};
        const offstage=R.r<0||R.l>1920||R.b<0||R.t>1080; if(offstage||a.bleed)continue;
        if(R.l<32||R.t<24||R.r>1888||R.b>1056)o.push(id+': 글이 화면 가장자리에 걸림');if(min<28)o.push(id+': 글자 '+Math.round(min)+'px (28 이상)');
        if(!a.long&&ch>60)o.push(id+': 글 '+ch+'자 (60자 안. 실습 화면이면 long:true)');t.push([id,R])}
      for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){const [p,A]=t[i],[q,C]=t[j],w=Math.min(A.r,C.r)-Math.max(A.l,C.l),h=Math.min(A.b,C.b)-Math.max(A.t,C.t);if(w>6&&h>6)o.push(p+' × '+q+': 글끼리 겹침')}
      for(const k in B.move){const m=B.move[k];if((m.d||600)+(m.delay||0)>1800)o.push(k+': 움직임이 1.8초를 넘음')}
      return [...new Set(o)]})()`);
    r.forEach(x => bad.push(`${i + 1}박자 ${x}`));
    fs.writeFileSync(path.join(out, String(i + 1).padStart(3, '0') + '.jpg'), await b.shot(80));
  }
  // 앞뒤로 넘겨 도착한 모습이 바로 연 모습과 같은지: 엔진이 어긋나면 발표 중에만 드러난다
  const walk = `(()=>{const o=[],N=deck.beats.length;const at=(i,w)=>{deck.go(i);document.getAnimations().forEach(a=>{if(a.effect.getTiming().iterations!==Infinity)a.finish()});
    for(const [k,v] of Object.entries(deck.el)){const c=getComputedStyle(v.o),on=c.visibility==='visible',p=deck.beats[i].st[k];if(on!==!!p)o.push((i+1)+'박자 '+k+': '+w+' 넘겼을 때 '+(on?'남아 있음':'사라짐'));else if(p&&Math.abs(+c.opacity-p.o)>.01)o.push((i+1)+'박자 '+k+': '+w+' 넘겼을 때 투명도가 다름')}};
    deck.go(0,true);for(let i=1;i<N;i++)at(i,'앞으로');for(let i=N-2;i>=0;i--)at(i,'뒤로');return o})()`;
  bad.push(...await b.js(walk));
  const c = 5, w = 380, cells = Array.from({ length: n }, (_, i) => `<figure><img src="${pathToFileURL(path.join(out, String(i + 1).padStart(3, '0') + '.jpg')).href}"><figcaption>${i + 1}</figcaption></figure>`).join('');
  const sh = path.join(out, 'sheet.html'); fs.writeFileSync(sh, `<style>body{margin:0;background:#333;display:grid;grid-template-columns:repeat(${c},${w}px);gap:4px}figure{margin:0;position:relative}img{width:100%;display:block}figcaption{position:absolute;left:0;top:0;background:#000;color:#fff;font:14px sans-serif;padding:2px 6px}</style>${cells}`);
  await b.send('Emulation.setDeviceMetricsOverride', { width: c * w + 16, height: Math.ceil(n / c) * 218, deviceScaleFactor: 1, mobile: false }); await b.go(pathToFileURL(sh).href); fs.writeFileSync(path.join(out, 'sheet.jpg'), await b.shot(82)); fs.unlinkSync(sh);
  b.logs.forEach(x => bad.push('스크립트 오류: ' + x)); console.log(`${n}박자 확인, 문제 ${bad.length}개\n` + bad.join('\n'));
} finally { await b.close(); }
process.exitCode = bad.length ? 1 : 0;
