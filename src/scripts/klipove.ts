const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const autoplay = !calm && !saveData;

const boxes = [...document.querySelectorAll<HTMLElement>('[data-klip]')];

function videoIn(box: HTMLElement): HTMLVideoElement {
  const existing = box.querySelector('video');
  if (existing) return existing;
  const video = document.createElement('video');
  Object.assign(video, { src: box.dataset.klip, muted: true, loop: true, playsInline: true });
  video.setAttribute('aria-hidden', 'true');
  const button = box.querySelector('button')!;
  const sync = () => {
    box.toggleAttribute('data-varvi', !video.paused);
    button.setAttribute('aria-label', `${video.paused ? 'Пусни' : 'Спри'} клипа: ${button.dataset.ime}`);
  };
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);
  // Ако файлът не дойде, остава снимката
  video.addEventListener('error', () => {
    video.remove();
    box.removeAttribute('data-varvi');
    button.setAttribute('aria-label', `Пусни клипа: ${button.dataset.ime}`);
  });
  button.before(video);
  return video;
}
const play = (box: HTMLElement) => { videoIn(box).play().catch(() => box.removeAttribute('data-varvi')); };

const visible = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const box = target as HTMLElement;
    if (!isIntersecting) box.querySelector('video')?.pause();
    else if (autoplay && !box.hasAttribute('data-spryan')) play(box);
  }
}, { threshold: 0.5 });

for (const box of boxes) {
  visible.observe(box);
  box.querySelector('button')!.addEventListener('click', () => {
    const video = videoIn(box);
    // Спрян от човека клип не тръгва пак сам
    box.toggleAttribute('data-spryan', !video.paused);
    if (video.paused) play(box);
    else video.pause();
  });
}
