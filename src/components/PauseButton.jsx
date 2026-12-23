import { setMotion, useMotion } from '../halo/motion.js';

// Stops everything that moves by itself: the sky, the drifting light and tilt steering.
export default function PauseButton() {
  const { paused } = useMotion();
  const label = paused ? 'Play motion' : 'Pause motion';
  return (
    <button type="button" className="pause" aria-label={label} title={label} onClick={() => setMotion({ paused: !paused })}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
        <path d={paused ? 'M7 4v16l13-8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
      </svg>
    </button>
  );
}
