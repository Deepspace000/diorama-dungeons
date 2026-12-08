// Every dungeon the game knows, by level number.
import { level1 } from './level1.js';

export const LEVELS = { 1: level1 };

// A feel for a dungeon's size, as an adventurer would put it at the entrance.
// The real time is only learned by finishing it.
export function sizeFeel(parSeconds) {
  if (parSeconds < 180) return 'It looks quaint. A few minutes of work at most.';
  if (parSeconds < 5400) return 'It looks a fair size. Feels like about an hour of work.';
  if (parSeconds < 6 * 3600) return 'It looks quite large and could take several hours.';
  return 'Wow, it feels vast. This might take a while.';
}
