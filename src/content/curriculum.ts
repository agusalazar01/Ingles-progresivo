import { EXTRA_ANSWERS } from './extra-answers';
import type { Unit } from './types';
import { VERB_UNITS } from './units';
import { FOUNDATION_UNITS } from './units-foundation';
import { ADVANCED_UNITS } from './units-advanced';
import { EXTRA_FIX } from './fix-bank';
import { TENSE_UNITS } from './units-tenses';
import { CONTEXT_UNITS } from './context';
import { SECTIONS } from './path';

/**
 * Orden del programa: qué conviene saber primero y qué viene después.
 * Basado en la progresión por niveles del Core Inventory (British Council / EAQUALS) y en los cuatro ejes de Nation:
 * input (escucha/lectura), práctica deliberada (estructura, vocabulario), producción (hablar) y fluidez.
 */
/** El orden sale del camino: así «Hoy», los temas y el Camino recomiendan siempre lo mismo. */
const ORDER = SECTIONS.flatMap((x) => x.units);

const ALL = [...VERB_UNITS, ...FOUNDATION_UNITS, ...ADVANCED_UNITS, ...TENSE_UNITS, ...CONTEXT_UNITS];

export const UNITS: Unit[] = ORDER.map((id) => {
  const u = ALL.find((x) => x.id === id);
  if (!u) throw new Error(`Unidad desconocida: ${id}`);
  return u;
});

// Banco ampliado de «Corregí el error»: se agrega al final para no cambiar las claves de los que ya había.
for (const u of UNITS) {
  const extra = EXTRA_FIX[u.id];
  if (extra) u.exercises.push(...extra.filter((e) => !u.exercises.some((x) => x.prompt === e.prompt)));
}

// Respuestas alternativas igual de correctas.
for (const u of UNITS)
  for (const e of u.exercises) {
    const more = EXTRA_ANSWERS[e.prompt];
    if (more && 'answers' in e) e.answers.push(...more.filter((m) => !e.answers.includes(m)));
  }

if (UNITS.length !== ALL.length) throw new Error('Hay unidades fuera del orden del programa');

export const unitById = (id: string) => UNITS.find((u) => u.id === id)!;
