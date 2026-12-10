import type { CardVisual } from "@/lib/edition";

/**
 * Visual kecil di tiap kartu, digambar dari kode, bukan gambar.
 *
 * Situs ini belum punya foto atau tangkapan layar proyek, jadi setiap
 * kartu diberi gambar yang "menceritakan" jenis datanya: graf untuk
 * riset berbasis relasi, matriks untuk kemiripan teks, 18 batang untuk
 * 18 faktor, dan seterusnya. Angka acaknya memakai benih tetap, jadi
 * hasil render server dan browser selalu sama (tidak ada hydration
 * mismatch) dan gambarnya tidak berubah tiap kali build.
 */

const W = 202;
const H = 120;

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const r1 = (n: number) => Math.round(n * 10) / 10;

function Face({ ink }: { ink: string }) {
  const dots = [];
  for (let x = 4; x < W; x += 7) {
    for (let y = 4; y < H; y += 7) {
      const head = ((x - 101) / 23) ** 2 + ((y - 44) / 29) ** 2 < 1;
      const body = ((x - 101) / 62) ** 2 + ((y - 126) / 42) ** 2 < 1;
      dots.push(
        <circle key={`${x}-${y}`} cx={x} cy={y} r={head || body ? 2.5 : 0.9} fill={ink} opacity={head || body ? 1 : 0.25} />
      );
    }
  }
  return <>{dots}</>;
}

function Graph({ ink }: { ink: string }) {
  const r = rng(11);
  const n = Array.from({ length: 15 }, () => [r1(16 + r() * 170), r1(12 + r() * 96)] as const);
  const lines = [];
  for (let i = 0; i < n.length; i++)
    for (let j = i + 1; j < n.length; j++)
      if (Math.hypot(n[i][0] - n[j][0], n[i][1] - n[j][1]) < 52)
        lines.push(<line key={`${i}-${j}`} x1={n[i][0]} y1={n[i][1]} x2={n[j][0]} y2={n[j][1]} stroke={ink} strokeOpacity={0.45} />);
  return (
    <>
      {lines}
      {n.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 4 ? 3.2 : 5.5} fill={i % 4 ? ink : "#fff"} stroke={ink} strokeWidth={1.5} />
      ))}
    </>
  );
}

function Matrix({ ink }: { ink: string }) {
  const r = rng(5);
  const cells = [];
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 7; j++) {
      const v = i === j ? 1 : r() * 0.6;
      cells.push(<rect key={`${i}-${j}`} x={47 + j * 16} y={6 + i * 16} width={14} height={14} rx={2} fill={ink} opacity={r1(0.1 + v * 0.9)} />);
    }
  return <>{cells}</>;
}

function Radial({ ink }: { ink: string }) {
  const r = rng(9);
  return (
    <>
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 - Math.PI / 2;
        const l = 18 + r() * 30;
        return (
          <line key={i} x1={r1(101 + Math.cos(a) * 16)} y1={r1(60 + Math.sin(a) * 16)} x2={r1(101 + Math.cos(a) * (16 + l))} y2={r1(60 + Math.sin(a) * (16 + l))} stroke={ink} strokeWidth={4} strokeLinecap="round" />
        );
      })}
      <circle cx={101} cy={60} r={9} fill={ink} />
    </>
  );
}

function Bars({ ink }: { ink: string }) {
  const r = rng(8);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={16} y={10 + i * 17} width={Math.round(40 + r() * 130)} height={10} rx={5} fill={ink} opacity={i === 1 ? 1 : 0.55} />
      ))}
    </>
  );
}

function Bids({ ink }: { ink: string }) {
  const r = rng(4);
  let y = 100;
  let d = `M14 ${y}`;
  for (let x = 14; x < 180; x += 14) {
    y = Math.max(18, y - r() * 16);
    d += `H${x}V${Math.round(y)}`;
  }
  return (
    <>
      <path d={`${d}H188`} fill="none" stroke={ink} strokeWidth={3} />
      <circle cx={166} cy={34} r={16} fill="none" stroke={ink} strokeWidth={3} strokeDasharray="70 31" />
    </>
  );
}

/**
 * Moneytoring: meteran Safe-to-Spend (busur yang terisi sebagian) dan
 * deretan hari menuju gajian di bawahnya.
 */
function Gauge({ ink }: { ink: string }) {
  const cx = 101;
  const cy = 88;
  const R = 62;
  const at = (f: number, r: number) => {
    const a = Math.PI * (1 + f);
    return [r1(cx + Math.cos(a) * r), r1(cy + Math.sin(a) * r)] as const;
  };
  const fill = 0.64;
  const [ex, ey] = at(fill, R);
  const [nx, ny] = at(fill, R - 22);
  const days = 14;
  const gone = 5;
  const step = 11;
  const x0 = cx - ((days - 1) * step) / 2;
  return (
    <>
      <path d={`M${cx - R} ${cy}A${R} ${R} 0 0 1 ${cx + R} ${cy}`} fill="none" stroke={ink} strokeOpacity={0.22} strokeWidth={11} strokeLinecap="round" />
      <path d={`M${cx - R} ${cy}A${R} ${R} 0 0 1 ${ex} ${ey}`} fill="none" stroke={ink} strokeWidth={11} strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, i) => {
        const [x1, y1] = at(i / 10, R - 13);
        const [x2, y2] = at(i / 10, R - (i % 5 ? 17 : 21));
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={ink} strokeWidth={1.5} strokeOpacity={0.6} />;
      })}
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={ink} strokeWidth={3} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={6} fill={ink} />
      {Array.from({ length: days }, (_, i) => (
        <rect key={`d${i}`} x={r1(x0 + i * step - 3.5)} y={106} width={7} height={7} rx={2} fill={ink} opacity={i < gone ? 1 : 0.28} />
      ))}
    </>
  );
}

function Star({ ink }: { ink: string }) {
  return (
    <>
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        const l = i % 2 ? 40 : 58;
        return <line key={i} x1={101} y1={60} x2={r1(101 + Math.cos(a) * l)} y2={r1(60 + Math.sin(a) * l)} stroke={ink} strokeWidth={2} />;
      })}
      <circle cx={101} cy={60} r={14} fill={ink} />
    </>
  );
}

const MAP = { face: Face, graph: Graph, matrix: Matrix, radial: Radial, bars: Bars, bids: Bids, gauge: Gauge, star: Star };

export function CardMedia({ visual, ink, fit = "meet" }: { visual: CardVisual; ink: string; fit?: "meet" | "slice" }) {
  const Shape = MAP[visual];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={`xMidYMid ${fit}`} aria-hidden="true" focusable="false">
      <Shape ink={ink} />
    </svg>
  );
}

/** Motif punggung kartu: satu lapisan "neuron" mengelilingi monogram. */
export function CardBackArt({ letter }: { letter: string }) {
  const outer = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    return <circle key={`o${i}`} cx={r1(100 + Math.cos(a) * 86)} cy={r1(100 + Math.sin(a) * 86)} r={2.2} fill="currentColor" opacity={0.55} />;
  });
  const inner = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    const x = r1(100 + Math.cos(a) * 62);
    const y = r1(100 + Math.sin(a) * 62);
    return (
      <g key={`i${i}`}>
        <line x1={x} y1={y} x2={100} y2={100} stroke="currentColor" strokeOpacity={0.14} />
        <circle cx={x} cy={y} r={3.2} fill="currentColor" opacity={0.8} />
      </g>
    );
  });
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      {outer}
      {inner}
      <circle cx={100} cy={100} r={40} fill="#0e0e0e" stroke="currentColor" strokeOpacity={0.5} />
      <text x={100} y={125} textAnchor="middle" fontFamily="var(--font-vina), Impact, sans-serif" fontSize={72} fill="currentColor">
        {letter}
      </text>
    </svg>
  );
}
