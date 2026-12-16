(() => {
  const hero = document.querySelector('[data-home-hero]');
  if (!hero) return;
  const scenes = [...hero.querySelectorAll('.food-scene')];
  if (!scenes.length) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const quiet = () => motion.matches || document.documentElement.hasAttribute('data-user-paused');
  const interval = 3000;
  let selected = Number(hero.dataset.selected) || 0;
  let timer;
  let onscreen = false;

  function updateAccentMotion() {
    hero.toggleAttribute('data-accents-paused', !onscreen || document.hidden || quiet());
  }
  function schedule() {
    clearTimeout(timer);
    const playing = onscreen && !document.hidden && !quiet();
    hero.dataset.playing = String(playing);
    if (playing) timer = setTimeout(() => show(selected + 1), interval);
  }
  function show(index) {
    selected = (index + scenes.length) % scenes.length;
    scenes.forEach((scene, i) => {
      scene.setAttribute('aria-hidden', String(i !== selected));
      scene.inert = i !== selected;
    });
    hero.dataset.selected = String(selected);
    schedule();
  }
  const applyMotionPreference = () => {
    updateAccentMotion();
    schedule();
  };
  motion.addEventListener('change', applyMotionPreference);
  window.addEventListener('breakingbread:motion', applyMotionPreference);
  document.addEventListener('visibilitychange', () => {
    schedule();
    updateAccentMotion();
  });
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    schedule();
    updateAccentMotion();
  }).observe(hero);
  show(selected);
  updateAccentMotion();
})();
