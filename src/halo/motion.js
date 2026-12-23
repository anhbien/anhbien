import { useSyncExternalStore } from 'react';

// Visitor's motion choices, shared by the buttons and the engine.
//   paused: nothing moves by itself. Starts on for people who ask for reduced motion.
//   tilt: tilting the phone steers the light, once the phone allows it.
const KEY = 'motion-paused';
const atRest = { paused: false, tilt: true };

function initial() {
  if (typeof window === 'undefined') return atRest;
  let saved = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
  }
  const paused = saved === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : saved === 'true';
  return { ...atRest, paused };
}

let state = initial();
const listeners = new Set();

export const getMotion = () => state;

export function setMotion(change) {
  state = { ...state, ...change };
  if ('paused' in change) {
    try {
      localStorage.setItem(KEY, String(state.paused));
    } catch {
      // See above.
    }
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useMotion = () => useSyncExternalStore(subscribe, getMotion, () => atRest);
