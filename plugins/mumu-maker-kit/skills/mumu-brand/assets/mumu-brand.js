// 무무클래스 공통 부품 — 로딩 화면 <mumu-splash>, 표지 아래 만든이·홈페이지·인스타 <mumu-credit>
// 어떤 앱에서도 쓰도록 라이브러리 없이 만들었다. 고칠 때는 mumu-brand 스킬의 원본을 고친다.
const HOME = 'https://www.mumuclass.kr/'
const INSTA = 'mumuclass'
const LOGO = new URL('./mumuclass.webp', import.meta.url).href

class Splash extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    // 방 주소로 바로 들어온 때처럼 로딩을 건너뛸 주소 (skip-on="room,play")
    const q = new URLSearchParams(location.search)
    if ((this.getAttribute('skip-on') ?? '').split(',').some((k) => k.trim() && q.has(k.trim()))) return this.finish()
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>
      :host { position: fixed; inset: 0; z-index: 2147483000; visibility: visible !important; animation: none !important; }
      button { --u: clamp(5px, 1vmin, 11px); position: absolute; inset: 0; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 0; padding: 0; border: 0; font-family: inherit; color: #1c1714; background: #fff9ea; cursor: pointer; user-select: none; -webkit-user-select: none; transition: opacity 260ms; }
      :host(.out) button { opacity: 0; }
      button:focus { outline: none; }
      img { width: calc(var(--u) * 17); height: calc(var(--u) * 17); border-radius: 50%; }
      b { margin-top: calc(var(--u) * 3); font-size: calc(var(--u) * 7); font-weight: 900; line-height: 1.2; letter-spacing: -0.02em; }
      i { margin: calc(var(--u) * 0.6) -0.42em 0 0; font-size: max(12px, calc(var(--u) * 2)); font-style: normal; font-weight: 700; letter-spacing: 0.42em; color: #7a2be0; }
      .bar { width: calc(var(--u) * 26); height: calc(var(--u) * 0.9); margin-top: calc(var(--u) * 3); overflow: hidden; background: #eadcf8; border-radius: 99px; }
      .bar span { display: block; height: 100%; background: #7a2be0; border-radius: 99px; transform: scaleX(0.8); transform-origin: 0 50%; animation: fill 1500ms cubic-bezier(0.2, 0.6, 0.4, 1); }
      .bar .full { transform: scaleX(1); transition: transform 420ms ease-in; }
      small { position: absolute; bottom: max(20px, calc(var(--u) * 4)); font-size: max(13px, calc(var(--u) * 2)); font-weight: 600; color: #6f6455; }
      @keyframes fill { from { transform: scaleX(0); } }
    </style><button type="button" aria-label="무무클래스. 누르면 넘어가요"><img src="${LOGO}" alt=""><b>무무클래스</b><i>MUMU CLASS</i><span class="bar"><span></span></span><small>화면을 누르면 넘어가요</small></button>`
    this.shadowRoot.querySelector('button').addEventListener('click', () => this.finish())
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
    // 표지 그림(wait-for="img/cover.webp, …")과 글꼴이 올 때까지 기다리되, 8초를 넘기지 않는다
    const art = (this.getAttribute('wait-for') ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((src) => { const im = new Image(); im.src = src; return im.decode().catch(() => {}) })
    Promise.all([sleep(1500), Promise.race([Promise.all([...art, document.fonts?.ready]), sleep(8000)])]).then(async () => {
      this.shadowRoot.querySelector('.bar span').className = 'full'
      await sleep(460)
      this.finish()
    })
  }
  finish() {
    if (this.over) return
    this.over = true
    this.classList.add('out')
    this.style.pointerEvents = 'none'
    window.dispatchEvent(new Event('mumu:done'))
    setTimeout(() => this.remove(), 280)
  }
}

class Credit extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    this.attachShadow({ mode: 'open' }).innerHTML = `<style>
      :host { display: inline-block; width: max-content; max-width: 100vw; font-size: clamp(16px, 2vmin, 26px); font-weight: 600; pointer-events: auto; }
      div { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6em; color: var(--mumu-text, inherit); white-space: nowrap; }
      span { margin-right: 0.2em; padding: 0.3em 0.7em; margin-left: var(--mumu-indent, -0.7em); background: var(--mumu-plate, none); border-radius: var(--mumu-radius, 0.6em); }
      b { font-weight: 800; }
      a { box-sizing: border-box; display: flex; align-items: center; gap: 0.45em; min-height: max(44px, 2.2em); padding: 0 0.8em 0 0.45em; font-weight: 700; color: var(--mumu-ink, #1c1714); text-decoration: none; background: var(--mumu-paper, #fff9ea); border: var(--mumu-line, 2px) solid var(--mumu-ink, #1c1714); border-radius: var(--mumu-radius, 0.6em); transition: transform 90ms, background 90ms; }
      a:hover { background: var(--mumu-hover, #ffe6a0); }
      a:active { transform: scale(0.95); }
      a:focus-visible { outline: 3px solid var(--mumu-focus, #7a2be0); outline-offset: 3px; }
      img { width: 1.5em; height: 1.5em; border-radius: 50%; }
      svg { width: 1.45em; height: 1.45em; }
      @media (max-width: 480px) { span { width: 100%; } }
    </style><div><span>made by <b>불곰코끼리</b></span><a href="${HOME}" target="_blank" rel="noopener"><img src="${LOGO}" alt="">무무클래스</a><a href="https://www.instagram.com/${INSTA}/" target="_blank" rel="noopener" aria-label="무무클래스 인스타그램"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.2" cy="6.8" r="0.7" fill="currentColor"/></svg>@${INSTA}</a></div>`
  }
}

if (!customElements.get('mumu-splash')) customElements.define('mumu-splash', Splash)
if (!customElements.get('mumu-credit')) customElements.define('mumu-credit', Credit)
