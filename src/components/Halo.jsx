import { useEffect, useRef } from 'react';
import { startHalo } from '../halo/engine.js';
import { stops } from '../data/stops.js';

// The fixed sky, the draggable ring and its labels. Text sections scroll above it.
export default function Halo() {
  const canvas = useRef(null);
  const dial = useRef(null);
  const nav = useRef(null);

  useEffect(
    () =>
      startHalo({
        canvas: canvas.current,
        dial: dial.current,
        labels: [...nav.current.querySelectorAll('a')],
        sections: stops.map((s) => document.getElementById(s.id)),
        stops,
      }),
    [],
  );

  return (
    <>
      <canvas id="sky" ref={canvas} aria-hidden="true" />
      <svg id="dial" ref={dial} aria-hidden="true">
        <circle />
      </svg>
      <nav aria-label="Sections" ref={nav}>
        <ol id="stops">
          {stops.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.label}</a>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
