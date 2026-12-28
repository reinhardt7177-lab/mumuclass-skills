// node bundle.mjs deck.html out.html → 스크립트·그림·글꼴을 모두 넣은 파일 하나
import fs from 'node:fs'; import path from 'node:path';
const [, , src, out] = process.argv; if (!out || path.resolve(src) === path.resolve(out)) throw new Error('사용법: node bundle.mjs deck.html out.html (서로 다른 이름)');
const dir = path.dirname(path.resolve(src)), M = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', gif: 'image/gif', mp3: 'audio/mpeg', mp4: 'video/mp4', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf' };
let h = fs.readFileSync(src, 'utf8').replace(/<script src="([^":]+)"><\/script>/g, (_, p) => `<script>${fs.readFileSync(path.join(dir, p), 'utf8').replace(/<\/script/g, '<\\/script')}</script>`);
const seen = new Set();
h = h.replace(/(["'(])((?!data:|https?:)[^"'()\s<>]+\.(png|jpe?g|webp|svg|gif|mp3|mp4|woff2?|ttf|otf))(?=["')])/gi, (_, a, p, e) => { const f = path.join(dir, decodeURI(p)); if (!fs.existsSync(f)) throw new Error('파일 없음: ' + p); seen.add(p); return `${a}data:${M[e.toLowerCase()]};base64,${fs.readFileSync(f).toString('base64')}`; });
const net = [...h.matchAll(/(?:src|href)=["'](https?:[^"']+\.(?:js|css|png|jpe?g|webp|woff2?))|url\(["']?(https?:[^"')]+)/gi)].map(m => m[1] || m[2]);
fs.writeFileSync(out, h); console.log(`${out} ${(h.length / 1e6).toFixed(1)}MB, 넣은 파일 ${seen.size}개` + (net.length ? `\n주의: 인터넷이 필요한 주소 ${net.join(', ')}` : ''));
