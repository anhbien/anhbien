import { experience } from './experience.js';

const home = [[1, 0.68, 0.3], [0.4, 0.9, 0.82]];

// Page order, and the order of labels around the ring.
export const stops = [
  { id: 'anh', label: 'Anh', shape: 'portrait', colors: home },
  ...experience.map(({ id, year, shape, colors }) => ({ id, label: year, shape, colors })),
  { id: 'projects', label: 'Projects', shape: 'sprout', colors: [[0.62, 0.95, 0.45], [1, 0.78, 0.36]] },
  { id: 'craft', label: 'Skills', shape: 'orbits', colors: [[0.5, 0.85, 1], [1, 0.7, 0.4]] },
  { id: 'hello', label: 'Hello', shape: 'portrait', colors: home },
];
