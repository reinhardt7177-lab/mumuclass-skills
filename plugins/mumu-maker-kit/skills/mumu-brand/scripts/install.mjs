// 앱 폴더에 무무 공통 부품을 넣는다: node install.mjs <앱 폴더> [--wait img/cover.webp] [--skip-on room]
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
const [dir, ...rest] = process.argv.slice(2)
if (!dir || !existsSync(dir)) { console.error('앱 폴더를 찾을 수 없습니다:', dir); process.exit(1) }
const opt = (n) => { const i = rest.indexOf(n); return i < 0 ? '' : (rest[i + 1] ?? '').replace(/["<>&]/g, '') }
const app = resolve(dir), here = dirname(fileURLToPath(import.meta.url)), assets = join(here, '..', 'assets')
const hasPublic = existsSync(join(app, 'public')) || existsSync(join(app, 'package.json'))
const to = join(app, hasPublic ? 'public' : '.', 'mumu')
mkdirSync(to, { recursive: true })
for (const f of ['mumu-brand.js', 'mumuclass.webp']) copyFileSync(join(assets, f), join(to, f))
console.log('부품을 넣었습니다:', to)
const page = join(app, 'index.html')
if (!existsSync(page)) { console.log('index.html이 없습니다. SKILL.md의 "Next.js" 항목대로 직접 넣으세요.'); process.exit(0) }
let html = readFileSync(page, 'utf8')
if (html.includes('<mumu-splash')) { console.log('로딩 화면은 이미 들어 있어 index.html은 그대로 두었습니다.'); process.exit(0) }
if (!/<\/head>/i.test(html) || !/<body[^>]*>/i.test(html)) { console.error('index.html에 head나 body가 없어 고치지 않았습니다.'); process.exit(1) }
const nl = html.includes('\r\n') ? '\r\n' : '\n'
const at = [opt('--wait') && ` wait-for="${opt('--wait')}"`, opt('--skip-on') && ` skip-on="${opt('--skip-on')}"`].filter(Boolean).join('')
// Vite는 public의 파일을 /로 적어야 배포 주소(base)에 맞게 바꿔 준다
const vite = readdirSync(app).some((f) => f.startsWith('vite.config'))
// 부품이 오기 전 잠깐 앱이 비치지 않게 가린다. 부품을 못 받아도 4초 뒤에는 저절로 걷힌다
const head = ['    <style>mumu-splash { position: fixed; inset: 0; z-index: 2147483000; background: #fff9ea; animation: mumu-off 0s 4s forwards; } @keyframes mumu-off { to { visibility: hidden; } }</style>', '    <script type="module" src="' + (vite ? '/' : './') + 'mumu/mumu-brand.js"></script>'].join(nl)
html = html.replace(/<\/head>/i, (m) => `${head.trimStart().replace(/^/, '  ')}${nl}  ${m}`).replace(/<body[^>]*>/i, (m) => `${m}${nl}    <mumu-splash${at}></mumu-splash>`)
writeFileSync(page, html)
console.log('index.html에 로딩 화면을 넣었습니다. 표지에는 <mumu-credit></mumu-credit>을 직접 놓으세요.')
