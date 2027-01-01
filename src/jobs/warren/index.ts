import type { Job } from '../../engine/job.ts';
import { facts } from './facts.ts';
import { place } from './place.ts';
import { Warren } from './sim.ts';
import { sounds } from './sounds.ts';
import { words } from './words.ts';

export const warren: Job<Warren> = { id: 'warren', rules: () => new Warren(), words, facts, place, sounds };
