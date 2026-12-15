/* Seção "Ideias que saíram do papel": depoimentos grandes, um por vez.
 *
 * Edite os depoimentos aqui. Os textos entre [colchetes] são marcadores para
 * trocar pelo material real (com permissão dos clientes para exibir nome e cargo).
 * A seção trava na tela e troca de depoimento conforme a rolagem; dá para
 * ter de 1 a 6 depoimentos sem mexer em mais nada (com 1, a seção não trava).
 */
const BIANCA = {
    texto: 'Nosso cliente vê a arte na caneca antes de comprar, e o pedido fecha direto no WhatsApp. Era exatamente o que a gente precisava.',
    nome: 'Bianca Barbosa',
    cargo: 'Fundadora · dibiê',
    iniciais: 'BB',
    link: { href: 'https://dibie.com.br', texto: 'dibie.com.br' }
  };

// para adicionar novos depoimentos, crie outro objeto como o BIANCA e inclua na lista
const DEPOIMENTOS = [BIANCA];

(function () {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const R = {};

  function quote(d) {
    return '<figure class="pj-quote"><blockquote>' + esc(d.texto) + '</blockquote><figcaption><span class="pj-av" aria-hidden="true">' + esc(d.iniciais || '') + '</span><span><b>' + esc(d.nome) + '</b><br>' + esc(d.cargo) +
      (d.link ? '<span class="pj-sep"> · </span><a href="' + esc(d.link.href) + '" target="_blank" rel="noopener">' + esc(d.link.texto) + ' ↗</a>' : '') + '</span></figcaption></figure>';
  }


  R.depoimentos = function (el) {
    el.innerHTML = '<div class="pj-dep"><span class="pj-aspas" aria-hidden="true">“</span>' +
      DEPOIMENTOS.map((d, i) => '<div class="pj-dep-item" style="opacity:' + (i ? 0 : 1) + '">' + quote(d) + '</div>').join('') +
      (DEPOIMENTOS.length > 1 ? '<div class="pj-dep-dots" aria-hidden="true">' + DEPOIMENTOS.map(() => '<i></i>').join('') + '</div>' : '') + '</div>';
    if (DEPOIMENTOS.length < 2) { el.querySelector('.pj-dep').classList.add('pj-unico'); return () => {}; }
    if (!window.gsap) return () => {};
    const box = el.querySelector('.pj-dep');
    const items = [...el.querySelectorAll('.pj-dep-item')];
    const dots = [...el.querySelectorAll('.pj-dep-dots i')];
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
    dots[0].classList.add('on');
    items.forEach((it, i) => {
      if (i === 0) return;
      tl.to(items[i - 1], { opacity: 0, y: -40, duration: 0.4 }, i - 0.5)
        .fromTo(it, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.4 }, i - 0.3);
    });
    tl.set({}, {}, items.length - 0.4);
    const st = ScrollTrigger.create({
      trigger: box, start: 'center center', end: () => '+=' + (items.length * window.innerHeight * 0.6), pin: true, scrub: 0.6, animation: tl,
      onUpdate: () => { const k = Math.min(items.length - 1, Math.round(tl.time())); dots.forEach((d, i) => d.classList.toggle('on', i === k)); }
    });
    return () => { st.kill(); tl.kill(); };
  };

  function iniciar() {
    const alvo = document.getElementById('pj-alvo');
    if (!alvo) return;
    R.depoimentos(alvo);
    if (window.ScrollTrigger) requestAnimationFrame(() => ScrollTrigger.refresh());
  }
  window.BAT_PROJETOS = { iniciar };
})();
