/**
 * iPhone Safari shrinks visualViewport when the keyboard opens, but
 * position:fixed bars stay glued to the layout viewport and cover the field.
 * Track that gap and let a focused field scroll into the visible area.
 */
export function installSafariViewport() {
  const root = document.documentElement;
  const vv = window.visualViewport;
  if (!vv) return;

  const apply = () => {
    const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
    root.style.setProperty('--keyboard-inset', `${Math.round(inset)}px`);
    root.classList.toggle('keyboard-open', inset > 80);
  };

  apply();
  vv.addEventListener('resize', apply);
  vv.addEventListener('scroll', apply);
  window.addEventListener('orientationchange', () => window.setTimeout(apply, 250));

  document.addEventListener('focusin', (event) => {
    const el = event.target;
    if (!(el instanceof HTMLElement)) return;
    if (!el.matches('input, textarea, select')) return;
    window.setTimeout(() => {
      apply();
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
    }, 300);
  });
}
