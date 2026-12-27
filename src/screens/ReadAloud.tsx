import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/BackButton';
import { Icon } from '../components/ui';
import { Words } from '../components/Words';
import { LEVELS } from '../content/types';
import { useBack } from '../lib/nav';
import { alignReading, oralLevel, paceNote, readingById, READINGS, saveReading, suggestedReading, type Reading, type Token } from '../lib/oral';
import { sfxCorrect, sfxFinish } from '../lib/sfx';
import { useAppState } from '../lib/store';
import { useVoice } from '../lib/useVoice';
import { countWords } from '../lib/writing';

const TABS: { id: Reading['kind']; label: string }[] = [
  { id: 'sound', label: 'Sonidos' },
  { id: 'text', label: 'Textos' },
  { id: 'story', label: 'Cuentos' },
];

/** «Leé en voz alta»: leés un texto y la app marca, palabra por palabra, qué se entendió. */
export function ReadAloud({ onExit }: { onExit: () => void }) {
  const s = useAppState();
  const [id, setId] = useState<string | null>(null);
  const me = LEVELS.indexOf(oralLevel(s));
  const [tab, setTab] = useState<Reading['kind']>('sound');
  const back = () => (id ? setId(null) : onExit());
  useBack(true, back, 2);
  const cur = id ? readingById(id) : null;
  if (cur) return <Reader key={cur.id} r={cur} onBack={back} />;

  const sug = suggestedReading(s);
  // Primero lo de tu nivel; después lo más fácil y lo más difícil.
  const dist = (r: Reading) => (LEVELS.indexOf(r.level) <= me ? me - LEVELS.indexOf(r.level) : 10 + LEVELS.indexOf(r.level));
  const list = READINGS.filter((r) => r.kind === tab).sort((a, b) => dist(a) - dist(b));
  return (
    <div className="screen oral">
      <div className="top-bar">
        <BackButton onClick={onExit} />
        <p className="eyebrow">Hablar</p>
      </div>
      <h1>Leé en voz alta</h1>
      <p className="small">Escuchás el modelo, leés vos y ves qué palabras se entendieron. Las que no, las practicás sueltas.</p>
      <button className="oral-pick" onClick={() => setId(sug.id)}>
        <span className="eyebrow">Lectura para hoy</span>
        <span className="oral-pick-title">{sug.title}</span>
        <span className="small">
          {sug.level} · {sug.parts.reduce((a, p) => a + countWords(p.en), 0)} palabras
        </span>
        <span className="task-cta">Leer</span>
      </button>
      <div className="chips" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`chip ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="oral-list">
        {list.map((r) => {
          const p = s.readings?.[r.id];
          return (
            <button key={r.id} className="oral-row" onClick={() => setId(r.id)}>
              <span className="oral-lv">{r.level}</span>
              <span className="oral-row-text">
                <b>{r.title}</b>
                <span className="small">
                  {r.credit ? `${r.credit} · ` : ''}
                  {r.parts.reduce((a, x) => a + countWords(x.en), 0)} palabras
                </span>
              </span>
              {p ? <span className="oral-score">{Math.round(p.score * 100)}%</span> : <Icon name="chevron" size={18} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Reader({ r, onBack }: { r: Reading; onBack: () => void }) {
  const v = useVoice();
  const [part, setPart] = useState(0);
  const [phase, setPhase] = useState<'ready' | 'reading' | 'work' | 'result'>('ready');
  const [res, setRes] = useState<{ tokens: Token[]; score: number; missed: string[]; wpm: number; heard: string } | null>(null);
  const [es, setEs] = useState(false);
  const [error, setError] = useState('');
  const [end, setEnd] = useState(false);
  const scores = useRef<{ score: number; wpm: number; n: number }[]>([]);
  const p = r.parts[part];
  const total = countWords(p.en);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const guard = useRef(0);
  useEffect(() => () => window.clearTimeout(guard.current), []);

  const begin = async () => {
    setError('');
    setRes(null);
    const max = Math.min(200, 20 + total * 1.6);
    try {
      await v.start(max);
      setPhase('reading');
      guard.current = window.setTimeout(() => void finish(), max * 1000);
    } catch {
      setError('No pude usar el micrófono. Revisá el permiso de la app en los ajustes del teléfono.');
    }
  };
  const finish = async () => {
    if (phaseRef.current !== 'reading') return;
    window.clearTimeout(guard.current);
    phaseRef.current = 'work';
    setPhase('work');
    const h = await v.stop();
    if (!h.text.trim()) {
      setError('No te escuché. Hablá a un palmo del teléfono y probá de nuevo.');
      setPhase('ready');
      return;
    }
    const a = alignReading(p.en, h.text);
    const wpm = h.secs > 1 ? Math.round(countWords(h.text) / (h.secs / 60)) : 0;
    scores.current[part] = { score: a.score, wpm, n: total };
    setRes({ ...a, wpm, heard: h.text });
    setPhase('result');
    if (a.score >= 0.85) sfxCorrect();
  };
  const next = () => {
    v.hush();
    if (part < r.parts.length - 1) {
      setPart(part + 1);
      setRes(null);
      setPhase('ready');
      setEs(false);
      window.scrollTo(0, 0);
      return;
    }
    const got = scores.current.filter(Boolean);
    const n = got.reduce((a, x) => a + x.n, 0);
    if (n) saveReading(r.id, got.reduce((a, x) => a + x.score * x.n, 0) / n, Math.round(got.reduce((a, x) => a + x.wpm * x.n, 0) / n));
    sfxFinish();
    setEnd(true);
  };

  if (end) {
    const got = scores.current.filter(Boolean);
    const n = got.reduce((a, x) => a + x.n, 0);
    const wpm = n ? Math.round(got.reduce((a, x) => a + x.wpm * x.n, 0) / n) : 0;
    return (
      <div className="screen oral">
        <p className="eyebrow">{r.title}</p>
        <h1>Lectura terminada</h1>
        <div className="oral-stats">
          <div>
            <b>{n ? Math.round((got.reduce((a, x) => a + x.score * x.n, 0) / n) * 100) : 0}%</b>
            <span>se entendió</span>
          </div>
          <div>
            <b>{wpm}</b>
            <span>palabras por minuto</span>
          </div>
        </div>
        <p>{paceNote(wpm)}</p>
        <button className="primary" onClick={onBack}>
          Listo
        </button>
      </div>
    );
  }

  return (
    <div className="screen oral">
      <div className="top-bar">
        <BackButton onClick={onBack} />
        <p className="eyebrow">
          {r.level} · {r.parts.length > 1 ? `Parte ${part + 1} de ${r.parts.length}` : 'Lectura'}
        </p>
      </div>
      <h1>{r.title}</h1>
      {r.credit && part === 0 && <p className="small">{r.credit}</p>}
      {r.tip && phase !== 'reading' && (
        <div className="card">
          <p className="card-title">Cómo suena</p>
          <p>{r.tip}</p>
          <div className="chips">
            {r.words?.map((w) => (
              <button key={w} className="chip" onClick={() => v.speak(w)}>
                ▶ {w}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className={`oral-page ${phase === 'reading' ? 'on' : ''}`}>
        {res ? (
          <p>
            {res.tokens.map((t, i) => (
              <span key={i}>
                {t.state === 'bad' ? (
                  <button className="tk bad" onClick={() => v.speak(t.text.replace(/[^A-Za-z'’-]/g, ''))} aria-label={`${t.text}: no se entendió. Escuchar`}>
                    {t.text}
                  </button>
                ) : (
                  <span className={`tk ${t.state}`}>{t.text}</span>
                )}{' '}
              </span>
            ))}
          </p>
        ) : phase === 'reading' ? (
          <p>{p.en}</p>
        ) : (
          <p>
            <Words text={p.en} />
          </p>
        )}
      </div>

      {phase === 'ready' && (
        <>
          <div className="row">
            <button className="secondary" onClick={() => (v.playing ? v.hush() : v.speak(p.en))}>
              {v.playing ? 'Parar' : '▶ Escuchar'}
            </button>
            <button className="secondary" onClick={() => v.speak(p.en, true)}>
              Más lento
            </button>
          </div>
          {p.es && (
            <button className="link" aria-expanded={es} onClick={() => setEs(!es)}>
              {es ? 'Ocultar la traducción' : 'Ver la traducción'}
            </button>
          )}
          {es && <p className="small">{p.es}</p>}
          {error && <p className="given">{error}</p>}
          {v.mic === false ? (
            <>
              <p className="small">Acá no hay micrófono disponible: escuchá el modelo, leelo en voz alta y seguí.</p>
              <button className="primary" onClick={next}>
                Ya lo leí
              </button>
            </>
          ) : (
            <button className="primary oral-go" disabled={v.mic === null} onClick={begin}>
              <Icon name="mic" size={20} /> {v.mic === null ? 'Preparando el micrófono…' : 'Leer en voz alta'}
            </button>
          )}
        </>
      )}
      {phase === 'reading' && (
        <button className="primary oral-go rec" onClick={finish}>
          <span className="rec-dot" aria-hidden="true" /> Terminé de leer
        </button>
      )}
      {phase === 'work' && <p className="center">Comparando con el texto…</p>}
      {phase === 'result' && res && (
        <>
          <div className="oral-stats">
            <div>
              <b>{Math.round(res.score * 100)}%</b>
              <span>se entendió</span>
            </div>
            <div>
              <b>{res.wpm}</b>
              <span>palabras por minuto</span>
            </div>
          </div>
          <p>{res.score >= 0.95 ? 'Se entendió casi todo. ' : res.score < 0.6 ? 'Escuchá el modelo una vez más y leelo más despacio. ' : ''}{paceNote(res.wpm)}</p>
          {res.missed.length > 0 && <WordDrill words={res.missed.slice(0, 6)} v={v} />}
          <button className={res.score >= 0.85 ? 'secondary' : 'primary'} onClick={begin}>
            Leerlo de nuevo
          </button>
          <button className={res.score >= 0.85 ? 'primary' : 'secondary'} onClick={next}>
            {part < r.parts.length - 1 ? 'Seguir' : 'Terminar'}
          </button>
          <p className="small">Se mide si te entienden, no el acento. El reconocedor también se equivoca: si una palabra te suena bien, seguí.</p>
        </>
      )}
    </div>
  );
}

/** Las palabras que no se entendieron, de a una: escuchar, repetir y ver si ahora sí. */
function WordDrill({ words, v }: { words: string[]; v: ReturnType<typeof useVoice> }) {
  const [state, setState] = useState<Record<string, 'ok' | 'bad'>>({});
  const [on, setOn] = useState<string | null>(null);
  const [wait, setWait] = useState(false);
  const tap = async (w: string) => {
    if (wait) return;
    if (on) {
      const cur = on;
      setOn(null);
      setWait(true);
      const h = await v.stop();
      setWait(false);
      const ok = alignReading(cur, h.text).score >= 0.99;
      setState((x) => ({ ...x, [cur]: ok ? 'ok' : 'bad' }));
      if (ok) sfxCorrect();
      return;
    }
    try {
      await v.start(8);
      setOn(w);
    } catch {
      setOn(null);
    }
  };
  return (
    <div className="card">
      <p className="card-title">Practicalas sueltas</p>
      {words.map((w) => (
        <div key={w} className="oral-word">
          <button className="icon" onClick={() => v.speak(w)} disabled={!!on} aria-label={`Escuchar ${w}`}>
            ▶
          </button>
          <b className={state[w] ?? ''}>{w}</b>
          <button className={`secondary mic-small ${on === w ? 'rec' : ''}`} disabled={wait || (!!on && on !== w)} onClick={() => tap(w)}>
            {on === w ? 'Listo' : state[w] === 'ok' ? '✓ Bien' : state[w] === 'bad' ? 'Otra vez' : 'Repetir'}
          </button>
        </div>
      ))}
    </div>
  );
}
