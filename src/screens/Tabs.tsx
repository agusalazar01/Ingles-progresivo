import { Fragment, useState } from 'react';
import { TENSE_UNIT_IDS } from './Tenses';
import { LEVELS } from '../content/types';
import { UNITS } from '../content/curriculum';
import { daysSince, groupPercent, isDone, lastTest, nextUnit, pathLevel, previousLevelDone, unitPercent, unitStatus } from '../lib/progress';
import { THEMES, themeUnits } from '../content/themes';
import { dueKeys, streak, today, useAppState } from '../lib/store';
import { APP_VERSION, BUILD } from '../lib/update';
import type { Route } from '../App';
import { BackButton } from '../components/BackButton';
import { currentGoal, goalLabel, suggestedReading } from '../lib/oral';
import { currentNode, describeNode, routeForNode } from '../lib/path';
import { WORKSHOP } from '../gen/verbs';
import { coreUnits, levelUnitsDone } from '../lib/progress';
import { nextLesson } from '../lib/writing';
import { BANDS, bandProgress } from '../lib/vocab';
import { Icon, Ring, TaskRow, Tile, WeekBars, WeekDots } from '../components/ui';

const REVIEW_BATCH = 20;
const RETEST_DAYS = 28;

export function Home({ go }: { go: (r: Route) => void }) {
  const s = useAppState();
  const due = dueKeys(s);
  const test = lastTest(s);
  const errorCount = Object.keys(s.errors).length;
  const days = streak(s);
  const pathPct = groupPercent(s, UNITS.map((u) => u.id));
  const nw = nextLesson(s);
  const day = today();
  const did = s.daily?.day === day ? s.daily : undefined;

  // La sesión de hoy: repasar, un paso del camino y hablar (un día exponés, al otro leés en voz alta).
  const cur = currentNode(s);
  const learn = cur && describeNode(cur.node, cur.sec);
  const talkDay = new Date().getDate() % 2 === 0;
  const tg = currentGoal(s);
  const parts = [
    {
      id: 'review',
      icon: 'review',
      tone: 'sun' as const,
      title: 'Repasar',
      detail: due.length ? `${Math.min(due.length, REVIEW_BATCH)} para recordar antes de que se olviden` : 'Al día: no hay nada pendiente',
      done: !!did?.review || due.length === 0,
      run: () => go({ name: 'review', keys: due.slice(0, REVIEW_BATCH), title: 'Repaso del día' }),
      can: due.length > 0,
    },
    {
      id: 'learn',
      icon: 'spark',
      tone: 'violet' as const,
      title: 'Aprender',
      detail: learn ? learn.title : 'Terminaste el camino',
      done: !!did?.learn || !cur,
      run: () => go((cur && routeForNode(cur.node)) ?? { name: 'path' }),
      can: !!cur,
    },
    {
      id: 'speak',
      icon: 'mic',
      tone: 'sky' as const,
      title: 'Hablar',
      detail: talkDay ? `Exponé un tema · ${goalLabel(tg.goal)}` : `Leé en voz alta · ${suggestedReading(s).title}`,
      done: !!did?.speak,
      run: () => go({ name: talkDay ? 'talk' : 'read' }),
      can: true,
    },
  ];
  const left = parts.filter((p) => !p.done);
  const next = left[0];

  return (
    <div className="screen">
      <div className="brand-row">
        <p className="brand">
          Crioll<span>English</span>
        </p>
      </div>
      <div className="hero">
        <div className="hero-top">
          <Ring value={pathPct}>
            <span className="ring-num">{Math.round(pathPct * 100)}%</span>
          </Ring>
          <div className="hero-level">
            <p className="eyebrow">Tu nivel</p>
            <p className="level">{test ? (test.level ?? 'A1 inicial') : (pathLevel(s).level ?? 'A1 inicial')}</p>
            <p className="small">del camino completado</p>
          </div>
          <div className={`streak ${days > 0 ? 'on' : ''}`}>
            <Icon name="flame" size={22} />
            <p className="streak-num">{days}</p>
            <p className="small">{days === 1 ? 'día' : 'días'}</p>
          </div>
        </div>
        <WeekDots activity={s.activity} />
      </div>

      <h2>Hoy</h2>
      <div className="card plan">
        {parts.map((p) => (
          <TaskRow key={p.id} icon={p.icon} tone={p.tone} title={p.title} detail={p.detail} done={p.done} onClick={p.can ? p.run : undefined} />
        ))}
        {next ? (
          <button className="primary today-go" onClick={next.run}>
            {left.length === parts.length || !(did?.review || did?.learn || did?.speak) ? 'Empezar' : `Seguir: ${next.title.toLowerCase()}`}
          </button>
        ) : (
          <p className="small center">Listo por hoy. Si querés más, seguí con el camino.</p>
        )}
      </div>

      <h2>Practicar</h2>
      <div className="tiles">
        <Tile icon="mic" tone="sky" title="Hablar" detail="Exponer, leer, roleplays y charlas" onClick={() => go({ name: 'speak' })} />
        <Tile icon="blocks" tone="violet" title="Armar frases" detail="Tiempos, verbos, estructuras y expresiones" onClick={() => go({ name: 'sentences' })} />
        <Tile icon="chat" tone="good" title="Escribir" detail={nw ? `Seguí: ${nw.title} (${nw.level})` : 'Textos de hasta 200 palabras'} onClick={() => go({ name: 'writing' })} />
        <Tile icon="alert" tone="bad" title="Mis errores" detail={errorCount ? `${errorCount} para practicar` : 'Todavía no hay'} onClick={() => go({ name: 'errors' })} />
      </div>
      {test && daysSince(test.date) >= RETEST_DAYS && (
        <div className="card accent">
          <p className="card-title">Hora de medir tu nivel</p>
          <p>Pasaron {daysSince(test.date)} días desde tu último test.</p>
          <button className="primary" onClick={() => go({ name: 'placement', retest: true })}>
            Hacer el test
          </button>
        </div>
      )}
    </div>
  );
}

const STATUS_LABEL = { locked: 'Bloqueada', available: 'Disponible', progress: 'En curso', mastered: '✓ Completada', placed: 'Disponible · ya la conocés por el test' } as const;

const Bar = ({ value }: { value: number }) => (
  <div className="mini-bar">
    <div style={{ width: `${Math.round(value * 100)}%` }} />
  </div>
);

export function Path({ go }: { go: (r: Route) => void }) {
  const s = useAppState();
  const next = nextUnit(s);
  // Se abre solo el tema donde estás; los demás se despliegan al tocarlos.
  const current = THEMES.find((t) => next && t.units.includes(next.id))?.id ?? THEMES[0]?.id;
  const [open, setOpen] = useState<Record<string, boolean>>(current ? { [current]: true } : {});
  const total = UNITS.length;
  const doneAll = UNITS.filter((u) => isDone(s, u.id)).length;
  return (
    <div className="screen">
      <h1>Tu camino</h1>
      <p className="small">
        {doneAll} de {total} unidades completadas. Dentro de cada tema van de fácil a difícil y se abren a medida que dominás lo anterior.
      </p>
      <button className="practice-test" onClick={() => go({ name: 'expressions' })}>
        <span className="unit-title">Catálogo de expresiones</span>
        <span className="unit-status">Phrasal verbs, modales, inglés de Australia y del habla: cada una en varios tiempos, con su desglose</span>
      </button>
      <button className="practice-test" onClick={() => go({ name: 'verbs' })}>
        <span className="unit-title">Taller de verbos</span>
        <span className="unit-status">
          {WORKSHOP.filter((v) => (s.verbs[v.id] ?? 0) >= 4).length} de {WORKSHOP.length} verbos dominados · de los más usados a los menos, en todos los tiempos
        </span>
      </button>
      {THEMES.map((t) => {
        const units = themeUnits(t);
        const pct = groupPercent(s, t.units);
        const done = units.filter((u) => isDone(s, u.id)).length;
        const isOpen = !!open[t.id];
        const block = (
          <section key={t.id} className={`theme ${isOpen ? 'open' : ''} ${done === units.length ? 'complete' : ''}`}>
            <button className="theme-head" aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [t.id]: !o[t.id] }))}>
              <Ring value={pct} size={44} stroke={5}>
                {done === units.length ? <Icon name="check" size={16} /> : <span className="ring-small">{done}/{units.length}</span>}
              </Ring>
              <span className="theme-text">
                <span className="theme-title">
                  {t.title}
                  {t.id === current && <span className="tag here">Estás acá</span>}
                </span>
                <span className="small">{t.desc}</span>
              </span>
              <span className="theme-chev">
                <Icon name="chevron" size={18} />
              </span>
            </button>
            {isOpen && (
              <div className="theme-units">
                {units.map((u) => {
                  const st = unitStatus(s, u.id);
                  const needs = u.prereqs.filter((p) => !isDone(s, p)).map((p) => UNITS.find((x) => x.id === p)!.title);
                  if (!previousLevelDone(s, u.level)) {
                    const prev = LEVELS[LEVELS.indexOf(u.level) - 1];
                    const left = coreUnits(prev).filter((x) => !isDone(s, x.id)).length;
                    needs.push(`${left} ${left === 1 ? 'unidad más básica' : 'unidades más básicas'}`);
                  }
                  const p = unitPercent(s, u.id);
                  const r = s.resume[u.id];
                  return (
                    <button key={u.id} className={`unit ${st}`} disabled={st === 'locked'} onClick={() => go({ name: 'lesson', unitId: u.id, resume: !!r })}>
                      <span className="unit-mark">
                        <Icon name={st === 'mastered' ? 'check' : st === 'locked' ? 'lock' : 'chevron'} size={16} />
                      </span>
                      <span className="unit-body">
                        <span className="unit-title">
                          {u.title} <span className="tag">{u.axis}</span>
                        </span>
                        <span className="unit-status">
                          {STATUS_LABEL[st]}
                          {st === 'progress' && ` · ${Math.round(p * 100)}%`}
                          {r && ' · seguí donde quedaste'}
                          {st === 'locked' && needs.length > 0 && ` · antes: ${needs.join(', ')}`}
                        </span>
                        {st === 'progress' && <Bar value={p} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        );
        return t.id === 'future' ? (
          <Fragment key={t.id}>
            {block}
            <button className="practice-test" onClick={() => go({ name: 'tenses' })}>
              <span className="unit-title">Los 12 tiempos juntos</span>
              <span className="unit-status">
                {TENSE_UNIT_IDS.filter((id) => isDone(s, id)).length} de 12 completados · la tabla entera y práctica con frases nuevas de cada tiempo o de todos mezclados
              </span>
            </button>
          </Fragment>
        ) : (
          block
        );
      })}
      <section className="level-block">
        <h2>Pruebas de nivel</h2>
        <p className="small">Para saber en qué nivel estás (A1 a C1). Cada prueba se habilita al terminar todas las unidades de ese nivel; no bloquea nada y se repite cuando quieras.</p>
        {LEVELS.map((L) => {
          const units = coreUnits(L);
          const done = units.filter((u) => isDone(s, u.id)).length;
          const open = levelUnitsDone(s, L);
          return (
            <button key={L} className={`practice-test ${open ? '' : 'locked'}`} disabled={!open} onClick={() => go({ name: 'exam', level: L })}>
              <span className="unit-title">Prueba de práctica {L}</span>
              <span className="unit-status">
                {open
                  ? `Todo lo de ${L} mezclado, con explicación de cada error${s.levels[L] && s.levels[L]!.score < 1 ? ` · mejor resultado: ${Math.round(s.levels[L]!.score * 100)}%` : ''}`
                  : `Se habilita al terminar ${units.length - done} ${units.length - done === 1 ? 'unidad' : 'unidades'} más`}
              </span>
            </button>
          );
        })}
      </section>
    </div>
  );
}

export function Errors({ go, onBack }: { go: (r: Route) => void; onBack: () => void }) {
  const s = useAppState();
  const list = Object.values(s.errors).sort((a, b) => b.count - a.count || b.last.localeCompare(a.last));
  return (
    <div className="screen">
      <div className="top-bar">
        <BackButton onClick={onBack} />
      </div>
      <h1>Mis errores</h1>
      <p className="small">
        Lo que fallás queda acá. Cuando lo respondés bien a la primera en un repaso, baja; si lo acertás de nuevo, desaparece.
      </p>
      {list.length === 0 ? (
        <p>Todavía no hay errores registrados.</p>
      ) : (
        <>
          <button className="primary" onClick={() => go({ name: 'review', keys: list.slice(0, 15).map((e) => e.key), title: 'Práctica de errores' })}>
            Practicar los {Math.min(list.length, 15)} más frecuentes
          </button>
          <ul className="errors">
            {list.map((e) => (
              <li key={e.key}>
                <p className="small">
                  {UNITS.find((u) => u.id === e.unitId)?.title} · {e.count} {e.count === 1 ? 'vez' : 'veces'}
                </p>
                <p className="prompt-sm">{e.prompt}</p>
                <p className="given">Pusiste: {e.given}</p>
                <p className="correct">Correcto: {e.correct}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function Progress({ go }: { go: (r: Route) => void }) {
  const s = useAppState();
  const { level, next, progress } = pathLevel(s);
  const test = lastTest(s);
  const mastered = Object.values(s.units).filter((u) => u.status === 'mastered').length;
  const retention = s.stats.reviews ? Math.round((s.stats.correct / s.stats.reviews) * 100) : null;
  return (
    <div className="screen">
      <h1>Progreso</h1>
      <div className="card">
        <p className="card-title">Nivel según tu camino</p>
        <p className="level">{level ?? 'A1 inicial'}</p>
        {next && (
          <>
            <div className="bar">
              <div className="bar-fill" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="small">
              {Math.round(progress * 100)}% de las unidades de {next}
            </p>
          </>
        )}
      </div>
      <div className="card">
        <p className="card-title">Último test de nivel</p>
        {test ? (
          <>
            <p>
              {test.level ?? 'A1 inicial'} · hace {daysSince(test.date)} días
            </p>
            <ul className="stats">
              {Object.entries(test.perSkill).map(([k, v]) => (
                <li key={k}>
                  <span>{k}</span>
                  <span>{Math.round((v!.correct / v!.total) * 100)}%</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Todavía no hiciste el test.</p>
        )}
        <button className="secondary" onClick={() => go({ name: 'placement', retest: !!test })}>
          {test ? 'Repetir el test' : 'Hacer el test'}
        </button>
      </div>
      <div className="card">
        <p className="card-title">Constancia</p>
        <p className="small">
          Días que practicaste cada semana (últimas 8). Racha actual: <b>{streak(s)}</b> {streak(s) === 1 ? 'día' : 'días'}.
        </p>
        <WeekBars activity={s.activity} />
      </div>
      <div className="card">
        <p className="card-title">Unidades por nivel</p>
        <div className="level-rows">
          {LEVELS.map((L) => {
            const us = UNITS.filter((u) => u.level === L);
            if (!us.length) return null;
            const d = us.filter((u) => isDone(s, u.id)).length;
            return (
              <div key={L} className="level-row">
                <span className="level-name">{L}</span>
                <span className="mini-bar">
                  <div style={{ width: `${(d / us.length) * 100}%` }} />
                </span>
                <span className="level-count">
                  {d}/{us.length}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <div className="card">
        <p className="card-title">Vocabulario</p>
        <div className="level-rows">
          {BANDS.map((b) => {
            const bp = bandProgress(s, b.level);
            return (
              <div key={b.level} className="level-row">
                <span className="level-name">{b.level}</span>
                <span className="mini-bar">
                  <div style={{ width: `${(bp.added / bp.total) * 100}%` }} />
                </span>
                <span className="level-count">
                  {bp.added}/{bp.total}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <TalkCard />
      {s.tests.length > 1 && (
        <div className="card">
          <p className="card-title">Historial de tests</p>
          <ul className="stats">
            {s.tests.map((t) => (
              <li key={t.date}>
                <span>{new Date(t.date).toLocaleDateString('es-UY')}</span>
                <span>{t.level ?? 'A1 inicial'}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="card">
        <p className="card-title">Números</p>
        <ul className="stats">
          <li>
            <span>Unidades dominadas</span>
            <span>{mastered}</span>
          </li>
          <li>
            <span>Roleplays hechos</span>
            <span>{Object.keys(s.roleplays ?? {}).length}</span>
          </li>
          <li>
            <span>Llamadas con Oliver</span>
            <span>{Object.keys(s.calls).length}</span>
          </li>
          <li>
            <span>Repasos hechos</span>
            <span>{s.stats.reviews}</span>
          </li>
          <li>
            <span>Aciertos en repasos</span>
            <span>{retention === null ? '—' : `${retention}%`}</span>
          </li>
        </ul>
      </div>
      <button className="secondary" onClick={() => go({ name: 'errors' })}>
        Mis errores ({Object.keys(s.errors).length})
      </button>
      <button className="secondary" onClick={() => go({ name: 'settings' })}>
        Configuración (apariencia, voces y más)
      </button>
      <p className="small center">
        CriollEnglish · Learn English, a lo criollo · v{APP_VERSION}
        {BUILD ? ` · compilación ${BUILD}` : ' · desarrollo'}
      </p>
    </div>
  );
}

/** Cómo viene el habla: las últimas exposiciones, en palabras por minuto. */
function TalkCard() {
  const s = useAppState();
  const all = Object.values(s.talks ?? {})
    .flat()
    .filter((t) => t.words > 0)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-8);
  if (!all.length) return null;
  const max = Math.max(150, ...all.map((t) => t.wpm));
  const g = currentGoal(s);
  return (
    <div className="card">
      <p className="card-title">Hablar</p>
      <p className="small">Palabras por minuto en tus últimas exposiciones. Ahora te toca hablar {goalLabel(g.goal)}.</p>
      <div className="bars" role="img" aria-label={`Palabras por minuto: ${all.map((t) => t.wpm).join(', ')}`}>
        {all.map((t, i) => (
          <div key={t.date} className={`bars-col ${i === all.length - 1 ? 'now' : ''}`}>
            <span className="bars-num">{t.wpm}</span>
            <span className="bars-bar">
              <span style={{ height: `${(t.wpm / max) * 100}%` }} />
            </span>
            <span className="bars-label">{new Date(t.date).toLocaleDateString('es-UY', { day: 'numeric', month: 'numeric' })}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Welcome({ go }: { go: (r: Route) => void }) {
  return (
    <div className="screen welcome">
      <div className="brand-block">
        <img className="welcome-logo" src="/brand/logo.webp" alt="CriollEnglish" />
      </div>
      <p>
        Aprendés en orden: cada tema se apoya en el anterior. Usamos los métodos con más evidencia: recordar activamente en vez de releer, repasos espaciados en el tiempo, y corrección que te hace pensar.
      </p>
      <p>Primero, veamos tu nivel para no empezar de cero si ya sabés.</p>
      <button className="primary" onClick={() => go({ name: 'placement', retest: false })}>
        Hacer el test de nivel
      </button>
      <button className="link" onClick={() => go({ name: 'home', skipWelcome: true })}>
        Empezar desde el principio (A1)
      </button>
    </div>
  );
}

/** Elegir la voz: la del teléfono (recomendado) o una voz fija de la lista. */
