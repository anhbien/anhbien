import { useEffect, useState } from 'react';

// Some phones (iPhones among them) only share motion after a tap, so they get a button.
export default function TiltButton() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow(
      typeof window.DeviceOrientationEvent?.requestPermission === 'function' &&
        matchMedia('(pointer: coarse)').matches &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    // Motion already arriving means there is nothing to ask for.
    const already = (e) => e.gamma !== null && setShow(false);
    addEventListener('deviceorientation', already);
    return () => removeEventListener('deviceorientation', already);
  }, []);
  if (!show) return null;

  const ask = () =>
    window.DeviceOrientationEvent.requestPermission()
      .catch(() => {})
      .then(() => setShow(false));
  return (
    <button type="button" className="tilt" onClick={ask}>
      Steer the light by tilting
    </button>
  );
}
