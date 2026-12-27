import { aiAvailable, OliverAi } from './ai';
import { getState, setState, type AppState } from './store';

/** Copia de seguridad: todo tu progreso en un archivo. La clave de Groq no se guarda en la copia. */

const APP = 'criollenglish';

export function backupText(s: AppState = getState()): string {
  const groq = s.settings.ai.groq;
  const clean: AppState = { ...s, settings: { ...s.settings, ai: { ...s.settings.ai, ...(groq ? { groq: { ...groq, key: '' } } : {}) } } };
  return JSON.stringify({ app: APP, saved: new Date().toISOString(), state: clean });
}

export const backupName = (d = new Date()) => `criollenglish-copia-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;

/** Guarda la copia y devuelve dónde quedó. */
export async function saveBackup(): Promise<string> {
  const text = backupText();
  const name = backupName();
  let where = name;
  if (aiAvailable()) where = (await OliverAi.saveText({ name, text })).path;
  else {
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  setState((s) => ({ ...s, backup: new Date().toISOString() }));
  return where;
}

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Lee una copia sin aplicarla. Tira un error claro si el archivo no sirve. */
export function readBackup(text: string): { state: AppState; saved: string; units: number; cards: number } {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Ese archivo no es una copia de CriollEnglish.');
  }
  if (!isObj(raw) || raw.app !== APP || !isObj(raw.state)) throw new Error('Ese archivo no es una copia de CriollEnglish.');
  const st = raw.state;
  for (const k of ['units', 'cards', 'errors', 'settings', 'words']) if (!isObj(st[k])) throw new Error('La copia está incompleta o dañada.');
  if (!Array.isArray(st.tests) || !Array.isArray(st.activity)) throw new Error('La copia está incompleta o dañada.');
  const state = st as unknown as AppState;
  return { state, saved: String(raw.saved ?? ''), units: Object.values(state.units).filter((u) => u.status === 'mastered').length, cards: Object.keys(state.cards).length };
}

/** Reemplaza el progreso por el de la copia. Los ajustes de voz e IA de este teléfono se mantienen. */
export function restoreBackup(state: AppState) {
  setState((cur) => ({ ...cur, ...state, settings: { ...cur.settings, ...state.settings, voice: cur.settings.voice, ai: cur.settings.ai } }));
}
