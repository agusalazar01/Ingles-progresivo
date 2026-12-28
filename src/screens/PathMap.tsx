import { useEffect, useMemo, useRef, useState } from 'react';
import type { Route } from '../App';
import { LEVEL_GOALS, SECTIONS, type PathSection } from '../content/path';
import { unitById } from '../content/curriculum';
import { LEVELS, type Level } from '../content/types';
import { PathIcon } from '../components/PathIcons';
import { Prop, Scene } from '../components/Scenery';
import { Icon } from '../components/ui';
import { NODE_LABEL, currentNode, describeNode, levelStarts, markNode, nodeStates, routeForNode, sectionOpen, sectionRows, type NodeState, type PathNode, type PathRow } from '../lib/path';
import { say } from '../lib/speech';
import { useAppState } from '../lib/store';

/** Geometría del camino. */
const W = 340;
const NODE_H = 98;
const DIV_H = 70;
const OFF = [0, 52, 82, 52, 0, -52, -82, -52];

const LEVEL_NAME: Record<Level, string> = {
  A1: 'Primeros pasos',
  A2: 'Me defiendo',
  B1: 'Me arreglo solo',
  B2: 'Hablo con soltura',
  C1: 'Como en casa',
};

/** El viaje: de casa a Australia. */
const LEVEL_PLACE: Record<Level, string> = { A1: 'El campo', A2: 'Las sierras', B1: 'El mar', B2: 'El desierto rojo', C1: 'La ciudad' };

/** Nodos especiales: llevan una etiqueta debajo para que se reconozcan de un vistazo. */
const TAGGED = new Set(['roleplay', 'story', 'postcard', 'review', 'exam']);

interface Placed {
  row: PathRow;
  x: number;
  y: number;
  h: number;
}

/**
 * Etapas con paisaje en 3D (imágenes de scripts/paisajes). La imagen mide 480×1568 y se repite; el sendero ya viene
 * dibujado y pasa por el centro de cada paso, así que ahí los carteles de unidad ocupan un paso entero (`even`).
 */
const REAL: Partial<Record<Level, string>> = { A1: 'campo' };
const TILE_H = NODE_H * 16;
const img = (name: string) => `${import.meta.env.BASE_URL}camino/${name}.webp`;

function layout(rows: PathRow[], even = false): { placed: Placed[]; height: number } {
  let y = 0;
  let k = 0;
  const placed = rows.map((row) => {
    const h = even || 'node' in row ? NODE_H : DIV_H;
    const x = W / 2 + (even || 'node' in row ? OFF[k++ % OFF.length] : 0);
    const p = { row, x, y: y + h / 2, h };
    y += h;
    return p;
  });
  return { placed, height: y };
}

/** Curva suave (Catmull-Rom → Bézier) que pasa por todos los nodos. */
function smooth(pts: { x: number; y: number }[]): string {
  if (!pts.length) return '';
  let d = `M${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x},${c1.y} ${c2.x},${c2.y} ${p2.x},${p2.y}`;
  }
  return d;
}

const ICON: Record<PathNode['kind'], Parameters<typeof PathIcon>[0]['name']> = {
  guide: 'guidebook',
  lesson: 'lesson',
  listen: 'listen',
  practice: 'practice',
  roleplay: 'roleplay',
  story: 'story',
  postcard: 'postcard',
  review: 'review',
  exam: 'exam',
};

/**
 * El camino: niveles (etapas) con sus secciones. Cada sección es una curva de nodos con forma de moneda.
 * Arriba, un cartel fijo dice en qué sección estás mirando; al tocar un nodo se abre una tarjeta con qué es y el botón para empezar.
 */
export function PathMap({ go }: { go: (r: Route) => void }) {
  const s = useAppState();
  const states = useMemo(() => nodeStates(s), [s]);
  const starts = levelStarts();
  const currentRef = useRef<HTMLButtonElement>(null);
  const [card, setCard] = useState<PathSection | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // Se abre la etapa y la sección donde estás; el resto queda plegado y se abre al tocarlo.
  const [here] = useState(() => currentNode(s)?.sec ?? SECTIONS[SECTIONS.length - 1]);
  const [level, setLevel] = useState<Level | null>(here.level);
  const [openSec, setOpenSec] = useState<string | null>(here.id);
  const [awayFromCurrent, setAway] = useState(false);
  const [guide, setGuide] = useState<PathSection | null>(null);

  // Al entrar, el camino se ubica en el paso que toca.
  useEffect(() => {
    const t = setTimeout(() => currentRef.current?.scrollIntoView({ block: 'center' }), 60);
    return () => clearTimeout(t);
  }, []);

  // ¿El paso actual quedó fuera de la vista? (para el botón que vuelve a él)
  useEffect(() => {
    const cur = currentRef.current;
    if (!cur) return setAway(true);
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { rootMargin: '-80px 0px -90px 0px' });
    io.observe(cur);
    return () => io.disconnect();
  }, [level, openSec]);

  // Tocar fuera de la tarjeta la cierra.
  useEffect(() => {
    if (!picked) return;
    const close = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!el.closest('.pn-pop') && !el.closest('.pn')) setPicked(null);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [picked]);

  const start = (n: PathNode) => {
    setPicked(null);
    const r = routeForNode(n);
    if (r) return go(r);
    setCard(SECTIONS.find((x) => x.id === n.sectionId)!);
  };

  const secStats = (sec: PathSection) => {
    const ns = sectionRows(sec).flatMap((r) => ('node' in r ? [r.node] : []));
    return { done: ns.filter((n) => states.get(n.id) === 'done').length, total: ns.length };
  };
  const levelStats = (lv: Level) => {
    let done = 0;
    let total = 0;
    for (const sec of SECTIONS.filter((x) => x.level === lv)) {
      const st = secStats(sec);
      done += st.done;
      total += st.total;
    }
    return { done, total };
  };

  /** La sección abierta: el paisaje arriba y el camino que sale de él. */
  const Track = ({ sec, i, k }: { sec: PathSection; i: number; k: number }) => {
    const real = REAL[sec.level];
    const { placed, height } = layout(sectionRows(sec), !!real);
    const pts = placed.filter((p) => 'node' in p.row);
    const here_ = pts.map((p) => states.get((p.row as { node: PathNode }).node.id) ?? 'locked');
    const reach = Math.max(here_.lastIndexOf('done'), here_.indexOf('current'));
    const from = { x: W / 2 + (k % 2 ? -34 : 34), y: 6 };
    const line = smooth([from, ...pts]);
    const walked = reach >= 0 ? smooth(real ? pts.slice(0, reach + 1) : [from, ...pts.slice(0, reach + 1)]) : '';
    let prop = i;
    return (
      <div
        className={`pm-land ${real ? 'real' : ''}`}
        style={real ? { backgroundImage: `url(${img(`${real}-${s.settings.theme === 'dark' ? 'noche' : 'dia'}`)})`, backgroundPosition: `center ${k % 2 ? -TILE_H / 2 : 0}px` } : undefined}
      >
        {real ? <Air /> : <Scene level={sec.level} seed={k} className="pm-scene" />}
        <div className="pm-track" style={{ height: height + (real ? 40 : 26), width: W }}>
          {real && (
            <svg className="pm-line" width={W} height={height} aria-hidden="true">
              {walked && <path className="pm-steps" d={walked} />}
            </svg>
          )}
          <svg className={`pm-line ${real ? 'off' : ''}`} width={W} height={height} aria-hidden="true">
            {/* el camino nace angosto en el horizonte */}
            <path className="pm-far-edge" d={`M${from.x - 5},-40H${from.x + 5}L${from.x + 17},8H${from.x - 17}Z`} />
            <path className="pm-far-road" d={`M${from.x - 3},-40H${from.x + 3}L${from.x + 13},9H${from.x - 13}Z`} />
            <path className="pm-road-edge" d={line} />
            <path className="pm-road" d={line} />
            {walked && <path className="pm-road-walked" d={walked} />}
            <path className="pm-road-dash" d={line} />
          </svg>
          {placed.map((p, j) => {
            if ('divider' in p.row)
              return (
                <p key={`d${j}`} className="pm-unit" style={{ top: p.y - 17, left: (p.x - W / 2) * (real ? 1 : 0), right: -(p.x - W / 2) * (real ? 1 : 0) }}>
                  <span>{p.row.divider}</span>
                </p>
              );
            const n = p.row.node;
            const st: NodeState = states.get(n.id) ?? 'locked';
            const big = n.kind === 'exam' || n.kind === 'review';
            const isPicked = picked === n.id;
            const info = describeNode(n, sec);
            return (
              <div key={n.id} className="pn-wrap" style={{ top: p.y - p.h / 2, left: p.x - 50 }}>
                {st === 'current' && <span className="pn-bubble">{n.kind === 'guide' ? 'Empezá acá' : 'Seguí acá'}</span>}
                <button
                  ref={st === 'current' ? currentRef : undefined}
                  className={`pn k-${n.kind} s-${st} ${big ? 'big' : ''} ${isPicked ? 'picked' : ''}`}
                  onClick={() => setPicked(isPicked ? null : n.id)}
                  aria-expanded={isPicked}
                  aria-label={`${NODE_LABEL[n.kind]}: ${info.title}${st === 'done' ? ' (hecho)' : st === 'locked' ? ' (bloqueado)' : ''}`}
                >
                  {st === 'current' && (
                    <svg className="pn-ring" viewBox="0 0 100 100" aria-hidden="true">
                      <circle cx="50" cy="50" r="46" />
                    </svg>
                  )}
                  {real && <img className="pn-token" src={img(`ficha-${st}`)} alt="" />}
                  <span className="pn-face">
                    <PathIcon name={st === 'locked' ? (TAGGED.has(n.kind) ? ICON[n.kind] : 'lock') : st === 'done' && !TAGGED.has(n.kind) ? 'check' : ICON[n.kind]} size={big ? 34 : 28} />
                  </span>
                </button>
                {TAGGED.has(n.kind) && <span className="pn-tag">{NODE_LABEL[n.kind]}</span>}
                {isPicked && (
                  <div className={`pn-pop s-${st}`} style={{ left: 50 - p.x + W / 2 - 150 }} role="dialog" aria-label={info.title}>
                    <span className="pn-pop-arrow" style={{ left: p.x - (W / 2 - 150) - 9 }} />
                    <p className="pn-pop-title">{info.title}</p>
                    <p className="pn-pop-text">{st === 'locked' ? 'Todavía no: completá los pasos anteriores para abrir este.' : info.text}</p>
                    {st !== 'locked' && (
                      <button className="pn-pop-go" onClick={() => start(n)}>
                        {st === 'done' ? 'Repasar' : n.kind === 'postcard' ? 'Abrir la postal' : n.kind === 'guide' ? 'Leer la guía' : 'Empezar'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {placed.map((p, j) => {
            const off = p.x - W / 2;
            if (real || !('node' in p.row) || Math.abs(off) < 80) return null;
            return (
              <span key={`p${j}`} className="pm-prop" style={{ top: p.y - 50, [off > 0 ? 'left' : 'right']: 8 }}>
                <Prop level={sec.level} i={prop++} />
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  const toHere = () => {
    setLevel(here.level);
    setOpenSec(here.id);
    setTimeout(() => currentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
  };
  const toggleSec = (id: string) => {
    setPicked(null);
    const next = openSec === id ? null : id;
    setOpenSec(next);
    if (next) setTimeout(() => document.getElementById(`sec-${id}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 40);
  };
  const toggleLevel = (lv: Level) => {
    setPicked(null);
    const next = level === lv ? null : lv;
    setLevel(next);
    setOpenSec(next === here.level ? here.id : null);
    if (next) setTimeout(() => document.getElementById(`lv-${lv}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 40);
  };

  return (
    <div className="screen path-map">
      <div className="pm-top">
        <h1>Tu camino</h1>
        <button className="link" onClick={() => go({ name: 'themes' })}>
          Ver por temas
        </button>
      </div>

      {LEVELS.map((lv) => {
        const secs = SECTIONS.filter((x) => x.level === lv);
        const first = starts.get(lv) ?? 0;
        const isOpen = level === lv;
        return (
          <section key={lv} id={`lv-${lv}`} className={`pm-stage lv-${lv} ${isOpen ? 'is-open' : ''}`}>
            <LevelHead
              level={lv}
              stats={levelStats(lv)}
              locked={!sectionOpen(s, first)}
              here={here.level === lv}
              open={isOpen}
              onToggle={() => toggleLevel(lv)}
              onSkip={() => go({ name: 'placement', retest: true })}
            />
            {isOpen && (
              <div className="pm-stops">
                {secs.map((sec, k) => {
                  const i = first + k;
                  const stats = secStats(sec);
                  const full = stats.done === stats.total;
                  const on = openSec === sec.id;
                  return (
                    <div key={sec.id} id={`sec-${sec.id}`} className={`pm-stop c${i % 6} ${on ? 'on' : ''} ${full ? 'full' : ''} ${sectionOpen(s, i) ? '' : 'shut'}`}>
                      <div className="pm-stop-head">
                        <button className="pm-stop-tap" aria-expanded={on} onClick={() => toggleSec(sec.id)}>
                          <span className="pm-stop-n">{full ? <Icon name="check" size={20} /> : sectionOpen(s, i) ? k + 1 : <Icon name="lock" size={18} />}</span>
                          <span className="pm-stop-text">
                            <b>{sec.title}</b>
                            {on ? (
                              <span className="pm-stop-bar" role="img" aria-label={`${stats.done} de ${stats.total} pasos`}>
                                <span style={{ width: `${(100 * stats.done) / stats.total}%` }} />
                              </span>
                            ) : (
                              <span className="small">{full ? 'Completa' : stats.done ? `${stats.done} de ${stats.total} pasos` : sec.units.map((u) => unitById(u).title).join(' · ')}</span>
                            )}
                          </span>
                          {here.id === sec.id && !on && <span className="pm-here">Acá estás</span>}
                          {!on && (
                            <span className="pm-stop-chev">
                              <Icon name="chevron" size={18} />
                            </span>
                          )}
                        </button>
                        {on && (
                          <button className="pm-stop-guide" onClick={() => setGuide(sec)} aria-label="Ver la guía de la sección">
                            <PathIcon name="guidebook" size={22} />
                            <span>Guía</span>
                          </button>
                        )}
                      </div>
                      {on && Track({ sec, i, k })}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      <p className="pm-end small">Al final del camino: hablás como en casa. ¡Vamos que se puede!</p>

      {awayFromCurrent && (
        <button className="pm-jump" onClick={toHere} aria-label="Ir al paso que toca">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}

      {card && <PostcardSheet sec={card} onClose={() => (markNode(`${card.id}:postcard`), setCard(null))} />}
      {guide && <GuideSheet sec={guide} onClose={() => setGuide(null)} go={go} />}
    </div>
  );
}

/** Vida sobre el paisaje: sombras de nubes de día y luciérnagas de noche. */
function Air() {
  return (
    <div className="pm-air" aria-hidden="true">
      <i className="cl a" />
      <i className="cl b" />
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} className="fly" style={{ left: `${(i * 37 + 9) % 94}%`, top: `${((i * 61) % 97) + 1}%`, animationDelay: `${-(i * 1.7) % 9}s`, animationDuration: `${6 + (i % 5)}s` }} />
      ))}
    </div>
  );
}

function LevelHead({ level, stats, locked, here, open, onToggle, onSkip }: { level: Level; stats: { done: number; total: number }; locked: boolean; here: boolean; open: boolean; onToggle: () => void; onSkip: () => void }) {
  const pct = Math.round((100 * stats.done) / Math.max(1, stats.total));
  return (
    <div className={`pm-level ${locked ? 'locked' : ''}`}>
      {REAL[level] ? <div className="pm-level-photo" data-level={level} /> : <Scene level={level} seed={2} className="pm-level-scene" />}
      <button className="pm-level-tap" aria-expanded={open} onClick={onToggle}>
        <span className="pm-level-top">
          <span className="pm-level-badge">{level}</span>
          {here && <span className="pm-here">Acá estás</span>}
          <span className="pm-level-chev">
            <Icon name="chevron" size={20} />
          </span>
        </span>
        <span className="pm-level-text">
          <span className="pm-level-eyebrow">{LEVEL_PLACE[level]}</span>
          <span className="pm-level-name">{LEVEL_NAME[level]}</span>
          <span className="pm-level-goal">{LEVEL_GOALS[level]}</span>
          <span className="pm-level-prog">
            <span className="pm-level-bar">
              <span style={{ width: `${pct}%` }} />
            </span>
            <span>{pct}%</span>
          </span>
        </span>
      </button>
      {locked && (
        <button className="pm-skip" onClick={onSkip}>
          Saltar a {level} con una prueba
        </button>
      )}
    </div>
  );
}

function GuideSheet({ sec, onClose, go }: { sec: PathSection; onClose: () => void; go: (r: Route) => void }) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet pm-guide" onClick={(e) => e.stopPropagation()}>
        <p className="eyebrow">
          {sec.level} · Guía de la sección
        </p>
        <h2>{sec.title}</h2>
        <p className="small">Lo que vas a aprender acá. Tocá una unidad para leer su guía cuando quieras.</p>
        <div className="pm-guide-list">
          {sec.units.map((id) => {
            const u = unitById(id);
            return (
              <button key={id} className="pm-guide-unit" onClick={() => go({ name: 'lesson', unitId: id, fromPath: true })}>
                <PathIcon name="guidebook" size={20} />
                <span>{u.title}</span>
              </button>
            );
          })}
        </div>
        <button className="primary" onClick={onClose}>
          Listo
        </button>
      </div>
    </div>
  );
}

function PostcardSheet({ sec, onClose }: { sec: PathSection; onClose: () => void }) {
  const p = sec.postcard;
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet postcard" onClick={(e) => e.stopPropagation()}>
        <div className="postcard-stamp" aria-hidden="true">
          <PathIcon name="postcard" size={26} />
        </div>
        <p className="eyebrow">Postal de Australia</p>
        <h2>{p.title}</h2>
        <p>{p.fact}</p>
        <div className="example-row">
          <p className="en">
            <b>{p.phrase}</b>
          </p>
          <button className="icon" onClick={() => say(p.phrase, { accent: 'en-AU' })} aria-label="Escuchar">
            ▶
          </button>
        </div>
        <p className="small">{p.es}</p>
        <button className="primary" onClick={onClose}>
          Guardar en el álbum
        </button>
      </div>
    </div>
  );
}
