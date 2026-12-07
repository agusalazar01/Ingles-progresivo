import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import type { Route } from '../App';
import { LEVEL_GOALS, SECTIONS, type PathSection } from '../content/path';
import { unitById } from '../content/curriculum';
import { ROLEPLAYS } from '../content/roleplays/catalog';
import { FREE_STORIES } from '../content/stories/free';
import type { Level } from '../content/types';
import { Deco, PathIcon } from '../components/PathIcons';
import { NODE_LABEL, levelStarts, markNode, nodeStates, sectionOpen, sectionRows, type NodeState, type PathNode, type PathRow } from '../lib/path';
import { say } from '../lib/speech';
import { useAppState } from '../lib/store';

/** Geometría del camino. */
const W = 340;
const NODE_H = 94;
const DIV_H = 70;
const OFF = [0, 46, 74, 46, 0, -46, -74, -46];

const LEVEL_NAME: Record<Level, string> = {
  A1: 'Primeros pasos',
  A2: 'Me defiendo',
  B1: 'Me arreglo solo',
  B2: 'Hablo con soltura',
  C1: 'Como en casa',
};

/** Nodos especiales: llevan una etiqueta debajo para que se reconozcan de un vistazo. */
const TAGGED = new Set(['roleplay', 'story', 'postcard', 'review', 'exam']);

interface Placed {
  row: PathRow;
  x: number;
  y: number;
  h: number;
}

function layout(rows: PathRow[]): { placed: Placed[]; height: number } {
  let y = 0;
  let k = 0;
  const placed = rows.map((row) => {
    const h = 'node' in row ? NODE_H : DIV_H;
    const x = W / 2 + ('node' in row ? OFF[k++ % OFF.length] : 0);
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

/** Qué es cada nodo, en una línea, para la tarjeta que se abre al tocarlo. */
function describe(n: PathNode, sec: PathSection): { title: string; text: string } {
  const unit = n.unitId ? unitById(n.unitId) : undefined;
  switch (n.kind) {
    case 'guide':
      return { title: unit!.title, text: 'La guía: qué es, cómo se arma y ejemplos con audio. Leela antes de practicar.' };
    case 'lesson':
      return { title: `${n.label} · ${unit!.title}`, text: 'Una lección corta. Con 4 seguidas bien, terminás antes.' };
    case 'listen':
      return { title: `Escucha · ${unit!.title}`, text: 'Dictados y oraciones para afinar el oído con lo de esta unidad.' };
    case 'practice':
      return { title: `Práctica · ${unit!.title}`, text: 'Lo que más te costó, con ejercicios de otro tipo para afianzarlo.' };
    case 'roleplay': {
      const rp = ROLEPLAYS.find((r) => r.id === n.roleplay);
      return { title: `Roleplay · ${rp?.titleEs ?? 'Situación real'}`, text: 'Una charla de verdad: vos hablás, la otra persona te contesta.' };
    }
    case 'story': {
      const st = FREE_STORIES.find((x) => x.id === n.story);
      return { title: `Cuento · ${st?.title ?? ''}`, text: `${st?.author ?? ''}. Lo leés y escuchás, con traducción, desglose y preguntas.` };
    }
    case 'postcard':
      return { title: `Postal · ${sec.postcard.title}`, text: 'Un dato de Australia y una frase para usar allá.' };
    case 'review':
      return { title: 'Repaso final de la sección', text: 'Todo lo de la sección mezclado. Con 75 % lo aprobás.' };
    case 'exam':
      return { title: `Repaso de etapa ${sec.level}`, text: `Todo el nivel ${sec.level}. Aprobalo (75 %) para cerrar la etapa.` };
  }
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
  const [active, setActive] = useState(0);
  const [awayFromCurrent, setAway] = useState(false);
  const [guide, setGuide] = useState<PathSection | null>(null);

  // Al entrar, el camino se ubica en el paso que toca.
  useEffect(() => {
    const t = setTimeout(() => currentRef.current?.scrollIntoView({ block: 'center' }), 60);
    return () => clearTimeout(t);
  }, []);

  // Qué sección se está mirando (para el cartel de arriba) y si el paso actual quedó fuera de la vista.
  useEffect(() => {
    const heads = [...document.querySelectorAll<HTMLElement>('[data-sec]')];
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        let a = 0;
        for (const h of heads) if (h.getBoundingClientRect().top < 170) a = Number(h.getAttribute('data-sec'));
        setActive(a);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    const cur = currentRef.current;
    const io2 = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { rootMargin: '-80px 0px -90px 0px' });
    if (cur) io2.observe(cur);
    return () => (window.removeEventListener('scroll', onScroll), cancelAnimationFrame(raf), io2.disconnect());
  }, []);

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
    switch (n.kind) {
      case 'guide':
        return go({ name: 'lesson', unitId: n.unitId!, fromPath: true });
      case 'lesson':
        return go({ name: 'lesson', unitId: n.unitId!, step: n.step, fromPath: true });
      case 'roleplay':
        return go({ name: 'roleplays', startId: n.roleplay });
      case 'story':
        return go({ name: 'story', storyId: n.story!, nodeId: n.id });
      case 'postcard':
        return setCard(SECTIONS.find((x) => x.id === n.sectionId)!);
      default:
        return go({ name: 'node', nodeId: n.id });
    }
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

  const act = SECTIONS[active];
  const actStats = secStats(act);
  const actIndex = active - (starts.get(act.level) ?? 0) + 1;

  return (
    <div className="screen path-map">
      <div className="pm-top">
        <h1>Tu camino</h1>
        <button className="link" onClick={() => go({ name: 'themes' })}>
          Ver por temas
        </button>
      </div>

      <div className={`pm-banner c${active % 6}`} role="status">
        <div className="pm-banner-text">
          <p className="pm-banner-eyebrow">
            {act.level} · Sección {actIndex}
          </p>
          <p className="pm-banner-title">{act.title}</p>
          <div className="pm-banner-bar" aria-label={`${actStats.done} de ${actStats.total} pasos`}>
            <span style={{ width: `${(100 * actStats.done) / Math.max(1, actStats.total)}%` }} />
          </div>
        </div>
        <button className="pm-banner-guide" onClick={() => setGuide(act)} aria-label="Ver la guía de la sección">
          <PathIcon name="guidebook" size={22} />
          <span>Guía</span>
        </button>
      </div>

      {SECTIONS.map((sec, i) => {
        const rows = sectionRows(sec);
        const { placed, height } = layout(rows);
        const nodePts = placed.filter((p) => 'node' in p.row);
        const nodeStatesHere = nodePts.map((p) => states.get((p.row as { node: PathNode }).node.id) ?? 'locked');
        const reach = Math.max(nodeStatesHere.lastIndexOf('done'), nodeStatesHere.indexOf('current'));
        const full = smooth(nodePts);
        const walked = reach > 0 ? smooth(nodePts.slice(0, reach + 1)) : '';
        const secOpen = sectionOpen(s, i);
        const firstOfLevel = starts.get(sec.level) === i;
        const stats = secStats(sec);
        let deco = 0;
        return (
          <section key={sec.id} className={`pm-section c${i % 6} ${secOpen ? 'is-open' : 'is-locked'}`}>
            {firstOfLevel && (
              <LevelHead
                level={sec.level}
                stats={levelStats(sec.level)}
                locked={!secOpen}
                onSkip={() => go({ name: 'placement', retest: true })}
              />
            )}
            <div className="pm-sec-head" data-sec={i}>
              <span className="pm-sec-line" />
              <div className="pm-sec-chip">
                <span className="pm-sec-n">Sección {i + 1 - (starts.get(sec.level) ?? 0)}</span>
                <span className="pm-sec-name">{sec.title}</span>
                <span className="pm-sec-count">
                  {stats.done}/{stats.total}
                </span>
              </div>
              <span className="pm-sec-line" />
            </div>
            <div className="pm-track" style={{ height, width: W }}>
              <svg className="pm-line" width={W} height={height} aria-hidden="true">
                <path className="pm-line-base" d={full} />
                {walked && <path className="pm-line-walked" d={walked} />}
              </svg>
              {placed.map((p, j) => {
                if ('divider' in p.row) {
                  const side = deco++ % 2 === 0 ? 'left' : 'right';
                  return (
                    <Fragment key={`d${j}`}>
                      <p className="pm-unit" style={{ top: p.y - 15 }}>
                        <span>{p.row.divider}</span>
                      </p>
                      {j > 0 && (
                        <span className={`pm-deco ${side}`} style={{ top: p.y - 24 }}>
                          <Deco i={i * 3 + deco} />
                        </span>
                      )}
                    </Fragment>
                  );
                }
                const n = p.row.node;
                const st: NodeState = states.get(n.id) ?? 'locked';
                const big = n.kind === 'exam' || n.kind === 'review';
                const isPicked = picked === n.id;
                const info = describe(n, sec);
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
            </div>
          </section>
        );
      })}

      <p className="pm-end small">Al final del camino: hablás como en casa. ¡Vamos que se puede!</p>

      {awayFromCurrent && currentRef.current && (
        <button className="pm-jump" onClick={() => currentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })} aria-label="Ir al paso que toca">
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

function LevelHead({ level, stats, locked, onSkip }: { level: Level; stats: { done: number; total: number }; locked: boolean; onSkip: () => void }) {
  const pct = Math.round((100 * stats.done) / Math.max(1, stats.total));
  return (
    <div className={`pm-level lv-${level} ${locked ? 'locked' : ''}`}>
      <div className="pm-level-badge" aria-hidden="true">
        {level}
      </div>
      <div className="pm-level-text">
        <p className="pm-level-eyebrow">Etapa {level}</p>
        <p className="pm-level-name">{LEVEL_NAME[level]}</p>
        <p className="pm-level-goal">{LEVEL_GOALS[level]}</p>
        <div className="pm-level-bar">
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="pm-level-pct">{pct} % de la etapa</p>
        {locked && (
          <button className="pm-skip" onClick={onSkip}>
            Saltar a {level} con una prueba
          </button>
        )}
      </div>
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
