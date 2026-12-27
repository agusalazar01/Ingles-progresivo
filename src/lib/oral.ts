import { LEVELS, type Level } from '../content/types';
import { GOALS, PLAN, TALKS, type TalkTopic } from '../content/talks';
import { SOUND_TEXTS } from '../content/readings';
import { WRITING } from '../content/writing';
import { FREE_STORIES } from '../content/stories/free';
import { STORY_STUDIES } from '../content/stories/study';
import { SECTIONS } from '../content/path';
import { canon, normalize } from './answer';
import { userLevel } from './progress';
import { sameWord } from './speech';
import { markActive, markDaily, setState, type AppState, type TalkTry } from './store';
import { connectorsIn, countWords, ruleHits, type RuleHit } from './writing';

/** «Hablar»: exponer un tema cada vez más tiempo y leer en voz alta. */

const rank = (l: Level) => LEVELS.indexOf(l);
export const oralLevel = (s: AppState): Level => userLevel(s) ?? 'A1';

// ───────────── exponer un tema ─────────────

export const goalLabel = (g: number) => (g < 1 ? '30 segundos' : g === 1 ? '1 minuto' : `${g} minutos`);

/** Cuenta como completo si llegaste al 90 % del tiempo y hablaste de verdad (si se pudo transcribir, al menos 35 palabras por minuto). */
export const reached = (t: Pick<TalkTry, 'goal' | 'secs' | 'words'>, transcribed = t.words > 0) => t.secs >= t.goal * 60 * 0.9 && (!transcribed || t.words / (t.secs / 60) >= 35);

/** Completos que hacen falta en un tiempo para pasar al siguiente. */
export const TO_NEXT = 3;

export const allTries = (s: AppState): TalkTry[] => Object.values(s.talks ?? {}).flat();

/** El tiempo que toca: arranca en 1 minuto (30 segundos en A1) y sube al completar 3. */
export function currentGoal(s: AppState): { goal: number; done: number; need: number } {
  const start = rank(oralLevel(s)) === 0 ? 0 : 1;
  const ok = allTries(s).filter((t) => reached(t));
  for (let i = start; i < GOALS.length; i++) {
    // Un intento más largo también vale para los tiempos más cortos.
    const n = ok.filter((t) => t.goal >= GOALS[i]).length;
    if (n < TO_NEXT || i === GOALS.length - 1) return { goal: GOALS[i], done: Math.min(n, TO_NEXT), need: TO_NEXT };
  }
  return { goal: 1, done: 0, need: TO_NEXT };
}

/** Temas de tu nivel primero; después los de más abajo y, al final, los de más arriba. */
export function topicsFor(s: AppState): TalkTopic[] {
  const me = rank(oralLevel(s));
  const dist = (t: TalkTopic) => (rank(t.level) <= me ? me - rank(t.level) : 10 + rank(t.level));
  return [...TALKS].sort((a, b) => dist(a) - dist(b));
}

/** El que conviene ahora: uno sin hacer de tu nivel o, si ya los hiciste, el que hace más que no contás. */
export function suggestedTopic(s: AppState): TalkTopic {
  const list = topicsFor(s).filter((t) => rank(t.level) <= rank(oralLevel(s)));
  const last = (t: TalkTopic) => s.talks?.[t.id]?.at(-1)?.date ?? '';
  return list.find((t) => !last(t)) ?? [...list].sort((a, b) => last(a).localeCompare(last(b)))[0] ?? TALKS[0];
}

/** Cuántas preguntas-guía mostrar según el tiempo. */
export const asksFor = (goal: number) => (goal <= 0.5 ? 2 : goal === 1 ? 3 : goal === 2 ? 5 : goal === 3 ? 6 : 8);

/** En qué parte de la exposición vas. */
export function planStep(goal: number, secs: number): number {
  const p = PLAN[goal] ?? PLAN[1];
  const f = secs / (goal * 60);
  let k = 0;
  p.forEach((x, i) => {
    if (f >= x.at) k = i;
  });
  return k;
}

export function saveTalk(id: string, t: TalkTry) {
  setState((s) => markActive({ ...s, talks: { ...(s.talks ?? {}), [id]: [...(s.talks?.[id] ?? []), t].slice(-8) } }));
  markDaily('speak');
}

export function measureTalk(goal: number, secs: number, text: string, pauses?: number): TalkTry {
  const words = countWords(text);
  return { date: new Date().toISOString(), goal, secs: Math.round(secs), words, wpm: secs > 3 ? Math.round(words / (secs / 60)) : 0, pauses, connectors: connectorsIn(text).length, text };
}

/** Errores típicos en lo hablado (sin los que son solo de escritura: mayúsculas o un texto transcripto). */
export const spokenHits = (text: string): RuleHit[] => ruleHits(text).filter((h) => h.id !== 'lowercase-i' && !h.soft);

/** Palabras que repetiste demasiado (de contenido), para buscarles un sinónimo. */
export function overused(text: string): string[] {
  const n = new Map<string, number>();
  const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
  for (const w of words) if (['good', 'nice', 'thing', 'things', 'very', 'really', 'like', 'so', 'because', 'and'].includes(w)) n.set(w, (n.get(w) ?? 0) + 1);
  return [...n].filter(([w, k]) => k >= Math.max(4, words.length / (w === 'and' ? 12 : 25))).map(([w]) => w);
}

// ───────────── leer en voz alta ─────────────

export interface Reading {
  id: string;
  level: Level;
  kind: 'sound' | 'text' | 'story';
  title: string;
  /** Fragmentos para leer de una vez. */
  parts: { en: string; es: string }[];
  tip?: string;
  words?: string[];
  credit?: string;
}

/** Corta un texto largo en fragmentos de hasta `max` palabras, sin partir oraciones. */
export function fragments(text: string, max = 65): string[] {
  const out: string[] = [];
  let cur = '';
  for (const s of text.replace(/\s+/g, ' ').match(/[^.!?]+[.!?]+["”’']*\s*|[^.!?]+$/g) ?? [text]) {
    if (cur && countWords(cur) + countWords(s) > max) {
      out.push(cur.trim());
      cur = '';
    }
    cur += s;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const STORY_LEVEL = new Map(SECTIONS.filter((x) => x.story).map((x) => [x.story!, x.level]));

export const READINGS: Reading[] = [
  ...SOUND_TEXTS.map((x) => ({ id: x.id, level: x.level, kind: 'sound' as const, title: x.title, parts: [{ en: x.text, es: x.es }], tip: x.tip, words: x.words })),
  ...WRITING.map((w) => {
    const full = w.model.parts.map((p) => p.text).join(' ');
    const fr = fragments(full);
    return { id: `w-${w.id}`, level: w.level, kind: 'text' as const, title: w.model.title, parts: fr.map((en, i) => ({ en, es: i === 0 ? w.model.es : '' })) };
  }),
  ...FREE_STORIES.filter((s) => STORY_LEVEL.has(s.id)).map((s) => {
    const es = STORY_STUDIES.find((x) => x.storyId === s.id)?.es ?? [];
    return {
      id: `s-${s.id}`,
      level: STORY_LEVEL.get(s.id)!,
      kind: 'story' as const,
      title: s.title,
      credit: s.author,
      parts: s.pages.flatMap((p, i) => fragments(p.text).map((en, k) => ({ en, es: k === 0 ? (es[i] ?? '') : '' }))),
    };
  }),
];

export const readingById = (id: string) => READINGS.find((r) => r.id === id);

export function suggestedReading(s: AppState): Reading {
  const me = rank(oralLevel(s));
  const list = READINGS.filter((r) => r.kind !== 'story' && rank(r.level) <= me).sort((a, b) => rank(b.level) - rank(a.level));
  const score = (r: Reading) => s.readings?.[r.id]?.score ?? 0;
  // Alterna sonido y texto: lo que no leíste, de tu nivel hacia abajo; si leíste todo, lo que peor salió.
  const odd = Object.keys(s.readings ?? {}).length % 2 === 1;
  return list.find((r) => !s.readings?.[r.id] && (r.kind === 'text') === odd) ?? list.find((r) => !s.readings?.[r.id]) ?? [...list].sort((a, b) => score(a) - score(b))[0] ?? READINGS[0];
}

export interface Token {
  text: string;
  /** ok = se entendió · bad = no se entendió · skip = no cuenta (nombres propios, números, signos). */
  state: 'ok' | 'bad' | 'skip';
}

const bits = (x: string) =>
  normalize(x.replace(/[-–—/()]/g, ' '))
    .replace(/'(?:s|d)\b/g, '')
    .replace(/'/g, '')
    .split(' ')
    .filter(Boolean)
    .map((w) => canon(w) || w)
    .flatMap((w) => w.split(' '));

/** Compara lo que había que leer con lo que se entendió, palabra por palabra. */
export function alignReading(target: string, heard: string): { tokens: Token[]; score: number; missed: string[] } {
  const shown = target.split(/\s+/).filter(Boolean);
  const flat: { w: string; tok: number }[] = [];
  shown.forEach((t, tok) => bits(t).forEach((w) => flat.push({ w, tok })));
  const h = bits(heard);
  const n = flat.length;
  const m = h.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = sameWord(flat[i].w, h[j]) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const hit = new Array<number>(shown.length).fill(0);
  for (let i = 0, j = 0; i < n && j < m; ) {
    if (sameWord(flat[i].w, h[j])) {
      hit[flat[i].tok]++;
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  const tokens = shown.map((text, k): Token => {
    const need = flat.filter((f) => f.tok === k).length;
    if (!need) return { text, state: 'skip' };
    if (hit[k] >= need / 2) return { text, state: 'ok' };
    // Un nombre propio en medio de la oración o un número: el reconocedor los escribe de mil maneras.
    const startsSentence = k === 0 || /[.!?]["”’']?$/.test(shown[k - 1]);
    if (/\d/.test(text) || (!startsSentence && /^["“‘']?[A-Z][a-z]/.test(text))) return { text, state: 'skip' };
    return { text, state: 'bad' };
  });
  const counted = tokens.filter((t) => t.state !== 'skip');
  const missed = [...new Set(tokens.filter((t) => t.state === 'bad').map((t) => t.text.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '').toLowerCase()))].filter((w) => w.length > 2);
  return { tokens, score: counted.length ? counted.filter((t) => t.state === 'ok').length / counted.length : 0, missed };
}

/** Velocidad de lectura: qué te dice. Leer en voz alta en inglés ronda las 150–180 palabras por minuto en un nativo. */
export const paceNote = (wpm: number) =>
  wpm < 80 ? 'Vas palabra por palabra. Escuchá el modelo y probá leer de a grupos de tres o cuatro.' : wpm < 120 ? 'Buen ritmo para que te entiendan. Fijate en unir las palabras.' : wpm <= 175 ? 'Ritmo natural. Ahora trabajá la entonación.' : 'Vas muy rápido: bajá un poco y marcá las pausas.';

export function saveReading(id: string, score: number, wpm: number) {
  setState((s) => {
    const p = s.readings?.[id];
    return markActive({ ...s, readings: { ...(s.readings ?? {}), [id]: { date: new Date().toISOString(), score: Math.max(score, p?.score ?? 0), wpm, times: (p?.times ?? 0) + 1 } } });
  });
  markDaily('speak');
}
