import type { ReactNode } from 'react';
import type { Level } from '../content/types';

/**
 * Paisajes del camino: el viaje de un criollo hasta Australia.
 * A1 el campo · A2 las sierras · B1 el mar · B2 el desierto rojo · C1 la ciudad.
 * Los colores salen de variables por etapa (App.css), con versión de día y de noche.
 */

const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-3 0c1-10 0-16-6-24M3 0c0-12 2-18 9-25M0 0v-26" fill="none" stroke="var(--trunk)" strokeWidth="4" strokeLinecap="round" />
    <path d="M-30-26c-4-12 6-20 15-19 4-10 22-11 27-1 11-2 20 7 16 19-8 7-50 8-58 1Z" fill="var(--leaf)" />
    <path d="M-22-33c4-7 12-8 17-4M4-39c6-4 13-2 15 4" fill="none" stroke="var(--leaf2)" strokeWidth="4" strokeLinecap="round" />
  </g>
);

const SCENES: Record<Level, ReactNode> = {
  A1: (
    <>
      <path d="M0 118c50-26 96-28 150-10s92 6 132-8 80-12 118 4v96H0Z" fill="var(--far)" />
      <path d="M0 142c64-22 120-14 176-2s140 14 224-12v72H0Z" fill="var(--mid)" />
      {/* molino de campo */}
      <g transform="translate(306 128)" stroke="var(--iron)" strokeWidth="2.4" fill="none">
        <path d="m-11 14 9-50h4l9 50M-8-2h16M-6-14H6" />
        <g transform="translate(0 -40)">
          {Array.from({ length: 8 }, (_, i) => (
            <path key={i} d="M0-3 3-15h-6Z" fill="var(--iron)" stroke="none" transform={`rotate(${i * 45})`} />
          ))}
          <path d="M4 0h15l5-5v10l-5-5" />
        </g>
      </g>
      <Tree x={84} y={140} s={1.15} />
      {/* alambrado */}
      <g stroke="var(--trunk)" strokeWidth="2.6" strokeLinecap="round">
        {[150, 176, 202, 228, 254].map((x) => (
          <path key={x} d={`M${x} ${153 - (x - 150) * 0.02}v15`} />
        ))}
        <path d="M146 157h112M146 163h112" strokeWidth="1.4" />
      </g>
      <path d="M0 172c90-14 160-6 220 0s120 6 180-6v40H0Z" fill="var(--near)" />
    </>
  ),
  A2: (
    <>
      <path d="m0 130 46-34 34 20 52-52 48 44 38-24 60 46 44-38 78 40v74H0Z" fill="var(--far)" />
      <path d="M0 148c40-24 82-26 128-8s86 2 122-10 96-10 150 12v62H0Z" fill="var(--mid)" />
      {/* palmeras butiá */}
      {[
        [70, 158, 1],
        [100, 164, 0.75],
        [330, 156, 0.95],
      ].map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-3 0-2-44h4L3 0Z" fill="var(--trunk)" />
          <path d="M0-44c-10-10-22-8-28 2M0-44c10-10 22-8 28 2M0-44c-14-3-22 6-22 16M0-44c14-3 22 6 22 16M0-44c-3-10-10-15-18-14M0-44c3-10 10-15 18-14" fill="none" stroke="var(--leaf)" strokeWidth="5" strokeLinecap="round" />
        </g>
      ))}
      <path d="M0 176c80-16 150-8 210-2s130 4 190-8v40H0Z" fill="var(--near)" />
    </>
  ),
  B1: (
    <>
      <path d="M0 118h400v90H0Z" fill="var(--far)" />
      <path d="M262 118c18-20 40-26 62-16s40 6 76 16Z" fill="var(--isle)" />
      <path d="M0 134q14-8 28 0t28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0 28 0v74H0Z" fill="var(--mid)" />
      {/* velero */}
      <g transform="translate(120 140)">
        <path d="M-2-64v58" stroke="var(--trunk)" strokeWidth="3" />
        <path d="M2-62c22 14 30 32 32 50H2Z" fill="var(--sail)" />
        <path d="M-6-54c-14 14-20 28-22 42h22Z" fill="var(--sail2)" />
        <path d="M-36-6h76c-4 14-12 18-20 18h-38c-9 0-15-6-18-18Z" fill="var(--hull)" />
      </g>
      {/* cola de ballena */}
      <path d="M300 156c0-12-3-20-20-26 14-3 22 2 26 9 4-7 12-12 26-9-17 6-20 14-20 26Z" fill="var(--isle)" />
      <path d="M0 158q16-9 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0v50H0Z" fill="var(--near)" />
    </>
  ),
  B2: (
    <>
      <path d="M0 140h400v66H0Z" fill="var(--mid)" />
      <path d="M96 142c6-28 16-42 40-46 34-8 82-9 118-2 26 5 38 20 46 48Z" fill="var(--far)" />
      <path d="M140 108c2 12 0 20-4 32M176 100c3 14 2 26-1 40M216 99c3 14 3 26 0 41M252 104c3 12 4 22 3 36" fill="none" stroke="var(--rock)" strokeWidth="4" strokeLinecap="round" opacity=".7" />
      {/* eucalipto */}
      <g transform="translate(58 164)">
        <path d="M0 0c-2-20 4-30 0-52M0-26c6-10 12-14 20-18M0-34c-6-8-10-10-16-13" fill="none" stroke="var(--bark)" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="0" cy="-60" rx="22" ry="10" fill="var(--leaf)" />
        <ellipse cx="24" cy="-48" rx="15" ry="7" fill="var(--leaf2)" />
        <ellipse cx="-19" cy="-49" rx="14" ry="7" fill="var(--leaf2)" />
      </g>
      {/* cartel de canguros */}
      <g transform="translate(334 172)">
        <path d="M0 0v-26" stroke="var(--iron)" strokeWidth="3" />
        <path d="m0-58 17 17L0-24l-17-17Z" fill="#f2bd2c" stroke="#2b2620" strokeWidth="2" />
        <path d="M4-51c2 0 3 2 2 4-1 3-3 3-3 6 0 4-2 5-4 6l1 3h-3l-1-3c-3 0-5 2-8 2 4-2 5-4 6-7 1-4 5-4 7-7 1-2 1-4 3-4Z" fill="#2b2620" />
      </g>
      <path d="M0 176c70-12 150-10 214-3s130 3 186-5v40H0Z" fill="var(--near)" />
    </>
  ),
  C1: (
    <>
      <g fill="var(--far)">
        <path d="M0 150V96h22V72h26v30h14V56h24v40h12V80h26v70Z" />
        <path d="M400 150v-60h-20V66h-24v34h-14V50l-11-12-11 12v46h-16V84h-24v66Z" />
      </g>
      <g fill="var(--lit)">
        {[8, 30, 38, 68, 76, 104, 286, 312, 326, 334, 364, 386].map((x, i) => (
          <path key={x} d={`M${x} ${100 + (i % 3) * 9}h4v5h-4zM${x} ${122 - (i % 2) * 6}h4v5h-4z`} />
        ))}
      </g>
      {/* puente de arco */}
      <g fill="none" stroke="var(--iron)" strokeWidth="4" strokeLinecap="round">
        <path d="M112 146c30-54 146-54 176 0" />
        <path d="M100 136h200" />
        <path d="M134 119v17M156 108v28M178 103v33M200 101v35M222 103v33M244 108v28M266 119v17" strokeWidth="2" />
      </g>
      <path d="M0 146h400v62H0Z" fill="var(--mid)" />
      <path d="M150 158h34M210 164h44M96 166h24M280 156h26" stroke="var(--lit)" strokeWidth="2" strokeLinecap="round" opacity=".55" />
      <path d="M0 178c80-10 150-8 214-3s126 3 186-4v36H0Z" fill="var(--near)" />
    </>
  ),
};

/** Franja de paisaje. `seed` cambia de lugar el sol y espeja la escena para que las secciones no se vean iguales. */
export function Scene({ level, seed = 0, className }: { level: Level; seed?: number; className?: string }) {
  const sun = [310, 92, 210, 150, 262][seed % 5];
  return (
    <svg className={className} viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle cx={sun} cy={level === 'B2' ? 66 : 54} r="21" fill="var(--sun-c)" />
      <circle cx={sun} cy={level === 'B2' ? 66 : 54} r="33" fill="var(--sun-c)" opacity=".18" />
      <g className="sc-stars" fill="#f6ecd2">
        {[[30, 24, 1.6], [74, 52, 1.1], [128, 20, 1.3], [186, 40, 1], [238, 18, 1.7], [286, 46, 1.1], [338, 26, 1.4], [378, 60, 1.2], [160, 66, 1], [52, 78, 1.1]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
      <g className="sc-clouds" fill="#fff" opacity=".75">
        <path d={`M${(sun + 120) % 330} 48h52a9 9 0 0 0-8-13 14 14 0 0 0-26-3 10 10 0 0 0-14 6 7 7 0 0 0-4 10Z`} />
        <path d={`M${(sun + 250) % 340} 78h36a7 7 0 0 0-6-9 10 10 0 0 0-19-1 7 7 0 0 0-11 10Z`} />
      </g>
      <g transform={seed % 2 ? 'matrix(-1 0 0 1 400 0)' : undefined}>{SCENES[level]}</g>
    </svg>
  );
}

/** Cosas que se ven a los costados del camino, por etapa. */
const PROPS: Record<Level, ReactNode[]> = {
  A1: [
    <Tree key="ombu" x={48} y={86} s={1.35} />,
    // rancho
    <g key="rancho">
      <path d="M18 50h60v32H18Z" fill="#f3e3c3" />
      <path d="M8 52 26 28h44l18 24Z" fill="#b9853f" />
      <path d="M14 46h68M20 39h56M25 33h46" stroke="#97692c" strokeWidth="2" />
      <path d="M41 60h14v22H41Z" fill="#7a4a24" />
      <path d="M24 60h11v10H24zM61 60h11v10H61z" fill="#4f8f96" />
      <path d="M4 84h88" stroke="var(--tuft)" strokeWidth="5" strokeLinecap="round" />
    </g>,
    // mate y termo
    <g key="mate">
      <path d="M58 24h18a4 4 0 0 1 4 4v50a6 6 0 0 1-6 6H60a6 6 0 0 1-6-6V28a4 4 0 0 1 4-4Z" fill="#4f8f96" />
      <path d="M59 14h16v10H59zM54 42h26v7H54z" fill="#2f5b60" />
      <path d="M40 54 48 28l7-2" fill="none" stroke="#b9bdb8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 52h36c2 18-6 32-18 32S10 70 12 52Z" fill="#8a4b22" />
      <path d="M11 47h38a3 3 0 0 1 0 8H11a3 3 0 0 1 0-8Z" fill="#d2d6cf" />
      <path d="M17 62c1 7 4 12 8 15" fill="none" stroke="#b46c39" strokeWidth="3" strokeLinecap="round" />
    </g>,
    // vaca
    <g key="vaca">
      <path d="M22 40h42c8 0 10 6 10 14v8H22c-6 0-8-4-8-10s2-12 8-12Z" fill="#f7f1e4" />
      <path d="M30 40h14c2 8-2 13-8 13s-9-6-6-13ZM54 62c-1-8 4-12 10-11 5 1 7 6 6 11Z" fill="#4a3427" />
      <path d="M20 60v22h7V60M34 62v20h6V62M54 62v20h6V62M66 60v22h7V60" fill="#f7f1e4" />
      <path d="M68 32h16c5 0 7 4 6 9l-3 12c-1 4-9 4-11 0l-8-14Z" fill="#f7f1e4" />
      <path d="M68 33l-7-4M88 32l5-5" stroke="#4a3427" strokeWidth="4" strokeLinecap="round" />
      <path d="M76 46h11l-1 8c-2 3-7 3-9 0Z" fill="#e8a79a" />
      <circle cx="80" cy="40" r="2" fill="#2b2620" />
      <path d="M15 46c-6 4-6 12-5 20" fill="none" stroke="#4a3427" strokeWidth="3" strokeLinecap="round" />
    </g>,
  ],
  A2: [
    // piedras de sierra
    <g key="piedras">
      <path d="M8 84c-2-18 8-30 24-30s24 12 24 30Z" fill="#9aa09a" />
      <path d="M40 84c0-26 10-44 26-44s26 18 24 44Z" fill="#7f8782" />
      <path d="M18 66c4-6 8-8 14-7M56 56c3-5 7-8 12-8" fill="none" stroke="#c3c8c0" strokeWidth="4" strokeLinecap="round" />
      <path d="M2 85h92" stroke="var(--tuft)" strokeWidth="5" strokeLinecap="round" />
    </g>,
    // carpa
    <g key="carpa">
      <path d="M48 22 90 84H6Z" fill="#c26a45" />
      <path d="M48 22 62 84H34Z" fill="#7d3a1f" />
      <path d="M48 22 6 84h14Z" fill="#de8a62" />
      <path d="M48 26v-9" stroke="#5a3a22" strokeWidth="4" strokeLinecap="round" />
    </g>,
    // palmera
    <g key="palmera">
      <path d="M44 86c0-20 0-34 3-48h5c-1 16 0 30 2 48Z" fill="#97703f" />
      <path d="M49 38C36 22 20 24 10 38M49 38c13-16 29-14 39 0M49 38C30 34 20 46 20 62M49 38c19-4 29 8 29 24M49 38C46 24 36 16 24 16M49 38c3-14 13-22 25-22" fill="none" stroke="#5d8a4e" strokeWidth="8" strokeLinecap="round" />
      <circle cx="44" cy="44" r="4" fill="#e3a12f" />
      <circle cx="53" cy="45" r="4" fill="#e3a12f" />
    </g>,
    // faro
    <g key="faro">
      <path d="M36 84 41 34h16l5 50Z" fill="#fbf3e2" />
      <path d="M39.500 50h19l1.200 12H38.300ZM37.200 74h23.600l1 10H36.200Z" fill="#b2412f" />
      <path d="M39 22h20v12H39Z" fill="#f2c14e" />
      <path d="M37 22 49 11l12 11ZM36 33h26v4H36z" fill="#7d2f22" />
      <path d="M35 27 12 19v16ZM63 27l23-8v16Z" fill="#f2c14e" opacity=".45" />
      <path d="M16 86c16-6 50-6 66 0" stroke="#8b918b" strokeWidth="6" fill="none" strokeLinecap="round" />
    </g>,
  ],
  B1: [
    // velerito
    <g key="velero">
      <path d="M48 10v56" stroke="#7a5630" strokeWidth="4" />
      <path d="M52 12c22 14 30 32 32 48H52Z" fill="#fbf3e2" />
      <path d="M44 20C28 34 20 46 18 60h26Z" fill="#e3b25e" />
      <path d="M8 66h80c-4 12-12 17-22 17H30C19 83 12 78 8 66Z" fill="#b2412f" />
      <path d="M2 86q8-6 16 0t16 0 16 0 16 0 16 0 12 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </g>,
    // cola de ballena
    <g key="ballena">
      <path d="M38 82c4-20 2-34-28-46 22-6 34 2 38 14 4-12 16-20 38-14C56 48 54 62 58 82Z" fill="#2f5d73" />
      <path d="M22 40c10 2 18 8 22 16" fill="none" stroke="#6a9bb0" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 84q10-8 20 0t20 0 20 0 18 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" />
    </g>,
    // boya
    <g key="boya">
      <path d="M32 74 40 34h16l8 40Z" fill="#d6502f" />
      <path d="M37.500 48h21l2.500 12H35Z" fill="#fbf3e2" />
      <path d="M43 34V22h10v12" fill="none" stroke="#5c6a6e" strokeWidth="4" />
      <circle cx="48" cy="17" r="6" fill="#f2c14e" />
      <path d="M14 78q9-8 17 0t17 0 17 0 17 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" />
    </g>,
    // isla
    <g key="isla">
      <path d="M8 78c10-18 24-24 42-24s32 8 40 24Z" fill="#ecd9a6" />
      <path d="M50 58c2-14 0-22-6-32" fill="none" stroke="#97703f" strokeWidth="6" strokeLinecap="round" />
      <path d="M44 26c-10-8-20-5-26 3M44 26c4-11 14-14 24-9M44 26c10-3 20 3 23 13M44 26c-8 3-13 10-12 19" fill="none" stroke="#4f8f5a" strokeWidth="7" strokeLinecap="round" />
      <path d="M2 82q11-8 22 0t22 0 22 0 24 0" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".75" />
    </g>,
  ],
  B2: [
    // eucalipto
    <g key="gum">
      <path d="M46 88c-2-20 5-34 0-54M46 56c8-8 16-12 26-15M46 48c-7-7-13-10-20-12" fill="none" stroke="#e8dcc6" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="46" cy="24" rx="27" ry="13" fill="#6f8f62" />
      <ellipse cx="74" cy="37" rx="17" ry="9" fill="#87a676" />
      <ellipse cx="22" cy="34" rx="17" ry="9" fill="#87a676" />
    </g>,
    // cartel de canguros
    <g key="roo">
      <path d="M48 88V60" stroke="#8b8478" strokeWidth="6" />
      <path d="m48 6 31 31-31 31-31-31Z" fill="#f2bd2c" stroke="#2b2620" strokeWidth="4" strokeLinejoin="round" />
      <path d="M55 19c4 0 5 4 3 7-2 5-5 5-5 11 0 7-4 9-7 11l2 6h-6l-2-6c-6 0-9 4-15 4 8-4 9-7 11-13 2-7 9-7 13-13 2-3 2-7 6-7Z" fill="#2b2620" />
    </g>,
    // tanque de agua
    <g key="tanque">
      <path d="M26 46v40M70 46v40M26 84 70 52M70 84 26 52" stroke="#6b4a35" strokeWidth="4" strokeLinecap="round" />
      <path d="M18 20h60v28H18Z" fill="#b9c0bd" />
      <path d="M14 20 48 6l34 14Z" fill="#8d9693" />
      <path d="M28 20v28M38 20v28M48 20v28M58 20v28M68 20v28" stroke="#98a19e" strokeWidth="2.500" />
    </g>,
    // piedra roja
    <g key="roca">
      <path d="M4 84c4-24 14-36 34-40 22-4 40 2 48 18 3 8 5 14 5 22Z" fill="#a84a2a" />
      <path d="M30 52c2 12 0 22-4 32M50 48c3 14 2 24 0 36M70 54c3 10 4 18 3 30" fill="none" stroke="#823419" strokeWidth="4" strokeLinecap="round" />
      <path d="M2 86h92" stroke="var(--tuft)" strokeWidth="5" strokeLinecap="round" />
    </g>,
  ],
  C1: [
    // edificios
    <g key="torres">
      <path d="M10 86V40h24v46Z" fill="#6f7fa0" />
      <path d="M36 86V14l12-8 12 8v72Z" fill="#4d5c80" />
      <path d="M62 86V32h24v54Z" fill="#8794b2" />
      <path d="M42 22h4v6h-4zM51 22h4v6h-4zM42 36h4v6h-4zM51 36h4v6h-4zM42 50h4v6h-4zM51 64h4v6h-4zM16 48h5v6h-5zM16 62h5v6h-5zM25 48h5v6h-5zM68 40h5v6h-5zM77 54h5v6h-5zM68 68h5v6h-5z" fill="#f5d27a" />
    </g>,
    // ferry
    <g key="ferry">
      <path d="M20 40h50v14H20zM30 26h30v14H30z" fill="#fbf3e2" />
      <path d="M36 30h6v6h-6zM48 30h6v6h-6zM26 44h6v6h-6zM38 44h6v6h-6zM50 44h6v6h-6zM62 44h5v6h-5z" fill="#4f8f96" />
      <path d="M4 54h88l-10 22H14Z" fill="#3f7a4e" />
      <path d="M8 62h80" stroke="#f2c14e" strokeWidth="4" />
      <path d="M2 82q8-7 16 0t16 0 16 0 16 0 16 0 12 0" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".7" />
    </g>,
    // café para llevar
    <g key="cafe">
      <path d="M26 30h44l-6 56H32Z" fill="#fbf3e2" />
      <path d="M28.500 46h39l-2 22H31Z" fill="#a8683a" />
      <path d="M22 20h52v11H22zM28 13h40v8H28z" fill="#4a3427" />
      <path d="M48 50c6 3 6 11 0 15-6-4-6-12 0-15Z" fill="#fbf3e2" />
    </g>,
    // farola
    <g key="farola">
      <path d="M48 88V30M38 88h20" stroke="#4d5c80" strokeWidth="6" strokeLinecap="round" />
      <circle cx="48" cy="26" r="26" fill="#f5d27a" opacity=".25" />
      <path d="M38 14h20l-4 22H42Z" fill="#f5d27a" />
      <path d="M34 14 48 4l14 10Z" fill="#4d5c80" />
    </g>,
  ],
};

export function Prop({ level, i }: { level: Level; i: number }) {
  const list = PROPS[level];
  return (
    <svg width="88" height="88" viewBox="0 0 96 96" aria-hidden="true">
      {list[i % list.length]}
    </svg>
  );
}
