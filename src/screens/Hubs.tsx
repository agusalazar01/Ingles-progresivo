import type { Route } from '../App';
import { BackButton } from '../components/BackButton';
import { TaskRow } from '../components/ui';
import { callsForUnit } from '../content/calls';
import { UNITS } from '../content/curriculum';
import { ROLEPLAYS } from '../content/roleplays/catalog';
import { currentGoal, goalLabel, suggestedReading, suggestedTopic } from '../lib/oral';
import { nextUnit } from '../lib/progress';
import { useAppState } from '../lib/store';
import { WORKSHOP } from '../gen/verbs';
import { availableFamilies } from './Practice';
import { nextVerb } from './Verbs';

/** «Hablar»: todo lo que se practica en voz alta, en un solo lugar. */
export function Speak({ go }: { go: (r: Route) => void }) {
  const s = useAppState();
  const step = currentGoal(s);
  const topic = suggestedTopic(s);
  const reading = suggestedReading(s);
  const rpDone = Object.keys(s.roleplays ?? {}).length;
  // Llamada con Oliver: la de la unidad que toca (o la última que hiciste) y que todavía no hiciste.
  const call = (() => {
    const u = nextUnit(s);
    const done = UNITS.filter((x) => s.units[x.id]?.status === 'mastered');
    for (const x of [u, ...done.reverse()]) {
      const c = x && (callsForUnit(x.id).find((k) => !s.calls[k.id]) ?? callsForUnit(x.id)[0]);
      if (x && c) return { c, unitId: x.id };
    }
    return null;
  })();
  return (
    <div className="screen">
      <h1>Hablar</h1>
      <p className="small">Lo que se practica en voz alta es lo que después te sale en una charla.</p>
      <h2>Solo, a tu ritmo</h2>
      <div className="card plan">
        <TaskRow icon="mic" tone="sun" title="Exponé un tema" detail={`${goalLabel(step.goal)} · hoy: ${topic.title}`} onClick={() => go({ name: 'talk' })} />
        <TaskRow icon="words" tone="sky" title="Leé en voz alta" detail={`Lectura y pronunciación · hoy: ${reading.title}`} onClick={() => go({ name: 'read' })} />
      </div>
      <h2>Con alguien</h2>
      <div className="card plan">
        <TaskRow icon="masks" tone="violet" title="Roleplays" detail={`${rpDone} de ${ROLEPLAYS.length} situaciones reales`} onClick={() => go({ name: 'roleplays' })} />
        {call && <TaskRow icon="call" tone="good" title="Llamar a Oliver" detail={call.c.title} onClick={() => go({ name: 'call', callId: call.c.id, unitId: call.unitId })} />}
        <TaskRow icon="chat" tone="sky" title="Charla con la profe" detail="Hablás de lo que quieras y te corrige. Usa internet" onClick={() => go({ name: 'tutor' })} />
      </div>
    </div>
  );
}

/** «Armar frases»: las herramientas para construir oraciones, juntas. */
export function Sentences({ go, onExit }: { go: (r: Route) => void; onExit: () => void }) {
  const s = useAppState();
  const missed = s.build?.missed.length ?? 0;
  const verb = nextVerb(s.verbs);
  const families = availableFamilies();
  return (
    <div className="screen">
      <div className="top-bar">
        <BackButton onClick={onExit} />
      </div>
      <h1>Armar frases</h1>
      <p className="small">De las palabras sueltas a la oración entera.</p>
      <div className="card plan">
        <TaskRow icon="blocks" tone="sun" title="Armá la frase" detail={missed ? `${missed} para repasar` : 'Como en clase: palabras clave y el tiempo verbal'} onClick={() => go({ name: 'build' })} />
        <TaskRow icon="spark" tone="violet" title="Frases por estructura" detail="Patrones para oraciones cada vez más largas" onClick={() => go({ name: 'structures' })} />
        <TaskRow icon="grid" tone="sky" title="Los 12 tiempos" detail="La tabla entera y práctica mezclada" onClick={() => go({ name: 'tenses' })} />
        <TaskRow icon="verb" tone="good" title="Taller de verbos" detail={verb ? `Próximo: ${verb.base} (${verb.es})` : `${WORKSHOP.length} verbos dominados`} onClick={() => go({ name: 'verbs' })} />
        <TaskRow icon="chat" tone="sun" title="Expresiones" detail="Phrasal verbs, modales y frases de Australia" onClick={() => go({ name: 'expressions' })} />
      </div>
      {families.length > 0 && (
        <div className="card">
          <p className="card-title">Práctica mezclada</p>
          <p className="small">Reglas parecidas, juntas y contra reloj: elegís la correcta sin la pista de la unidad.</p>
          <div className="chips">
            {families.map((f) => (
              <button key={f.name} className="chip" onClick={() => go({ name: 'mixed', family: f.name })}>
                {f.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
