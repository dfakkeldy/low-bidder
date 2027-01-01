// Every job in the game, in the order they're offered. One line each.
import type { Job } from './engine/job.ts';
import { cheverie } from './jobs/cheverie/index.ts';
import { tittle } from './jobs/tittle/index.ts';
import { warren } from './jobs/warren/index.ts';
import { macdonald } from './jobs/macdonald/index.ts';

export const JOBS: Job[] = [
  tittle,
  cheverie,
  warren,
  macdonald,
];
