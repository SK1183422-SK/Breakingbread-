(() => {
  const hero = document.querySelector('[data-home-hero]');
  if (!hero) return;
  const scenes = [...hero.querySelectorAll('.food-scene')];
  const count = hero.querySelector('.food-count');
  const name = hero.querySelector('.food-name');
  const destination = hero.querySelector('.food-destination');
  const toggle = hero.querySelector('.slideshow-toggle');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => motion.matches || document.documentElement.hasAttribute('data-user-paused');
  const foods = [
    { name: 'Country sourdough', link: '#approach', cta: 'Our approach to food' },
    { name: 'Margherita', link: 'pizza-pasta/index.html', cta: 'Visit the Italian kitchen' },
    { name: 'Tiramisu', link: 'dessert-coffee/index.html', cta: 'Visit the espresso bar' },
  ];
  let selected = 2;
  let playing = false;
  let timer;
  let onscreen = true;

  function updateAccentMotion() {
    hero.toggleAttribute('data-accents-paused', !onscreen || document.hidden || quiet());
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && onscreen && !document.hidden && !quiet()) {
      timer = setTimeout(() => show(selected + 1), 7000);
    }
  }
  function show(index) {
    selected = (index + foods.length) % foods.length;
    scenes.forEach((scene, i) => {
      scene.setAttribute('aria-hidden', String(i !== selected));
      scene.inert = i !== selected;
    });
    hero.dataset.selected = String(selected);
    count.replaceChildren(document.createTextNode(`0${selected + 1} `));
    const total = document.createElement('span');
    total.textContent = '/ 03';
    count.append(total);
    name.textContent = foods[selected].name;
    destination.href = foods[selected].link;
    destination.querySelector('span').textContent = foods[selected].cta;
    schedule();
  }
  function setPlaying(value) {
    playing = value;
    hero.dataset.playing = String(value);
    toggle.setAttribute('aria-label', quiet() ? 'Show next food' : value ? 'Pause food slideshow' : 'Play food slideshow');
    toggle.setAttribute('aria-pressed', String(value));
    schedule();
  }
  hero.querySelectorAll('[data-change]').forEach(button => {
    button.addEventListener('click', () => {
      setPlaying(false);
      show(selected + Number(button.dataset.change));
    });
  });
  toggle.addEventListener('click', () => {
    if (quiet()) show(selected + 1);
    else setPlaying(!playing);
  });
  hero.querySelector('.food-picker').addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    setPlaying(false);
    show(event.key === 'Home' ? 0 : event.key === 'End' ? 2 : selected + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  const applyMotionPreference = () => {
    if (quiet()) setPlaying(false);
    toggle.setAttribute('aria-label', quiet() ? 'Show next food' : playing ? 'Pause food slideshow' : 'Play food slideshow');
    updateAccentMotion();
  };
  motion.addEventListener('change', applyMotionPreference);
  window.addEventListener('breakingbread:motion', applyMotionPreference);
  applyMotionPreference();
  document.addEventListener('visibilitychange', () => {
    schedule();
    updateAccentMotion();
  });
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    schedule();
    updateAccentMotion();
  }).observe(hero);

})();
