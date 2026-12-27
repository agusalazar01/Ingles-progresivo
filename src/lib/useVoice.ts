import { useEffect, useRef, useState } from 'react';
import { chosenAi, listenLong, loadEarOnly, loadVoicePack, OliverAi, releaseCallAi, speakWith, type CallAi } from './ai';
import { canListen, listenManual, say, stopSpeaking } from './speech';
import { getState } from './store';

export interface Heard {
  text: string;
  /** Segundos desde que empezaste a hablar hasta la última palabra (o los del reloj, si no se pudo medir). */
  secs: number;
  /** Silencios de más de 2 segundos. */
  pauses?: number;
}

/**
 * Voz y oído para las pantallas de hablar: usa los paquetes de la app (Pocket, Parakeet…) si están bajados
 * y, si no, los del teléfono. `mic` = null mientras se averigua.
 */
export function useVoice() {
  const [mic, setMic] = useState<boolean | null>(null);
  const [ownEar, setOwnEar] = useState(false);
  const [playing, setPlaying] = useState(false);
  const ai = useRef<CallAi | null>(null);
  const run = useRef<{ stop: () => Promise<Heard> } | null>(null);
  const turn = useRef(0);

  useEffect(() => {
    let alive = true;
    (async () => {
      const phone = await canListen();
      try {
        const c = await chosenAi();
        const ear = await loadEarOnly(c);
        let voice = c.voice;
        if (voice) await loadVoicePack(voice, c.speaker).catch(() => (voice = null));
        ai.current = { ...c, ear, voice, brain: null };
        if (!alive) return releaseCallAi();
        setOwnEar(!!ear);
        setMic(phone || !!ear);
      } catch {
        if (alive) setMic(phone);
      }
    })();
    return () => {
      alive = false;
      turn.current++;
      stopSpeaking();
      run.current?.stop().catch(() => {});
      run.current = null;
      if (ai.current?.voice || ai.current?.ear) {
        OliverAi.stopSpeaking().catch(() => {});
        releaseCallAi();
      }
    };
  }, []);

  const hush = () => {
    turn.current++;
    stopSpeaking();
    if (ai.current?.voice) OliverAi.stopSpeaking().catch(() => {});
    setPlaying(false);
  };

  const speak = async (text: string, slow = false) => {
    hush();
    const mine = turn.current;
    setPlaying(true);
    try {
      const v = ai.current;
      if (v?.voice && !slow) await speakWith(v.voice, v.speaker, text);
      else await say(text, { accent: getState().settings.accent, slow });
    } catch {
      await say(text, { accent: getState().settings.accent, slow }).catch(() => {});
    }
    if (mine === turn.current) setPlaying(false);
  };

  /** Empieza a escuchar; `onText` recibe el texto parcial si el reconocedor lo da. */
  const start = async (maxSecs: number, onText: (t: string) => void = () => {}) => {
    hush();
    const t0 = Date.now();
    if (ai.current?.ear) {
      const m = listenLong(ai.current.ear, maxSecs);
      run.current = { stop: async () => { const r = await m.stop(); return { text: r.text, secs: r.secs ?? (Date.now() - t0) / 1000, pauses: r.pauses }; } };
      return;
    }
    const m = await listenManual('en-US', onText);
    run.current = { stop: async () => { const secs = (Date.now() - t0) / 1000; return { text: await m.stop(), secs }; } };
  };
  const stop = async (): Promise<Heard> => {
    const r = run.current;
    run.current = null;
    return r ? r.stop().catch(() => ({ text: '', secs: 0 })) : { text: '', secs: 0 };
  };

  return { mic, ownEar, playing, speak, hush, start, stop };
}
