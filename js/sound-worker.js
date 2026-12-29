// Writes the made sounds in the background and hands them to sound.js one by one.
import { write } from './sound.js';
onmessage = ({ data: [rate, list] }) => { for (const [n, i] of list) { const [d, r] = write(n, i, rate); postMessage([n, i, r, d], [d.buffer]); } };
