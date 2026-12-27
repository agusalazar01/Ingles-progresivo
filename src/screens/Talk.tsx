import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../components/BackButton';
import { Icon } from '../components/ui';
import { Words } from '../components/Words';
import { GOALS, PLAN, type TalkTopic } from '../content/talks';
import { groqReady, groqTalkFeedback, type GroqTalk } from '../lib/groq';
import { hapticFinish, hapticSoft } from '../lib/haptics';
import { useBack } from '../lib/nav';
import { asksFor, currentGoal, goalLabel, measureTalk, oralLevel, overused, planStep, reached, saveTalk, spokenHits, suggestedTopic, topicsFor } from '../lib/oral';
import { sfxFinish } from '../lib/sfx';
import { useAppState, type TalkTry } from '../lib/store';
import { useVoice } from '../lib/useVoice';
import { connectorsIn } from '../lib/writing';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Después de llegar al tiempo hay medio minuto más para redondear la idea. */
const EXTRA = 30;

type Stage = { v: 'pick' } | { v: 'prep' | 'talk' | 'work'; topic: TalkTopic } | { v: 'done'; topic: TalkTopic; now: TalkTry; before?: TalkTry; heardOk: boolean };

/** «Exponé un tema»: hablás solo, en voz alta, y el tiempo crece de a poco (1 → 2 → 3 → 4 minutos). */
export function Talk({ onExit }: { onExit: () => void }) {
  const s = useAppState();
  const v = useVoice();
  const step = currentGoal(s);
  const [goal, setGoal] = useState<number>(step.goal);
  const [stage, setStage] = useState<Stage>({ v: 'pick' });
  const [all, setAll] = useState(false);
  const [secs, setSecs] = useState(0);
  const [live, setLive] = useState('');
  const [error, setError] = useState('');
  const t0 = useRef(0);
  const timer = useRef(0);
  const rang = useRef(false);
  const stageRef = useRef(stage);
  stageRef.current = stage;
  const usesMic = v.mic === true;

  useEffect(() => () => window.clearInterval(timer.current), []);

  const leave = async () => {
    window.clearInterval(timer.current);
    if (stage.v === 'pick') return onExit();
    v.hush();
    if (stage.v === 'talk') await v.stop();
    setStage({ v: 'pick' });
  };
  useBack(true, () => void leave(), 2);

  const begin = async (topic: TalkTopic) => {
    setError('');
    setLive('');
    try {
      if (usesMic) await v.start(goal * 60 + EXTRA + 5, setLive);
      else v.hush();
    } catch {
      setError('No pude usar el micrófono. Revisá el permiso de la app en los ajustes del teléfono.');
      return;
    }
    rang.current = false;
    t0.current = Date.now();
    setSecs(0);
    setStage({ v: 'talk', topic });
    let part = 0;
    timer.current = window.setInterval(() => {
      const x = (Date.now() - t0.current) / 1000;
      setSecs(x);
      const k = planStep(goal, x);
      if (k !== part) {
        part = k;
        hapticSoft();
      }
      if (!rang.current && x >= goal * 60) {
        rang.current = true;
        hapticFinish();
      }
      if (x >= goal * 60 + EXTRA) void finish();
    }, 250);
  };

  const finish = async () => {
    const st = stageRef.current;
    if (st.v !== 'talk') return;
    window.clearInterval(timer.current);
    const wall = (Date.now() - t0.current) / 1000;
    const next: Stage = { v: 'work', topic: st.topic };
    stageRef.current = next;
    setStage(next);
    const h = usesMic ? await v.stop() : { text: '', secs: wall };
    // El tiempo que vale es el que hablaste; si no se entendió nada, el del reloj.
    const now = measureTalk(goal, h.text ? Math.max(1, h.secs) : wall, h.text, h.pauses);
    const before = s.talks?.[st.topic.id]?.at(-1);
    const heardOk = !!h.text.trim();
    // Menos de 15 segundos fue una prueba: no se guarda ni cuenta para hoy.
    if ((heardOk || !usesMic) && now.secs >= 15) saveTalk(st.topic.id, now);
    // Si saliste mientras transcribía, queda guardado pero no te saca de donde estás.
    if (stageRef.current.v !== 'work') return;
    if (reached(now) && (heardOk || !usesMic)) sfxFinish();
    setStage({ v: 'done', topic: st.topic, now, before, heardOk });
  };

  if (stage.v === 'prep') {
    const t = stage.topic;
    return (
      <div className="screen oral">
        <div className="top-bar">
          <BackButton onClick={leave} />
          <p className="eyebrow">Prepará · {goalLabel(goal)}</p>
        </div>
        <h1>{t.title}</h1>
        <p className="oral-prompt">
          <Words text={t.prompt} />
        </p>
        <div className="card">
          <p className="card-title">Ideas para contar</p>
          <ul className="oral-asks">
            {t.ask.slice(0, asksFor(goal)).map((q) => (
              <li key={q}>
                <Words text={q} />
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <p className="card-title">Frases para usar</p>
          {t.useful.map(([en, es]) => (
            <div key={en} className="example-row">
              <p>
                <b>{en}</b>
                <br />
                <span className="small">{es}</span>
              </p>
              <button className="icon" onClick={() => v.speak(en.replace(/…/g, ''))} aria-label={`Escuchar: ${en}`}>
                ▶
              </button>
            </div>
          ))}
        </div>
        <p className="small">Tomate un minuto para pensar en palabras sueltas, no en oraciones enteras. Si te trabás, decilo más simple y seguí.</p>
        {error && <p className="given">{error}</p>}
        {v.mic === false && <p className="small">Acá no hay micrófono disponible: igual podés hablar con el reloj, sin transcripción.</p>}
        <button className="primary oral-go" disabled={v.mic === null} onClick={() => begin(t)}>
          {v.mic === null ? 'Preparando el micrófono…' : `Empezar a hablar · ${goalLabel(goal)}`}
        </button>
      </div>
    );
  }

  if (stage.v === 'talk') {
    const plan = PLAN[goal] ?? PLAN[1];
    const k = planStep(goal, secs);
    const f = Math.min(1, secs / (goal * 60));
    const over = secs >= goal * 60;
    const R = 92;
    const C = 2 * Math.PI * R;
    return (
      <div className="screen oral oral-live">
        <div className="top-bar">
          <BackButton onClick={leave} label="Salir" />
          <p className="eyebrow">{stage.topic.title}</p>
        </div>
        <div className={`oral-clock ${over ? 'over' : ''}`} role="timer" aria-label={`${clock(secs)} de ${goalLabel(goal)}`}>
          <svg viewBox="0 0 220 220" aria-hidden="true">
            <circle cx="110" cy="110" r={R} className="oc-track" />
            <circle cx="110" cy="110" r={R} className="oc-fill" strokeDasharray={C} strokeDashoffset={C * (1 - f)} transform="rotate(-90 110 110)" />
            {plan.slice(1).map((p) => {
              const a = p.at * 2 * Math.PI - Math.PI / 2;
              return <circle key={p.at} cx={110 + R * Math.cos(a)} cy={110 + R * Math.sin(a)} r="4" className={f >= p.at ? 'oc-dot on' : 'oc-dot'} />;
            })}
          </svg>
          <div className="oc-mid">
            <span className="oc-time">{clock(secs)}</span>
            <span className="small">{over ? '¡Llegaste! Cerrá la idea' : `de ${clock(goal * 60)}`}</span>
          </div>
        </div>
        <div className="oral-step" key={k}>
          <p className="eyebrow">
            Ahora · {k + 1} de {plan.length}
          </p>
          <p className="oral-step-es">{plan[k].es}</p>
          <p className="oral-step-en">{plan[k].en}</p>
        </div>
        {plan[k + 1] && <p className="small center">Después: {plan[k + 1].es.toLowerCase()}</p>}
        <ul className="oral-asks tight">
          {stage.topic.ask.slice(0, asksFor(goal)).map((q) => (
            <li key={q}>{q}</li>
          ))}
        </ul>
        {live && <p className="small oral-live-text">{live.split(' ').slice(-14).join(' ')}</p>}
        <button className={over ? 'primary' : 'secondary'} onClick={finish}>
          Terminé
        </button>
      </div>
    );
  }

  if (stage.v === 'work')
    return (
      <div className="screen oral">
        <div className="oral-wait">
          <span className="oral-spin" aria-hidden="true" />
          <h2>Escuchando lo que dijiste…</h2>
          <p className="small">Con una exposición larga puede tardar unos segundos.</p>
        </div>
      </div>
    );

  if (stage.v === 'done')
    return (
      <Result
        stage={stage}
        level={oralLevel(s)}
        mic={usesMic}
        onAgain={() => setStage({ v: 'prep', topic: stage.topic })}
        onOther={() => {
          setGoal(currentGoal(s).goal);
          setStage({ v: 'pick' });
        }}
        onExit={onExit}
      />
    );

  const sug = suggestedTopic(s);
  const list = topicsFor(s);
  const goals = GOALS.filter((g) => g >= 1 || oralLevel(s) === 'A1');
  return (
    <div className="screen oral">
      <div className="top-bar">
        <BackButton onClick={onExit} />
        <p className="eyebrow">Hablar</p>
      </div>
      <h1>Exponé un tema</h1>
      <p className="small">Hablás solo, en voz alta, sin que nadie te apure. Empezás corto y el tiempo crece a medida que te sale.</p>
      <div className="card">
        <p className="card-title">Cuánto vas a hablar</p>
        <div className="oral-goals" role="radiogroup" aria-label="Cuánto vas a hablar">
          {goals.map((g) => (
            <button key={g} role="radio" aria-checked={goal === g} className={`oral-goal ${goal === g ? 'on' : ''} ${g < step.goal ? 'done' : ''}`} onClick={() => setGoal(g)}>
              <b>{g < 1 ? '30' : g}</b>
              <span>{g < 1 ? 'seg' : 'min'}</span>
            </button>
          ))}
        </div>
        <p className="small">
          {step.goal === GOALS[GOALS.length - 1]
            ? `Estás en el tiempo más largo: ${step.done} de ${step.need} completas.`
            : `Te toca ${goalLabel(step.goal)}: ${step.done} de ${step.need} completas para pasar a ${goalLabel(GOALS[GOALS.indexOf(step.goal as (typeof GOALS)[number]) + 1])}.`}
        </p>
      </div>
      <button className="oral-pick" onClick={() => setStage({ v: 'prep', topic: sug })}>
        <span className="eyebrow">Tema para hoy</span>
        <span className="oral-pick-title">{sug.title}</span>
        <span className="small">{sug.prompt}</span>
        <span className="task-cta">Prepararlo</span>
      </button>
      <h2>Otros temas</h2>
      <div className="oral-list">
        {list
          .filter((t) => t.id !== sug.id)
          .slice(0, all ? undefined : 6)
          .map((t) => {
            const tries = s.talks?.[t.id] ?? [];
            return (
              <button key={t.id} className="oral-row" onClick={() => setStage({ v: 'prep', topic: t })}>
                <span className="oral-lv">{t.level}</span>
                <span className="oral-row-text">
                  <b>{t.title}</b>
                  <span className="small">{tries.length ? `${tries.length} ${tries.length === 1 ? 'vez' : 'veces'} · la última, ${clock(tries.at(-1)!.secs)}` : t.prompt}</span>
                </span>
                <Icon name="chevron" size={18} />
              </button>
            );
          })}
      </div>
      {!all && list.length > 7 && (
        <button className="link" onClick={() => setAll(true)}>
          Ver los {list.length} temas
        </button>
      )}
    </div>
  );
}

function Delta({ now, before, unit, lessIsBetter }: { now: number; before?: number; unit?: string; lessIsBetter?: boolean }) {
  if (before === undefined || before === now) return null;
  const up = now > before;
  return (
    <span className={`oral-delta ${up !== !!lessIsBetter ? 'good' : ''}`}>
      {up ? '+' : '−'}
      {Math.abs(now - before)}
      {unit}
    </span>
  );
}

function Result({ stage, level, mic, onAgain, onOther, onExit }: { stage: Extract<Stage, { v: 'done' }>; level: string; mic: boolean; onAgain: () => void; onOther: () => void; onExit: () => void }) {
  const { now, before, topic, heardOk } = stage;
  const ok = reached(now) && (heardOk || !mic);
  const [ai, setAi] = useState<GroqTalk | 'wait' | 'fail' | null>(null);
  const [text, setText] = useState(false);
  const hits = spokenHits(now.text);
  const cons = connectorsIn(now.text);
  const rep = overused(now.text);

  useEffect(() => {
    if (!groqReady() || now.words < 15) return;
    let alive = true;
    setAi('wait');
    groqTalkFeedback({ text: now.text, level, topic: topic.prompt, minutes: Math.max(1, Math.round(now.secs / 60)) })
      .then((r) => alive && setAi(r))
      .catch(() => alive && setAi('fail'));
    return () => {
      alive = false;
    };
  }, [now, level, topic]);

  if (mic && !heardOk)
    return (
      <div className="screen oral">
        <h1>No te escuché</h1>
        <p>El micrófono no captó palabras. Fijate que no esté tapado y hablá a un palmo del teléfono.</p>
        <button className="primary" onClick={onAgain}>
          Probar de nuevo
        </button>
        <button className="link" onClick={onExit}>
          Salir
        </button>
      </div>
    );

  return (
    <div className="screen oral">
      <p className="eyebrow">{topic.title}</p>
      <h1>{ok ? `Hablaste ${goalLabel(now.goal)}` : 'Buen intento'}</h1>
      {!ok && (
        <p>
          {now.secs < now.goal * 60 * 0.9
            ? `Llegaste a ${clock(now.secs)} de ${clock(now.goal * 60)}. En la segunda vuelta sumá un ejemplo tuyo: es lo que más tiempo llena.`
            : 'Llegaste al tiempo, pero con silencios largos. La segunda vuelta siempre sale más corrida.'}
        </p>
      )}
      <div className="oral-stats">
        <div>
          <b>{clock(now.secs)}</b>
          <span>hablando</span>
          <Delta now={now.secs} before={before?.secs} unit=" s" />
        </div>
        {mic && (
          <>
            <div>
              <b>{now.wpm}</b>
              <span>palabras por minuto</span>
              <Delta now={now.wpm} before={before?.words ? before.wpm : undefined} />
            </div>
            <div>
              <b>{now.pauses ?? now.words}</b>
              <span>{now.pauses === undefined ? 'palabras' : now.pauses === 1 ? 'pausa larga' : 'pausas largas'}</span>
              {now.pauses === undefined ? <Delta now={now.words} before={before?.words || undefined} /> : <Delta now={now.pauses} before={before?.pauses} lessIsBetter />}
            </div>
          </>
        )}
      </div>
      {before && <p className="small">Los cambios son contra la última vez que contaste este tema.</p>}

      {ai === 'wait' && <p className="small">Buscando qué mejorar…</p>}
      {ai && typeof ai === 'object' && (
        <>
          {ai.good && (
            <div className="card">
              <p className="card-title">Lo que hiciste bien</p>
              <p>{ai.good}</p>
            </div>
          )}
          {ai.fixes.length > 0 && (
            <div className="card">
              <p className="card-title">Para corregir</p>
              {ai.fixes.map((f) => (
                <div key={f.wrong} className="oral-fix">
                  <p className="given">{f.wrong}</p>
                  <p className="correct">{f.better}</p>
                  <p className="small">{f.why}</p>
                </div>
              ))}
            </div>
          )}
          {ai.upgrades.length > 0 && (
            <div className="card">
              <p className="card-title">Dicho con más nivel</p>
              {ai.upgrades.map((u) => (
                <div key={u.from} className="oral-fix">
                  <p className="small">{u.from}</p>
                  <p className="correct">{u.to}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
      {(!ai || ai === 'fail') && hits.length > 0 && (
        <div className="card">
          <p className="card-title">Para corregir</p>
          {hits.slice(0, 5).map((h) => (
            <div key={h.id + h.found} className="oral-fix">
              <p className="given">{h.found}</p>
              {h.fix && <p className="correct">{h.fix}</p>}
              <p className="small">{h.msg}</p>
            </div>
          ))}
        </div>
      )}
      <div className="card">
        <p className="card-title">Para la segunda vuelta</p>
        <p>
          {ai && typeof ai === 'object' && ai.next
            ? ai.next
            : mic && cons.length < 3
              ? `Uní las ideas: usaste ${cons.length === 0 ? 'ningún conector' : `solo ${cons.join(' y ')}`}. Probá con however, for example y that's why.`
              : rep.length
                ? `Repetiste mucho «${rep.join('», «')}». Buscale un reemplazo a uno.`
                : 'Contá lo mismo con menos vueltas y más ejemplos. Repetir el tema es lo que más suelta el habla.'}
        </p>
      </div>
      {now.text && (
        <>
          <button className="link" aria-expanded={text} onClick={() => setText(!text)}>
            {text ? 'Ocultar lo que dije' : 'Ver lo que dije'}
          </button>
          {text && (
            <p className="card oral-text">
              <Words text={now.text} />
            </p>
          )}
        </>
      )}
      <button className="primary" onClick={onAgain}>
        Contarlo de nuevo
      </button>
      <button className="secondary" onClick={onOther}>
        Otro tema
      </button>
      <button className="link" onClick={onExit}>
        Terminar
      </button>
    </div>
  );
}
