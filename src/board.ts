// Every job in the game, in the order they're offered. One line each.
import type { Job } from './engine/job.ts';
import { cheverie } from './jobs/cheverie/index.ts';
import { tittle } from './jobs/tittle/index.ts';

export const JOBS: Job[] = [
  tittle,
  cheverie,
];
