import type { Job } from '../../engine/job.ts';
import { facts } from './facts.ts';
import { place } from './place.ts';
import { Tittle } from './sim.ts';
import { words } from './words.ts';

export const tittle: Job<Tittle> = { id: 'tittle', rules: () => new Tittle(), words, facts, place };
