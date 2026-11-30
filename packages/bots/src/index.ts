/**
 * Computer-Gegner für Watten. Zufallsbot (W7), „Normal“ nach Faustregeln (W10) und „Stark“ mit Suche
 * (W11); die Schafkopf-Bots liegen im Upstream (`dorfbub/schafkopf`).
 */

export * from './randomBot';
export * from './normalBot';
export * from './strongBot';
export * from './strength';
export * from './evaluate';
export { type Sim, playCard } from './playout';
