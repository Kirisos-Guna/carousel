/** Gallery entrance animations, after skwd-wall's launch.animation and motion.launchSpeed. */
const KEYFRAMES: Record<string, Keyframe[]> = {
  fade: [{ opacity: 0 }, { opacity: 1 }],
  rise: [
    { opacity: 0, transform: 'translateY(28px) scale(0.985)' },
    { opacity: 1, transform: 'none' },
  ],
  zoom: [
    { opacity: 0, transform: 'scale(0.92)' },
    { opacity: 1, transform: 'none' },
  ],
};

const DURATION_MS: Record<string, number> = {
  fast: 180,
  standard: 320,
  slow: 520,
};

const root = () => document.getElementById('root');

/** Hides the gallery while its window is hidden, so the next show starts from the first frame. */
export function primeLaunchAnimation(kind: string) {
  const el = root();
  if (el && KEYFRAMES[kind]) el.style.opacity = '0';
}

export function playLaunchAnimation(kind: string, speed: string) {
  const el = root();
  if (!el) return;
  el.style.opacity = '';
  const keyframes = KEYFRAMES[kind];
  if (!keyframes) return;
  el.animate(keyframes, {
    duration: DURATION_MS[speed] ?? DURATION_MS.standard,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  });
}
