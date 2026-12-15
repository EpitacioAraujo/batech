/* Belas Artes Tech — landing page
 *
 * URL options:
 *   ?debug          debug mode: scroll stops driving the process scene and the
 *                   GSDevTools bar appears (ruler, frame steps, slow motion)
 *   ?animar         force animations even when the OS asks for reduced motion
 *   ?leve           simulate a modest device (lower canvas resolution / frame rate)
 *   ?paleta=lima    switch palette (areia, lima, terracota, oceano, ameixa,
 *                   papel, neve, menta, galeria)
 */
(function () {
  const params = new URLSearchParams(location.search);
  const paleta = params.get('paleta');
  if (paleta) document.documentElement.dataset.palette = paleta;
  const DEBUG = params.has('debug');
  // ?animar ignora a preferência do sistema por menos movimento (útil para testar)
  const FORCE = params.has('animar');
  if (FORCE) document.documentElement.classList.add('forcar-movimento');
  const REDUCE = !FORCE && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (REDUCE) {
    console.info('[Belas Artes] O sistema pediu menos movimento: animações desligadas. Use ?animar para forçar.');
    document.addEventListener('DOMContentLoaded', () => {
      const a = document.createElement('div');
      a.className = 'aviso-movimento'; a.setAttribute('role', 'status');
      const url = location.pathname + (location.search ? location.search + '&' : '?') + 'animar';
      a.innerHTML = 'O seu sistema está pedindo <b>menos movimento</b>, então as animações estão desligadas. ' +
        '<a href="' + url + '">Ver com animações</a>';
      document.body.appendChild(a);
    });
  }
  // Aparelho modesto: até 4 núcleos ou até 4 GB de memória (ou ?leve para testar).
  // As animações são as mesmas; só caem a resolução e a taxa de quadros do fundo do hero.
  const LEVE = params.has('leve') ||
    ((navigator.hardwareConcurrency || 8) <= 4 && (navigator.deviceMemory || 8) <= 4) ||
    (navigator.deviceMemory || 8) <= 2;
  if (LEVE) document.documentElement.classList.add('leve');
  const CDN = 'https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/';

  function load(src) {
    return new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = fail;
      document.head.appendChild(s);
    });
  }
  // CDN first (index.html); if it did not load, fall back to the copy in vendor/
  async function ensure(globalName, file) {
    if (window[globalName]) return;
    await load('vendor/' + file);
  }

  async function boot() {
    await ensure('gsap', 'gsap.min.js');
    await ensure('ScrollTrigger', 'ScrollTrigger.min.js');
    await ensure('MorphSVGPlugin', 'MorphSVGPlugin.min.js');
    if (DEBUG) await load(CDN + 'GSDevTools.min.js').catch(() => load('vendor/GSDevTools.min.js'));
    gsap.registerPlugin(ScrollTrigger, MorphSVGPlugin);
    heroTiles();
    pausarForaDaTela();
    services();
    processScene();
    if (window.BAT_PROJETOS) BAT_PROJETOS.iniciar();
    cenaFundo();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  /* ---------- formulário de contato: abre o WhatsApp com a mensagem escrita ----------
   * Não depende do GSAP: funciona mesmo se as animações não carregarem. */
  const WHATSAPP = '5585992761566';
  function formulario() {
    const f = document.getElementById('ct-form');
    if (!f) return;
    const msg = f.elements.mensagem, nome = f.elements.nome, erro = f.querySelector('.ct-erro');
    msg.addEventListener('input', () => { erro.textContent = ''; msg.removeAttribute('aria-invalid'); });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const texto = msg.value.trim();
      if (!texto) {
        erro.textContent = 'Escreva a sua mensagem antes de enviar.';
        msg.setAttribute('aria-invalid', 'true'); msg.focus();
        return;
      }
      const quem = nome.value.trim();
      const corpo = (quem ? 'Olá! Sou ' + quem + '.\n\n' : 'Olá!\n\n') + texto;
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(corpo), '_blank', 'noopener');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', formulario);
  else formulario();

  /* ---------- hero: grid of pixels ----------
   * Desenhado num único <canvas> em vez de 160 divs animadas: o navegador
   * recalculava o estilo dos 160 a cada quadro, mesmo com o hero fora da tela.
   * Mesma grade, mesma onda (4 s, atraso por diagonal), parado quando não aparece. */
  function heroTiles() {
    const box = document.getElementById('tiles');
    if (!box) return;
    const GAP = 6, PAD = 6, PERIOD = 4000;
    let COLS = 16, ROWS = 10, R = 8;
    const cv = document.createElement('canvas');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    box.style.display = 'block';
    box.appendChild(cv);
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dpr = 1, cor = {}, visivel = true, raf = 0, ultimo = 0;
    const lerCores = () => {
      const cs = getComputedStyle(document.documentElement);
      cor = { ac: cs.getPropertyValue('--ac').trim(), line: cs.getPropertyValue('--line').trim() };
    };
    const medir = () => {
      dpr = Math.min(window.devicePixelRatio || 1, LEVE ? 1 : 2);
      W = box.clientWidth; H = box.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    };
    const desenhar = (t) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // no celular, menos colunas (quadrados maiores) e linhas suficientes para cobrir a altura
      COLS = W < 640 ? 8 : 16; R = W < 640 ? 6 : 8;
      const cell = (W - PAD * 2 - GAP * (COLS - 1)) / COLS;
      ROWS = Math.max(10, Math.ceil((H - PAD) / (cell + GAP)));
      for (let i = 0; i < COLS * ROWS; i++) {
        const col = i % COLS, row = (i / COLS) | 0;
        const y = PAD + row * (cell + GAP);
        if (y > H) break;
        const lit = (col * 7 + row * 3) % 11 === 0;
        let a = 1;
        if (t !== null) {
          const fase = (((t - (col + row) * 180) / PERIOD) % 1 + 1) % 1;
          a = 0.08 + 0.82 * (1 - Math.cos(fase * Math.PI * 2)) / 2;
        }
        ctx.globalAlpha = a;
        ctx.fillStyle = lit ? cor.ac : cor.line;
        ctx.beginPath();
        const x = PAD + col * (cell + GAP);
        if (ctx.roundRect) ctx.roundRect(x, y, cell, cell, R); else ctx.rect(x, y, cell, cell);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    // a onda é lenta: 30 quadros por segundo bastam (20 em aparelhos modestos)
    const passo = LEVE ? 50 : 33;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (t - ultimo < passo) return;
      ultimo = t; desenhar(t);
    };
    const ligar = () => { if (!raf && visivel && !REDUCE && !document.hidden) raf = requestAnimationFrame(loop); };
    const desligar = () => { cancelAnimationFrame(raf); raf = 0; };
    lerCores(); medir(); desenhar(REDUCE ? null : 0);
    new ResizeObserver(() => { medir(); desenhar(REDUCE ? null : performance.now()); }).observe(box);
    new MutationObserver(() => { lerCores(); desenhar(REDUCE ? null : performance.now()); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['data-palette'] });
    new IntersectionObserver(([e]) => { visivel = e.isIntersecting; visivel ? ligar() : desligar(); }).observe(box);
    document.addEventListener('visibilitychange', () => (document.hidden ? desligar() : ligar()));
    ligar();
  }

  /* ---------- fundo do processo acompanha a cena ----------
   * A cena atual vem da classe sN do #stage; ela vira data-cena na seção,
   * e o CSS troca a cor de fundo e a forma atrás do palco. */
  function cenaFundo() {
    const svg = document.getElementById('stage'), sec = document.getElementById('processo');
    if (!svg || !sec) return;
    const ler = () => {
      const n = ((svg.getAttribute('class') || '').match(/\bs(\d)\b/) || [0, '1'])[1];
      if (sec.dataset.cena !== n) sec.dataset.cena = n;
    };
    new MutationObserver(ler).observe(svg, { attributes: true, attributeFilter: ['class'] });
    ler();
  }

  /* ---------- pausa o que está fora da tela ----------
   * Animações CSS em loop (letreiro, ilustrações, cenas do processo) continuam
   * gastando processador mesmo invisíveis. Cada bloco animado ganha a classe
   * "fora" quando sai da tela, e o CSS congela as animações dentro dele. */
  function pausarForaDaTela() {
    if (!('IntersectionObserver' in window)) return;
    const alvos = document.querySelectorAll('.pw-mask, .at-marquee, .zz-tela svg, #stage');
    const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('fora', !e.isIntersecting)),
      { rootMargin: '100px 0px' });
    alvos.forEach((el) => io.observe(el));
  }

  /* ---------- services: sticky list follows the panel in focus ---------- */
  function services() {
    const lista = document.querySelector('.zz-lista');
    if (!lista) return;
    const rows = [...lista.querySelectorAll('.zz-row')];
    // micro animações: cada bloco "acende" ao entrar na tela (uma vez)
    if (REDUCE || !('IntersectionObserver' in window)) rows.forEach((r) => r.classList.add('ativa'));
    else {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('ativa'); io.unobserve(e.target); }
      }), { threshold: 0.35 });
      rows.forEach((r) => io.observe(r));
    }
    // fio tracejado que liga uma tela à próxima e se desenha com a rolagem
    const fio = lista.querySelector('.zz-fio');
    const NS = 'http://www.w3.org/2000/svg';
    // um trecho por par de blocos: tracejado visível + máscara que "desenha" o trecho
    const trechos = rows.slice(0, -1).map((_, i) => {
      const mask = document.createElementNS(NS, 'mask');
      mask.id = 'zz-mask-' + i; mask.setAttribute('maskUnits', 'userSpaceOnUse');
      const m = document.createElementNS(NS, 'path');
      m.setAttribute('fill', 'none'); m.setAttribute('stroke', '#fff'); m.setAttribute('stroke-width', '8');
      mask.appendChild(m);
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('class', 'zz-fio-p'); p.setAttribute('fill', 'none');
      p.setAttribute('stroke-width', '2.5'); p.setAttribute('stroke-dasharray', '6 8');
      p.setAttribute('mask', 'url(#zz-mask-' + i + ')');
      fio.append(mask, p);
      return { m, p, len: 1, t: REDUCE ? 1 : 0 };
    });
    const aplicar = (tr) => { tr.m.style.strokeDashoffset = tr.len * (1 - tr.t); };
    const desenhar = () => {
      const base = lista.getBoundingClientRect();
      const telas = rows.map((r) => r.querySelector('.zz-tela').getBoundingClientRect());
      trechos.forEach((tr, i) => {
        const a = telas[i], b = telas[i + 1];
        const esqA = !rows[i].classList.contains('inv');
        const x1 = (esqA ? a.right - 70 : a.left + 70) - base.left, y1 = a.bottom - base.top;
        const x2 = (esqA ? b.left + 70 : b.right - 70) - base.left, y2 = b.top - base.top;
        const g = (y2 - y1) * 0.9;
        const d = 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + g) + ' ' + x2 + ' ' + (y2 - g) + ' ' + x2 + ' ' + y2;
        tr.p.setAttribute('d', d); tr.m.setAttribute('d', d);
        tr.len = tr.m.getTotalLength() || 1;
        tr.m.style.strokeDasharray = tr.len;
        aplicar(tr);
      });
    };
    desenhar();
    if (REDUCE) { addEventListener('resize', desenhar); return; }
    // cada trecho se desenha enquanto você rola do fim de um bloco até o começo do próximo
    trechos.forEach((tr, i) => {
      gsap.to(tr, {
        t: 1, ease: 'none', onUpdate: () => aplicar(tr),
        scrollTrigger: { trigger: rows[i], start: 'bottom 95%', endTrigger: rows[i + 1], end: 'top 40%', scrub: 0.6,
          onRefresh: i === 0 ? desenhar : undefined }
      });
    });
  }

  /* ---------- process: one scene that transforms, driven by scroll ---------- */
  function processScene() {
    const svg = document.getElementById('stage');
    const proc = document.getElementById('proc');
    if (!svg || !proc) return;
    const sticky = proc.firstElementChild;
    const q = (s) => svg.querySelector(s);
    const cs = getComputedStyle(document.documentElement);
    const C = (k) => cs.getPropertyValue('--' + k).trim();
    const reduce = REDUCE;

    // Mapa de tempo: a linha do tempo vai de 0 a END e a rolagem percorre ela toda.
    // Cada transição ocupa W unidades; entre elas há uma pausa curta (REST),
    // só para a cena ser percebida antes de a próxima começar.
    // Dentro da transição, cada peça se move na sua janela [d, d + dur],
    // na escala do roteiro original (L = 2,4 s por transição).
    // LK: duração real (no roteiro) da última peça de cada transição, para a
    // transformação preencher toda a sua faixa de rolagem, sem trecho parado no fim
    const LK = [1.9, 1.9, 2.25], W = 0.8, REST = 0.15, FIRST = 0.2, LAST = 0.4;
    const START = [FIRST, FIRST + W + REST, FIRST + 2 * (W + REST)];
    const END = START[2] + W + LAST;
    const MID = [FIRST / 2, START[0] + W + REST / 2, START[1] + W + REST / 2, START[2] + W + LAST / 2];
    const at = (k, d) => START[k - 1] + W * d / LK[k - 1];
    const D = (dur, k) => W * dur / LK[k - 1];
    const OUT = 'back.out(1.5)', IO = 'power2.inOut', BIN = 'back.in(1.6)', IN = 'power2.in';
    const tl = gsap.timeline({ paused: true, id: 'processo', defaults: { ease: 'none' } });

    function seq(sel, states, d, dur = 0.8, ease = OUT) {
      const el = typeof sel === 'string' ? q(sel) : sel;
      if (!el) return;
      gsap.set(el, states[0]);
      for (let k = 1; k < 4; k++) {
        if (JSON.stringify(states[k]) === JSON.stringify(states[k - 1])) continue;
        const { transformOrigin, svgOrigin, ...to } = states[k];
        tl.to(el, { ...to, duration: D(dur, k), ease }, at(k, d));
      }
    }
    const R = (x, y, w, h, rx, more) => ({ attr: Object.assign({ x, y, width: w, height: h }, rx == null ? {} : { rx }), ...(more || {}) });

    // line that crosses the scenes: scribble → cursor trail → progress bar → chart
    const P = [
      'M600 330 C 640 390, 700 450, 760 466 C 800 476, 840 480, 900 482 C 920 483, 940 484, 950 484',
      'M470 220 C 520 190, 560 260, 600 250 C 630 242, 640 290, 650 300 C 651 301, 652 303, 653 305',
      'M380 317 C 450 317, 520 317, 590 317 C 640 317, 690 317, 740 317 C 741 317, 742 317, 743 317',
      'M120 470 C 200 440, 250 455, 320 410 C 400 360, 460 390, 540 320 C 620 250, 760 220, 900 120'
    ];
    const fio = q('.fio');
    gsap.set(fio, { attr: { d: P[0] }, stroke: C('fg'), strokeWidth: 3, strokeDasharray: '2 9', opacity: 1 });
    const fioStates = [null,
      { morphSVG: P[1], stroke: C('ac'), strokeWidth: 3, strokeDasharray: '2 9', opacity: 1 },
      { morphSVG: P[2], stroke: C('s2'), strokeWidth: 10, strokeDasharray: '2 0', opacity: 1 },
      { morphSVG: P[3], stroke: C('ac'), strokeWidth: 6, strokeDasharray: '2 0', opacity: 0.5 }];
    for (let k = 1; k < 4; k++) tl.to(fio, { ...fioStates[k], duration: D(1.0, k), ease: IO }, at(k, 0.9));

    const gone = { x: -60, y: 20, scale: 0, rotation: -20 };
    seq('.wall', [{ x: 0, y: 0, scale: 1, rotation: 0, transformOrigin: '50% 50%' }, gone, gone, gone], 0.35, 0.8, BIN);
    seq('.dev', [{ x: 0, y: 0, scale: 1, svgOrigin: '0 0' }, { x: 0, y: 0, scale: 1 }, { x: 0, y: 0, scale: 1 }, { x: 0, y: 125, scale: 0.75 }], 0, 0.8, IO);

    const leg = (x1, r1, x2, r2, x3) => [
      { attr: { x: x1, y: 326, height: 168 }, rotation: r1, transformOrigin: '50% 0%' },
      { attr: { x: x2, y: 356, height: 136 }, rotation: r2 },
      { attr: { x: x3, y: 356, height: 126 }, rotation: 0 },
      { attr: { x: x3, y: 356, height: 126 }, rotation: 0 }];
    seq('.legL', leg(466, 12, 546, 16, 548), 0.4);
    seq('.legR', leg(626, -12, 566, -16, 564), 0.4);
    seq('.base', [{ scaleX: 0, transformOrigin: '50% 50%' }, { scaleX: 0 }, { scaleX: 1 }, { scaleX: 1 }], 0.5);

    seq('.fr', [R(430, 150, 240, 180, 8, { fill: C('bg'), stroke: C('fg') }), R(380, 110, 360, 250, 24, { fill: C('fg') }),
      R(350, 90, 420, 270, 16, { fill: C('fg') }), R(350, 90, 420, 270, 16, { fill: C('fg') })], 0.4);
    seq('.sc', [R(444, 164, 212, 152, 4, { fill: C('bg') }), R(398, 128, 324, 214, 8, { fill: C('s1') }),
      R(366, 106, 388, 226, 6, { fill: C('s1') }), R(366, 106, 388, 226, 6, { fill: C('s1') })], 0.4);
    const out = [{ scale: 1, transformOrigin: '50% 50%' }, { scale: 0 }, { scale: 0 }, { scale: 0 }];
    seq('.sk', out, 0, 0.3, IN);
    seq('.pl', out, 0, 0.3, IN);
    seq('.sb', [R(446, 170, 0, 0, null, { fill: C('s2') }), R(398, 154, 58, 188), R(366, 134, 70, 198), R(366, 134, 70, 198)], 0.7);
    seq('.l1', [R(470, 268, 0, 8, 4, { fill: C('line') }), R(470, 270, 150, 8), R(452, 262, 150, 10), R(452, 262, 150, 10)], 0.8);
    seq('.l2', [R(470, 284, 0, 8, 4, { fill: C('line') }), R(470, 286, 110, 8), R(452, 282, 110, 10), R(452, 282, 110, 10)], 0.85);

    // post-its: fly into the wireframe, then get their colours back
    const mix = (a, b, t) => gsap.utils.interpolate(a, b, t);
    const posts = [
      ['.p1', [112, 130, 66, 66], -5, C('ac'), [398, 128, 324, 26, 1, C('line')], [366, 106, 388, 28, 1, C('ac')], 0.15],
      ['.p2', [196, 124, 66, 66], 4, '#E9B949', [470, 170, 110, 84, 8, C('line')], [452, 148, 140, 98, 8, '#E9B949'], 0.25],
      ['.p3', [140, 214, 66, 66], 3, C('line'), [596, 170, 110, 84, 8, C('line')], [606, 148, 134, 98, 8, C('fg')], 0.35],
      ['.p4', [236, 210, 66, 66], -6, mix(C('bg'), C('ac'), 0.55), [600, 290, 106, 30, 15, C('fg')], [624, 268, 116, 34, 17, C('ac')], 0.45]];
    posts.forEach(([sel, a, rot, c1, b, c, d], i) => {
      const s3 = R(c[0], c[1], c[2], c[3], c[4], { fill: c[5], stroke: 'rgba(0,0,0,0)', rotation: 0 });
      seq(sel, [R(a[0], a[1], a[2], a[3], 4, { fill: c1, stroke: 'rgba(0,0,0,0)', strokeWidth: 2.5, rotation: rot, transformOrigin: '50% 50%' }),
        R(b[0], b[1], b[2], b[3], b[4], { fill: C('bg'), stroke: b[5], rotation: 0 }), s3, s3], d);
      // arc of the flight in the first transition
      const hop = q('.hop' + (i + 1));
      tl.to(hop, { y: -80, duration: D(0.32, 1), ease: 'power1.out' }, at(1, d))
        .to(hop, { y: 0, duration: D(0.48, 1), ease: 'power1.in' }, at(1, d + 0.32));
    });

    seq('.phone', [{ x: 560, y: 220, scale: 2.4, opacity: 0 }, { x: 560, y: 220, scale: 2.4, opacity: 0 }, { x: 560, y: 220, scale: 2.4, opacity: 0 },
      { x: 690, y: 330, scale: 1, opacity: 1 }], 0.35);
    seq('.gear', [{ x: -320, y: 80, rotation: -360 }, { x: -320, y: 80, rotation: -360 }, { x: 150, y: 150, rotation: 0 }, { x: -320, y: 150, rotation: -360 }], 0.7, 1.0, IO);
    seq('.ch1', [{ x: 653, y: 305, scale: 0 }, { x: 653, y: 305, scale: 0 }, { x: 830, y: 150, scale: 1 }, { x: 830, y: 150, scale: 0 }], 0.5);
    seq('.ch2', [{ x: 653, y: 305, scale: 0 }, { x: 653, y: 305, scale: 0 }, { x: 845, y: 250, scale: 1 }, { x: 845, y: 250, scale: 0 }], 0.65);
    seq('.pen', [{ scale: 1, transformOrigin: '0% 100%' }, { scale: 0 }, { scale: 0 }, { scale: 0 }], 0, 0.3, IN);
    seq('.cur', [{ scale: 0, transformOrigin: '0% 0%' }, { scale: 1 }, { scale: 0 }, { scale: 0 }], 1.0, 0.5);
    seq('.cli', [{ x: 330, y: 490 }, { x: 830, y: 490 }, { x: 215, y: 490 }, { x: 860, y: 490 }], 0.55, 0.9, IO);

    // lean while sliding; hop at the end
    const lean = q('.cli-lean');
    gsap.set(lean, { transformOrigin: '50% 100%', skewX: 0, y: 0, scaleY: 1 });
    [[1, 1], [2, -1]].forEach(([k, dir]) => {
      tl.to(lean, { skewX: 14 * dir, duration: D(0.36, k), ease: 'power1.out' }, at(k, 0.55))
        .to(lean, { skewX: -6 * dir, duration: D(0.31, k), ease: 'sine.inOut' }, at(k, 0.91))
        .to(lean, { skewX: 0, duration: D(0.23, k), ease: 'sine.inOut' }, at(k, 1.22));
    });
    tl.to(lean, { skewX: 12, duration: D(0.33, 3), ease: 'sine.inOut' }, at(3, 0.55))
      .to(lean, { skewX: 0, y: 6, scaleY: 0.9, duration: D(0.22, 3), ease: 'power1.out' }, at(3, 0.88))
      .to(lean, { y: -46, scaleY: 1, duration: D(0.22, 3), ease: 'power2.out' }, at(3, 1.10))
      .to(lean, { y: 0, scaleY: 0.92, duration: D(0.2, 3), ease: 'power2.in' }, at(3, 1.32))
      .to(lean, { scaleY: 1, duration: D(0.13, 3), ease: 'power1.out' }, at(3, 1.52));

    seq('.armL', [{ rotation: 135, transformOrigin: '50% 0%' }, { rotation: 100 }, { rotation: 10 }, { rotation: 160 }], 1.1, 0.5);
    seq('.armR', [{ rotation: -10, transformOrigin: '50% 0%' }, { rotation: -10 }, { rotation: -100 }, { rotation: -160 }], 1.1, 0.5);
    seq('.badge', [{ x: 690, y: 190, scale: 1.8, rotation: -20, opacity: 0 }, { x: 690, y: 190, scale: 1.8, rotation: -20, opacity: 0 },
      { x: 690, y: 190, scale: 1.8, rotation: -20, opacity: 0 }, { x: 690, y: 190, scale: 1, rotation: 0, opacity: 1 }], 1.1, 0.8, 'back.out(2)');
    seq('.spk1', [{ x: 890, y: 90, scale: 0 }, { x: 890, y: 90, scale: 0 }, { x: 890, y: 90, scale: 0 }, { x: 890, y: 90, scale: 1 }], 1.3, 0.8, 'back.out(2)');
    seq('.spk2', [{ x: 560, y: 140, scale: 0 }, { x: 560, y: 140, scale: 0 }, { x: 560, y: 140, scale: 0 }, { x: 560, y: 140, scale: 1 }], 1.45, 0.8, 'back.out(2)');

    // captions: rise into their corner window, rest, leave upwards
    const caps = [...proc.querySelectorAll('[data-cap]')];
    const nums = [...proc.querySelectorAll('[data-num]')];
    const X = 270;
    caps.forEach((c, i) => {
      gsap.set(c, { y: i === 0 ? 0 : X });
      gsap.set(nums[i], { y: i === 0 ? 0 : X * 0.3 });
      // sai no começo da transição; a próxima entra antes do fim, já assentada na pausa
      if (i > 0) {
        const t0 = START[i - 1] + W * 0.5;
        tl.to(c, { y: 0, duration: W * 0.35, ease: 'power2.out' }, t0).to(nums[i], { y: 0, duration: W * 0.35, ease: 'power2.out' }, t0);
      }
      if (i < 3) {
        tl.to(c, { y: -X, duration: W * 0.3, ease: 'power2.in' }, START[i]).to(nums[i], { y: -X * 0.3, duration: W * 0.3, ease: 'power2.in' }, START[i]);
      }
    });
    tl.set({}, {}, END);
    MID.forEach((m, i) => tl.addLabel('cena ' + (i + 1), m));

    // scene class (for the loops), accessible label and side rail
    const labels = [
      'Cena 1 de 4, Descoberta: a cliente aponta para post-its enquanto um lápis rabisca a primeira tela num cavalete.',
      'Cena 2 de 4, Protótipo: os post-its viraram blocos de um wireframe num tablet e um cursor testa o botão.',
      'Cena 3 de 4, Construção: a tela vira um monitor, ganha cor e recebe blocos de código.',
      'Cena 4 de 4, Evolução: o sistema está no ar no monitor e no celular, a linha vira um gráfico subindo e a cliente comemora.'];
    const rail = [...proc.querySelectorAll('[data-go]')];
    let scene = -1;
    function setScene(s) {
      if (s === scene) return;
      scene = s;
      svg.setAttribute('class', 'st s' + (s + 1));
      svg.setAttribute('aria-label', labels[s]);
      rail.forEach((b, i) => {
        const pill = b.firstElementChild;
        pill.style.height = i === s ? '34px' : '12px';
        pill.style.background = i === s ? 'var(--ac)' : 'var(--line)';
      });
    }
    const sceneAt = (t) => START.reduce((s, st) => s + (t >= st + W / 2 ? 1 : 0), 0);
    tl.eventCallback('onUpdate', () => setScene(sceneAt(tl.time())));
    setScene(0);

    if (DEBUG && window.GSDevTools) {
      GSDevTools.create({ animation: tl, globalSync: false, timeScale: 1, css: { zIndex: 9999 } });
      rail.forEach((b, i) => b.addEventListener('click', () => tl.tweenTo(MID[i])));
      return;
    }

    const stickyTop = () => parseFloat(getComputedStyle(sticky).top) || 0;
    const st = ScrollTrigger.create({
      trigger: proc,
      start: () => 'top ' + stickyTop() + 'px',
      end: () => 'bottom ' + (stickyTop() + sticky.offsetHeight) + 'px',
      animation: reduce ? null : tl,
      scrub: reduce ? false : 0.6,
      onUpdate: reduce ? (self) => {
        tl.time(MID[sceneAt(self.progress * END)]);
      } : undefined
    });
    rail.forEach((b, i) => b.addEventListener('click', () => {
      window.scrollTo({ top: st.start + (st.end - st.start) * MID[i] / END, behavior: 'smooth' });
    }));
  }
})();
