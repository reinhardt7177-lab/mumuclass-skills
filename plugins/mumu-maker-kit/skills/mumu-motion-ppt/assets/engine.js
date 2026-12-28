/* 움직이는 PPT 엔진. 의존성 없음(Web Animations API).
   상태 = 처음부터 그 박자까지 set/off를 차례로 겹친 결과. 그래서 뒤로 가기·건너뛰기가 저절로 맞는다. */
(() => {
  const W = 1920, H = 1080;
  const EASE = { out: 'cubic-bezier(.16,1,.3,1)', inout: 'cubic-bezier(.65,0,.35,1)', in: 'cubic-bezier(.5,0,.9,.4)', snap: 'cubic-bezier(.9,0,.1,1)',
    spring: 'linear(0,.28 11%,.73 23%,1.02 34%,1.1 43%,1.07 53%,1.01 66%,.985 76%,1)' };
  const POSE = { x: W / 2, y: H / 2, s: 1, sx: 1, sy: 1, r: 0, o: 1, z: 1 };
  const FROM = { // 등장: 도착 자세에서 얼마나 벗어난 곳에서 시작하는가
    fade: {}, pop: { s: .2, e: 'spring', d: 600 }, rise: { dy: 90 }, drop: { dy: -420, e: 'spring', d: 750 }, left: { dx: -520, d: 750 }, right: { dx: 520, d: 750 },
    fold: { sy: .02, e: 'spring', d: 700, solid: 1 }, wipe: { clip: 'inset(0 100% 0 0)', e: 'inout', d: 650, solid: 1 }, stamp: { s: 2.4, e: 'snap', d: 340 } };
  const D = window.DECK, q = new URLSearchParams(location.search);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (cls, p) => { const e = document.createElement('div'); e.className = cls; p.append(e); return e; };
  const stage = mk('stage', document.body), world = mk('world', stage), ui = mk('ui', stage), laser = mk('laser', stage), black = mk('black', stage);
  const el = {}, beats = [];

  for (const [id, a] of Object.entries(D.actors)) {
    const o = mk('actor ' + (a.cls || ''), a.ui ? ui : world), i = mk('in', o);
    o.id = 'a-' + id; o.style.width = a.w ? a.w + 'px' : 'max-content';
    if (a.img) { const m = new Image(); m.src = a.img; m.alt = a.alt || ''; m.draggable = false; i.append(m); } else i.innerHTML = a.html || '';
    el[id] = { o, i, a };
  }
  let acc = {}, cam = { x: W / 2, y: H / 2, s: 1 }, bg = '#fff';
  D.scenes.forEach((s, si) => {
    if (s.clear) for (const k in acc) if (!(s.keep || []).includes(k)) delete acc[k];
    bg = s.bg || bg; cam = { ...cam, ...s.cam };
    s.beats.forEach((b, bi) => {
      for (const k of b.off || []) delete acc[k];
      const move = {};
      for (const [k, v] of Object.entries(b.set || {})) {
        if (!el[k]) throw new Error(`"${s.name}" ${bi + 1}박자: 등록하지 않은 배우 "${k}"`);
        const { d, delay, e, arc, from, ...pose } = v; move[k] = { d, delay, e, arc, from };
        acc[k] = { ...(acc[k] || POSE), ...pose };
      }
      cam = { ...cam, ...b.cam };
      beats.push({ si, bi, name: s.name || '', bg, cam: { ...cam }, st: structuredClone(acc), move, note: b.note || '' });
    });
  });

  const tf = p => `translate(-50%,-50%) translate(${p.x}px,${p.y}px) rotate(${p.r}deg) scale(${p.s * p.sx},${p.s * p.sy})`;
  const camTf = c => `translate(${W / 2}px,${H / 2}px) scale(${c.s}) translate(${-c.x}px,${-c.y}px)`;
  let cur = -1, run = [];
  const play = (n, fr, opt) => { const a = n.animate(fr, { fill: 'both', ...opt }); run.push(a); return a; };
  const rest = (n, p) => { n.style.transform = tf(p); n.style.opacity = p.o; n.style.zIndex = p.z; n.style.visibility = 'visible'; };

  function go(n, still) {
    n = Math.max(0, Math.min(beats.length - 1, n)); if (n === cur) return;
    run.forEach(a => a.cancel()); run = [];
    const B = beats[n], P = beats[cur], fwd = n === cur + 1; still ||= calm || !P;
    if (!P && !q.has('b') && !calm) still = false; // 첫 박자도 등장 연출을 보여 준다
    for (const id in el) {
      const { o } = el[id], to = B.st[id], was = P?.st[id], m = (fwd && B.move[id]) || {};
      if (to) rest(o, to); else o.style.visibility = 'hidden';
      if (still) continue;
      if (to && was) {
        if (tf(to) === tf(was) && to.o === was.o) continue;
        const f = [{ transform: tf(was), opacity: was.o }, { transform: tf(to), opacity: to.o }], opt = { duration: m.d || 800, delay: m.delay || 0, easing: EASE[m.e || 'inout'] };
        if (m.arc) { // 포물선: 위치만 24등분해 위로 띄운다
          const N = 24; f.length = 0;
          for (let k = 0; k <= N; k++) { const t = k / N, c = { z: to.z }; for (const p in POSE) c[p] = was[p] + (to[p] - was[p]) * t; c.y -= m.arc * 4 * t * (1 - t); f.push({ transform: tf(c), opacity: c.o }); }
        }
        play(o, f, opt);
      } else if (to) {
        const F = FROM[fwd ? m.from || 'fade' : 'fade']; if (!F) throw new Error(`없는 등장 방식 "${m.from}" (${id})`);
        const c = { ...to, x: to.x + (F.dx || 0), y: to.y + (F.dy || 0), s: to.s * (F.s || 1), sy: to.sy * (F.sy || 1) };
        if (F.sy) { const h = o.offsetHeight * to.s * to.sy / 2; c.y += h * (1 - F.sy); } // fold: 바닥을 붙이고 세운다
        const opt = { duration: m.d || F.d || 480, delay: m.delay || 0, easing: EASE[m.e || F.e || 'out'] };
        play(o, [{ transform: tf(c), ...(F.clip && { clipPath: F.clip }) }, { transform: tf(to), ...(F.clip && { clipPath: 'inset(0 0 0 0)' }) }], opt);
        play(o, [{ opacity: 0 }, { opacity: to.o }], { duration: F.solid ? 1 : Math.min(260, opt.duration), delay: opt.delay });
      } else if (was) {
        // 숨김이 기본이고 나가는 동안만 보인다: 끝났다는 신호를 놓쳐도 남지 않는다
        play(o, [{ transform: tf(was), opacity: was.o, visibility: 'visible' }, { transform: tf({ ...was, s: was.s * .94 }), opacity: 0, visibility: 'visible' }], { duration: 260, easing: EASE.in, fill: 'none' });
      }
    }
    world.style.transform = camTf(B.cam); stage.style.background = B.bg;
    if (!still && P) {
      if (camTf(P.cam) !== camTf(B.cam)) play(world, [{ transform: camTf(P.cam) }, { transform: camTf(B.cam) }], { duration: 1100, easing: EASE.inout });
      if (P.bg !== B.bg && !/gradient|url/.test(P.bg + B.bg)) play(stage, [{ backgroundColor: P.bg }, { backgroundColor: B.bg }], { duration: 700, easing: EASE.inout });
    }
    cur = n; dispatchEvent(new CustomEvent('beat', { detail: { n, total: beats.length, scene: B.si, scenes: D.scenes.length } })); presenter();
  }

  const IDLE = { breathe: [{ transform: 'scale(1,1)' }, { transform: 'scale(1.012,.985)' }], float: [{ transform: 'translateY(-9px)' }, { transform: 'translateY(9px)' }], sway: [{ transform: 'rotate(-1.6deg)' }, { transform: 'rotate(1.6deg)' }] };
  if (!calm && !q.has('b')) Object.values(el).forEach(({ i, a }, k) => a.idle && i.animate(IDLE[a.idle], { duration: 1700 + k * 230 % 900, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));

  // 발표자 창: 빈 창에 직접 그려서 file:// 에서도 된다
  let pw, t0;
  function presenter(open) {
    if (open) {
      pw = window.open('', 'presenter', 'width=900,height=640'); if (!pw) return; t0 = Date.now();
      pw.document.body.innerHTML = '<style>body{margin:0;padding:32px;background:#16181d;color:#f3f3f0;font:28px/1.6 sans-serif;word-break:keep-all}#h{display:flex;justify-content:space-between;font-size:20px;color:#a9adb8}#n{margin:24px 0;white-space:pre-wrap}#x{border-top:1px solid #444;padding-top:16px;font-size:20px;color:#a9adb8}</style><div id=h><span id=p></span><span id=t></span></div><div id=n></div><div id=x></div>';
      pw.document.title = '발표자 창'; pw.onkeydown = key;
      const iv = setInterval(() => { if (pw.closed) return clearInterval(iv); const s = (Date.now() - t0) / 1000 | 0; pw.document.getElementById('t').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; }, 500);
    }
    if (!pw || pw.closed) return; const B = beats[cur], N = beats[cur + 1], g = i => pw.document.getElementById(i);
    g('p').textContent = `${B.si + 1}. ${B.name}  ·  ${cur + 1}/${beats.length}`; g('n').textContent = B.note || '(적어 둔 말 없음)'; g('x').textContent = N ? `다음: ${N.note.split('\n')[0] || N.name}` : '마지막입니다';
  }
  let list;
  function overview() {
    if (list) { list.remove(); list = null; return; }
    list = mk('list', stage);
    D.scenes.forEach((s, si) => { const b = document.createElement('button'); b.textContent = `${si + 1}. ${s.name || ''}`; if (si === beats[cur].si) b.setAttribute('aria-current', 'true'); b.onclick = e => { e.stopPropagation(); overview(); go(beats.findIndex(x => x.si === si), true); }; list.append(b); });
  }
  function key(e) {
    if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { if (list && k === 'Enter') return; go(cur + 1); } else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) go(cur - 1);
    else if (k === 'Home') go(0, true); else if (k === 'End') go(beats.length - 1, true); else if (k === 'Escape' && list) overview();
    else ({ KeyF: () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(), KeyS: () => presenter(true), KeyO: overview, KeyL: () => stage.classList.toggle('lz'), KeyB: () => black.classList.toggle('on') })[e.code]?.();
    if (k === ' ' || k.startsWith('Page')) e.preventDefault();
  }
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(${(innerWidth - W * s) / 2}px,${(innerHeight - H * s) / 2}px) scale(${s})`; stage._s = s; };
  addEventListener('resize', fit); addEventListener('keydown', key); fit();
  stage.addEventListener('click', e => { if (!e.target.closest('a,button,input,textarea,[data-stay]') && !getSelection().toString()) go(cur + 1); });
  addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); laser.style.transform = `translate(${(e.clientX - r.left) / stage._s}px,${(e.clientY - r.top) / stage._s}px)`; });

  document.title = D.title || document.title;
  window.deck = { go, beats, get cur() { return cur; }, el, ready: Promise.all([document.fonts.ready, ...[...document.images].map(m => m.decode().catch(() => { m.dataset.broken = 1; }))]).then(() => { const b = +q.get('b'); go(b ? b - 1 : 0, !!b); return true; }) };
})();
