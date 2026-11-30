/**
 * Abgeklemmt seit W7, Umbau in W16: Der Tutor hängt am Schafkopf-Kern und an den Schafkopf-Bots,
 * die es hier nicht mehr gibt (sie liegen im Upstream). Nicht in Typprüfung, Lint und Tests.
 */

export * from './types';
export * from './rules';
export * from './advise';
export * from './questions';
export { buildLage, type Lage, type Side } from './lage';
export * from './werte';
