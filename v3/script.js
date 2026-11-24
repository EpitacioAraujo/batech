const WHATSAPP_NUMBER = "5588997761060";
const WHATSAPP_MSG = encodeURIComponent("Olá! Vim pelo site e quero falar sobre um projeto.");

document.getElementById('year').textContent = new Date().getFullYear();

const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${WHATSAPP_MSG}`;
['navWhats','navWhatsDesktop','heroWhats','ctaWhats'].forEach(id=>{
  const el = document.getElementById(id);
  if(el) el.href = waLink;
});

const toggle = document.getElementById('menuToggle');
const links = document.getElementById('navLinks');
toggle.addEventListener('click', ()=>{
  const isOpen = links.classList.toggle('open');
  toggle.setAttribute('aria-expanded', isOpen);
});
links.querySelectorAll('a').forEach(a=>a.addEventListener('click', ()=>{
  links.classList.remove('open');
  toggle.setAttribute('aria-expanded', 'false');
}));

const observer = new IntersectionObserver((entries)=>{
  entries.forEach(entry=>{
    if(entry.isIntersecting){
      entry.target.classList.add('in');
      observer.unobserve(entry.target);
    }
  });
}, {threshold:.15});
document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
