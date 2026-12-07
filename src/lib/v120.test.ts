import { describe, expect, it } from 'vitest';
import { SECTIONS } from '../content/path';
import { unitById } from '../content/curriculum';
import { ROLEPLAYS } from '../content/roleplays/catalog';
import { studyOf } from '../content/stories/study';
import { FREE_STORIES } from '../content/stories/free';

const RANK = { A1: 1, A2: 2, B1: 3, B2: 4, C1: 5 } as const;
const words = (id: string) => FREE_STORIES.find((s) => s.id === id)!.pages.map((p) => p.text).join(' ').split(/\s+/).length;

describe('v1.20 · camino escalonado', () => {
  it('cada unidad aparece después de sus requisitos', () => {
    const seen = new Set<string>();
    const bad: string[] = [];
    for (const sec of SECTIONS) {
      for (const id of sec.units) for (const p of unitById(id)!.prereqs) if (!seen.has(p) && !sec.units.slice(0, sec.units.indexOf(id)).includes(p)) bad.push(`${sec.id}:${id}←${p}`);
      sec.units.forEach((u) => seen.add(u));
    }
    expect(bad).toEqual([]);
  });
  it('los roleplays no superan el nivel de su sección', () => {
    const bad = SECTIONS.flatMap((s) => s.roleplays.filter((r) => RANK[ROLEPLAYS.find((e) => e.id === r)!.level] > RANK[s.level]).map((r) => `${s.id}:${r}`));
    expect(bad).toEqual([]);
  });
  it('todas las secciones tienen cuento, sin repetir, con estudio del nivel', () => {
    const ids = SECTIONS.map((s) => s.story);
    expect(ids.every(Boolean)).toBe(true);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of SECTIONS) expect(RANK[studyOf(s.story!)!.level]).toBeLessThanOrEqual(RANK[s.level]);
  });
  it('dentro de cada nivel, los cuentos se alargan', () => {
    for (const lv of ['A1', 'A2', 'B1'] as const) {
      const w = SECTIONS.filter((s) => s.level === lv).map((s) => words(s.story!));
      const h = Math.floor(w.length / 2);
      const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
      expect(avg(w.slice(h)), lv).toBeGreaterThan(avg(w.slice(0, h)));
    }
  });
  it('los niveles van en orden', () => {
    const r = SECTIONS.map((s) => RANK[s.level]);
    expect(r).toEqual([...r].sort((a, b) => a - b));
  });
});

import { earlierItems, practiceItems, reviewItems } from './path';
import { setState } from './store';

describe('v1.20 · repaso espaciado e intercalado', () => {
  const sec = SECTIONS.find((s) => s.id === 'a2-3')!;
  const prev = SECTIONS.slice(0, SECTIONS.indexOf(sec)).flatMap((s) => s.units);
  it('sin unidades previas terminadas no mezcla nada viejo', () => {
    setState((s) => ({ ...s, units: {}, errors: {} }));
    expect(earlierItems(sec, 3)).toEqual([]);
  });
  it('con unidades previas terminadas, la práctica y el repaso traen ejercicios de antes', () => {
    setState((s) => ({ ...s, units: Object.fromEntries(prev.map((id) => [id, { status: 'done' } as never])), errors: {} }));
    const old = new Set(prev);
    for (let i = 0; i < 5; i++) {
      expect(practiceItems(sec).filter((it) => old.has(it.unit.id)).length).toBeGreaterThanOrEqual(1);
      expect(reviewItems(sec).filter((it) => old.has(it.unit.id)).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('los errores de la sección nunca quedan afuera de la práctica', () => {
    const u = unitById(sec.units[0])!;
    const errs = Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`${u.id}#${i}`, { key: `${u.id}#${i}`, unitId: u.id, prompt: '', given: '', correct: '', count: 1, last: '' }]));
    setState((s) => ({ ...s, units: {}, errors: errs }));
    for (let i = 0; i < 5; i++) {
      const keys = practiceItems(sec).map((it) => it.key);
      for (const k of Object.keys(errs)) expect(keys).toContain(k);
    }
  });
});
