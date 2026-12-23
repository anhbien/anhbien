import { useEffect, useState } from 'react';
import { setMotion, useMotion } from '../halo/motion.js';

// Turns tilt steering on and off. iPhones only share motion after a tap; other phones
// share it straight away, so the button appears once motion arrives.
export default function TiltButton() {
  const { paused, tilt } = useMotion();
  const [available, setAvailable] = useState(false);
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    if (!matchMedia('(pointer: coarse)').matches) return;
    setAvailable(typeof window.DeviceOrientationEvent?.requestPermission === 'function');
    const arrived = (e) => {
      if (e.gamma === null) return;
      setAvailable(true);
      setAllowed(true);
      removeEventListener('deviceorientation', arrived);
    };
    addEventListener('deviceorientation', arrived);
    return () => removeEventListener('deviceorientation', arrived);
  }, []);
  if (!available || paused) return null;

  const steering = allowed && tilt;
  const toggle = async () => {
    if (steering) return setMotion({ tilt: false });
    if (!allowed) {
      const answer = await window.DeviceOrientationEvent.requestPermission().catch(() => 'denied');
      if (answer !== 'granted') return setAvailable(false);
      setAllowed(true);
    }
    setMotion({ tilt: true });
  };
  return (
    <button type="button" className="tilt" onClick={toggle}>
      {steering ? 'Stop steering by tilt' : 'Steer the light by tilting'}
    </button>
  );
}
