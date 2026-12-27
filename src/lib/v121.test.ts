import { beforeEach, describe, expect, it } from 'vitest';
import { UNITS } from '../content/curriculum';
import { SECTIONS } from '../content/path';
import { GOALS, PLAN, TALKS } from '../content/talks';
import { LEVELS, type Level } from '../content/types';
import { WRITING } from '../content/writing';
import { applyPlacement } from './actions';
import { backupText, readBackup, restoreBackup } from './backup';
import { alignReading, asksFor, currentGoal, fragments, measureTalk, planStep, reached, READINGS, saveTalk, spokenHits, suggestedReading, suggestedTopic } from './oral';
import { currentNode } from './path';
import { nextUnit } from './progress';
import { dueKeys, getState, markDaily, resetAll, setState } from './store';
import { levelOpen, nextLesson } from './writing';
import { unlocked } from './structures';
import { STRUCTURES } from '../content/structures';

const place = (level: Level) => applyPlacement({ date: new Date().toISOString(), level, perLevel: {}, perSkill: {} });
beforeEach(() => resetAll());

describe('v1.21 · el nivel del test manda', () => {
  it('sin test se empieza por el principio', () => {
    expect(currentNode(getState())!.sec.id).toBe('a1-1');
    expect(nextUnit(getState())!.id).toBe('to-be');
  });
  it.each(['A2', 'B1', 'B2', 'C1'] as Level[])('con test %s, Hoy y Camino no recomiendan nada de más abajo', (lv) => {
    place(lv);
    const s = getState();
    expect(LEVELS.indexOf(currentNode(s)!.sec.level)).toBeGreaterThanOrEqual(LEVELS.indexOf(lv));
    const u = nextUnit(s);
    if (u && UNITS.some((x) => x.level === lv && !s.units[x.id])) expect(LEVELS.indexOf(u.level)).toBeGreaterThanOrEqual(LEVELS.indexOf(lv));
  });
  it('un solo orden: las unidades siguen el camino', () => {
    expect(UNITS.map((u) => u.id)).toEqual(SECTIONS.flatMap((x) => x.units));
  });
  it('Escritura y Estructuras se abren hasta tu nivel', () => {
    place('B1');
    const s = getState();
    expect(levelOpen(s, 'B1')).toBe(true);
    expect(levelOpen(s, 'B2')).toBe(false);
    expect(nextLesson(s)!.level).toBe('B1');
    STRUCTURES.forEach((x, i) => LEVELS.indexOf(x.level) <= LEVELS.indexOf('B1') && expect(unlocked(i), x.id).toBe(true));
  });
  it('con C1 se sugiere el texto más largo que hay', () => {
    place('C1');
    expect(nextLesson(getState())!.level).toBe('B2');
  });
  it('no llegan repasos de unidades dos niveles por debajo que nunca fallaste', () => {
    place('B2');
    const later = new Date(Date.now() + 40 * 864e5);
    const lv = new Set(dueKeys(getState(), later).map((k) => UNITS.find((u) => u.id === k.split(/[#@]/)[0])?.level));
    expect(lv.has('A1')).toBe(false);
    expect(lv.has('A2')).toBe(false);
    expect(lv.has('B1')).toBe(true);
  });
});

describe('v1.21 · exponer un tema', () => {
  const talk = (goal: number, secs: number, words: number) => ({ date: new Date().toISOString(), goal, secs, words, wpm: 0, connectors: 0, text: '' });
  it('hay temas de todos los niveles, con ideas para 4 minutos', () => {
    for (const l of LEVELS) expect(TALKS.filter((t) => t.level === l).length, l).toBeGreaterThanOrEqual(3);
    for (const t of TALKS) expect(t.ask.length, t.id).toBe(asksFor(4));
    expect(new Set(TALKS.map((t) => t.id)).size).toBe(TALKS.length);
  });
  it('cada tiempo tiene su plan, en orden', () => {
    for (const g of GOALS) {
      const at = PLAN[g].map((p) => p.at);
      expect(at[0]).toBe(0);
      expect([...at].sort((a, b) => a - b)).toEqual(at);
      expect(planStep(g, 0)).toBe(0);
      expect(planStep(g, g * 60)).toBe(at.length - 1);
    }
  });
  it('sube de a poco: 1 → 2 → 3 → 4 minutos, con tres completas en cada uno', () => {
    place('B2');
    for (const g of [1, 2, 3, 4]) {
      expect(currentGoal(getState()).goal).toBe(g);
      for (let i = 0; i < 3; i++) saveTalk(TALKS[i].id, talk(g, g * 60, g * 90));
    }
    expect(currentGoal(getState()).goal).toBe(4);
  });
  it('en A1 se arranca en medio minuto', () => expect(currentGoal(getState()).goal).toBe(0.5));
  it('quedarse callado o cortar antes no cuenta', () => {
    expect(reached(talk(1, 60, 80))).toBe(true);
    expect(reached(talk(1, 40, 80))).toBe(false);
    expect(reached(talk(2, 120, 20))).toBe(false);
  });
  it('mide palabras por minuto y encuentra errores típicos', () => {
    const t = measureTalk(1, 30, 'I arrived to Brisbane because my friend lives here. However, people was busy.');
    expect(t.wpm).toBe(26);
    expect(spokenHits(t.text).map((h) => h.id)).toEqual(expect.arrayContaining(['arrive-to', 'people-is']));
  });
  it('sugiere un tema de tu nivel y no lo repite enseguida', () => {
    place('B1');
    const a = suggestedTopic(getState());
    expect(a.level).toBe('B1');
    saveTalk(a.id, talk(1, 60, 90));
    expect(suggestedTopic(getState()).id).not.toBe(a.id);
    expect(getState().daily?.speak).toBe(true);
  });
});

describe('v1.21 · leer en voz alta', () => {
  it('leído perfecto da 100 % en todos los textos', () => {
    for (const r of READINGS) for (const p of r.parts) {
      const a = alignReading(p.en, p.en.replace(/[.,;:!?"“”]/g, ' ').toLowerCase());
      expect(a.missed, `${r.id}: ${p.en.slice(0, 40)}`).toEqual([]);
      expect(a.score).toBe(1);
    }
  });
  it('marca lo que no se entendió y perdona contracciones, homófonos y nombres', () => {
    const a = alignReading("I don't think their boat is in Queensland. It's very big.", 'I do not think there vote is in Queens land it is very big');
    expect(a.missed).toEqual(['boat']);
    expect(a.score).toBeGreaterThan(0.85);
  });
  it('silencio = 0 %', () => expect(alignReading('Read this now.', '').score).toBe(0));
  it('los fragmentos no pierden texto ni son eternos', () => {
    for (const w of WRITING) {
      const full = w.model.parts.map((p) => p.text).join(' ').replace(/\s+/g, ' ').trim();
      expect(fragments(full).join(' ').replace(/\s+/g, ' ')).toBe(full);
    }
    for (const r of READINGS) for (const p of r.parts) expect(p.en.split(' ').length, r.id).toBeLessThanOrEqual(120);
  });
  it('sugiere algo de tu nivel', () => {
    place('B2');
    expect(suggestedReading(getState()).level).toBe('B2');
  });
});

describe('v1.21 · copia de seguridad', () => {
  it('va y vuelve, sin guardar la clave de Groq', () => {
    place('B1');
    markDaily('review');
    setState((s) => ({ ...s, settings: { ...s.settings, ai: { ...s.settings.ai, groq: { on: true, key: 'gsk_secreta', model: 'm' } } } }));
    const text = backupText();
    expect(text).not.toContain('gsk_secreta');
    const units = getState().units;
    setState((s) => ({ ...s, units: {} }));
    restoreBackup(readBackup(text).state);
    expect(getState().units).toEqual(units);
    expect(getState().settings.ai.groq?.key).toBe('gsk_secreta');
  });
  it('rechaza archivos que no son una copia', () => {
    for (const bad of ['hola', '{}', '{"app":"otra","state":{}}', '{"app":"criollenglish","state":{"units":{}}}', 'null']) expect(() => readBackup(bad)).toThrow();
  });
});
