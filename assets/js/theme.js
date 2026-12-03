/* theme.js - Control de tema claro/oscuro, menú hamburguesa y foco activo para caracteres alemanes */
let lastFocusedInput = null;

document.addEventListener('focusin', (e) => {
  if (e.target && e.target.classList.contains('q-input')) {
    lastFocusedInput = e.target;
  }
});

function insertGermanChar(char) {
  if (!lastFocusedInput) {
    const firstInput = document.querySelector('.q-input');
    if (firstInput) lastFocusedInput = firstInput;
  }
  if (!lastFocusedInput) return;
  const start = lastFocusedInput.selectionStart || lastFocusedInput.value.length;
  const end = lastFocusedInput.selectionEnd || lastFocusedInput.value.length;
  const val = lastFocusedInput.value;
  lastFocusedInput.value = val.slice(0, start) + char + val.slice(end);
  lastFocusedInput.focus();
  lastFocusedInput.setSelectionRange(start + 1, start + 1);
}

document.addEventListener('DOMContentLoaded', () => {
  // 1. Tema claro / oscuro
  const toggleBtn = document.getElementById('theme-toggle');
  const saved = localStorage.getItem('umlaut-portal-theme') || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
  if (toggleBtn) {
    toggleBtn.textContent = saved === 'dark' ? 'Modo claro' : 'Modo oscuro';
    toggleBtn.addEventListener('click', () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('umlaut-portal-theme', next);
      toggleBtn.textContent = next === 'dark' ? 'Modo claro' : 'Modo oscuro';
    });
  }

  // 2. Menú hamburguesa y cajón lateral de categorías
  const menuBtn = document.getElementById('nav-menu-toggle');
  const drawer = document.getElementById('nav-drawer');
  const backdrop = document.getElementById('nav-backdrop');
  const closeBtn = document.getElementById('nav-drawer-close');

  if (menuBtn && drawer && backdrop) {
    const openMenu = () => {
      drawer.classList.add('open');
      backdrop.classList.add('open');
      menuBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
    };

    const closeMenu = () => {
      drawer.classList.remove('open');
      backdrop.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    };

    menuBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.contains('open');
      if (isOpen) closeMenu();
      else openMenu();
    });

    backdrop.addEventListener('click', closeMenu);
    if (closeBtn) closeBtn.addEventListener('click', closeMenu);

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }
});
