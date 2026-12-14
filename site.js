(() => {
  const menu = document.querySelector('#menu-button');
  const nav = document.querySelector('#nav');
  const mobile = matchMedia('(max-width: 780px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const setMenu = open => menu.setAttribute('aria-expanded', String(open));
  const menuOpen = () => menu.getAttribute('aria-expanded') === 'true';

  menu.hidden = false;
  menu.addEventListener('click', () => setMenu(!menuOpen()));
  nav.addEventListener('click', () => setMenu(false));
  mobile.addEventListener('change', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuOpen()) {
      setMenu(false);
      menu.focus();
    }
  });
  for (const type of ['pointerdown', 'focusin']) {
    document.addEventListener(type, event => {
      if (!event.target.closest('header')) setMenu(false);
    });
  }

  // The static cover works without JavaScript and stays in place on slow links.
  const bg = document.querySelector('#flyby');
  const motion = document.querySelector('#motion');
  const cinema = document.querySelector('#cinema');
  const player = document.querySelector('#player');
  let allowMotion = !reducedMotion.matches && !navigator.connection?.saveData;
  let inView = true;

  function motionLabel() {
    motion.setAttribute('aria-label', allowMotion ? 'Pause background animation' : 'Play background animation');
    motion.querySelector('use').setAttribute('href', allowMotion ? '#pause' : '#play');
  }

  function updateFlyby() {
    motionLabel();
    if (!allowMotion || !inView || document.hidden || cinema.open) {
      bg.pause();
      return;
    }
    if (!bg.hasAttribute('src')) bg.src = bg.dataset.src;
    bg.play().catch(error => {
      if (error.name === 'AbortError') return;
      allowMotion = false;
      motionLabel();
    });
  }

  motion.hidden = false;
  bg.addEventListener('playing', () => bg.classList.add('ready'));
  bg.addEventListener('error', () => {
    bg.classList.remove('ready');
    motion.hidden = true;
  });
  motion.addEventListener('click', () => {
    allowMotion = !allowMotion;
    updateFlyby();
  });
  reducedMotion.addEventListener('change', () => {
    allowMotion = !reducedMotion.matches;
    updateFlyby();
  });
  document.addEventListener('visibilitychange', updateFlyby);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateFlyby();
    });
    observer.observe(bg);
  }
  updateFlyby();

  // Keep ordinary MP4 links for browsers without dialog support.
  if (typeof cinema.showModal === 'function') {
    const title = document.querySelector('#film-title');
    const direct = cinema.querySelector('#direct');
    const posters = new Map([...document.querySelectorAll('.film')].map(link =>
      [link.href, link.querySelector('img').src]));
    for (const link of document.querySelectorAll('.film-link')) {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        title.textContent = link.dataset.name;
        if (posters.has(link.href)) player.poster = posters.get(link.href);
        direct.href = player.src = link.href;
        cinema.showModal();
        updateFlyby();
        player.play().catch(() => { /* Native controls and direct link remain available. */ });
      });
    }
    cinema.querySelector('button').addEventListener('click', () => cinema.close());
    cinema.addEventListener('click', event => {
      if (event.target !== cinema) return;
      const box = cinema.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) cinema.close();
    });
    cinema.addEventListener('close', () => {
      player.pause();
      player.removeAttribute('src');
      player.removeAttribute('poster');
      player.load();
      updateFlyby();
    });
  }

  // Build the selector from the visible mission headings to keep static fallback.
  const tabs = document.querySelector('#mission-list');
  const panels = [...document.querySelectorAll('.mission-panels article')];
  const buttons = panels.map((panel, i) => {
    const label = panel.querySelector('h3').textContent;
    const number = String(i + 1).padStart(2, '0');
    const tab = document.createElement('button');
    const serial = document.createElement('span');
    serial.textContent = number;
    tab.append(serial, label);
    tab.id = 'tab-' + panel.id;
    tab.setAttribute('aria-label', number + ' ' + label);
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    tabs.append(tab);
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const count = panels.length;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const next = {
        ArrowUp: (i + count - 1) % count,
        ArrowDown: (i + 1) % count,
        ArrowLeft: (i + count - 1) % count,
        ArrowRight: (i + 1) % count,
        Home: 0,
        End: count - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      select(next);
      buttons[next].focus();
    });
    return tab;
  });
  function select(index) {
    buttons.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
  }
  function orientation() {
    tabs.setAttribute('aria-orientation', mobile.matches ? 'horizontal' : 'vertical');
  }
  tabs.setAttribute('role', 'tablist');
  mobile.addEventListener('change', orientation);
  orientation();
  tabs.hidden = false;
  tabs.parentElement.classList.add('enhanced');
  // A link to a specific chapter should reveal that panel even when hidden.
  function chapterFromHash() {
    const index = panels.findIndex(panel => '#' + panel.id === location.hash);
    if (index < 0) return false;
    select(index);
    tabs.parentElement.scrollIntoView({block: 'center', behavior: 'instant'});
    return true;
  }
  window.addEventListener('hashchange', chapterFromHash);
  if (!chapterFromHash()) select(0);
})();
