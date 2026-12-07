import type { NodeKind } from '../lib/path';

/** Íconos del camino (trazo propio, 24×24). Heredan el color del texto. */
const P: Record<NodeKind | 'check' | 'lock' | 'guidebook', string> = {
  guide: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15Zm0 15A1.5 1.5 0 0 0 6.5 21H19M9 7.5h6M9 11h4',
  guidebook: 'M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5V5.5ZM12 6v13.5',
  lesson: 'm12 3.6 2.5 5.1 5.6.8-4 3.9.9 5.6-5-2.6-5 2.6.9-5.6-4-3.9 5.6-.8L12 3.6Z',
  listen: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14a2 2 0 0 1 2-2h1v7H6a2 2 0 0 1-2-2v-3Zm16 0a2 2 0 0 0-2-2h-1v7h1a2 2 0 0 0 2-2v-3Z',
  practice: 'M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7',
  roleplay: 'M4 5h11a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-4 3v-3H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm16 4h0a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-1v3l-4-3h-3',
  story: 'M3 5.5c3-1.5 6-1.5 9 1 3-2.5 6-2.5 9-1V19c-3-1.5-6-1.5-9 1-3-2.5-6-2.5-9-1V5.5ZM12 6.5V20M6 9h3M6 12.5h3M15 9h3M15 12.5h3',
  postcard: 'M3.5 6h17v12h-17V6Zm0 0 8.5 7 8.5-7M15 15h3',
  review: 'M7 4h10v4a5 5 0 0 1-10 0V4Zm0 1.5H4.5a3 3 0 0 0 3.2 4M17 5.5h2.5a3 3 0 0 1-3.2 4M12 13v3.5M8.5 20h7M9.5 20l.8-3.5h3.4l.8 3.5',
  exam: 'm3.5 8 4.2 3.2L12 5l4.3 6.2L20.5 8 19 17.5H5L3.5 8ZM5 20.5h14',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13v-9Zm6.5 3.5v2',
};

export function PathIcon({ name, size = 28 }: { name: keyof typeof P; size?: number }) {
  const filled = name === 'lesson';
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="pi">
      <path
        d={P[name]}
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth={name === 'check' ? 3.2 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Adornos a los costados del camino: hojas de eucalipto, el sol, la Cruz del Sur, olas, un mate y un boomerang. */
const DECO = [
  // hoja de eucalipto
  <g key="leaf"><path d="M8 40C14 22 30 10 46 6 42 22 30 36 8 40Z" /><path d="M8 40 40 12" className="deco-line" /></g>,
  // sol
  <g key="sun"><circle cx="26" cy="26" r="9" />{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <path key={i} className="deco-line" d={`M${26 + Math.cos(a) * 14} ${26 + Math.sin(a) * 14}L${26 + Math.cos(a) * 20} ${26 + Math.sin(a) * 20}`} />; })}</g>,
  // Cruz del Sur
  <g key="cross">{[[26, 6, 3], [24, 42, 3.4], [10, 22, 2.6], [40, 20, 2.4], [32, 30, 1.6]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</g>,
  // olas
  <g key="wave"><path className="deco-line" d="M4 22c6-6 10-6 16 0s10 6 16 0 10-6 12-2M4 34c6-6 10-6 16 0s10 6 16 0 10-6 12-2" /></g>,
  // mate
  <g key="mate"><path d="M14 22h22c0 12-4 20-11 20S14 34 14 22Z" /><path className="deco-line" d="M30 22 38 6" /><path d="M13 20h24v3H13z" /></g>,
  // boomerang
  <g key="boom"><path d="M8 38C12 20 22 10 40 8c-6 4-14 14-16 28-4-2-10-1-16 2Z" /></g>,
];

export function Deco({ i }: { i: number }) {
  return (
    <svg width="52" height="48" viewBox="0 0 52 48" aria-hidden="true">
      {DECO[i % DECO.length]}
    </svg>
  );
}
