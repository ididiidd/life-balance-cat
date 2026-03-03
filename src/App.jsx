import React, { useState, useEffect, useRef } from 'react';

/**
 * 幾何與極限範圍定義
 */
const CENTER = { x: 400, y: 400 };
const SQUARE_SIZE = 364;
const HALF_SQ = SQUARE_SIZE / 2;

const MIN_X = CENTER.x - HALF_SQ;
const MAX_X = CENTER.x + HALF_SQ;
const MIN_Y = CENTER.y - HALF_SQ;
const MAX_Y = CENTER.y + HALF_SQ;

const INITIAL_PAWS = {
  tl: { x: 280, y: 300 },
  tr: { x: 520, y: 300 },
  bl: { x: 280, y: 500 },
  br: { x: 520, y: 500 }
};

// 使用你調整後的精確座標
const LABELS = [
  {
    "id": "happiness",
    "text": "Happiness",
    "x": 241.9276,
    "y": 156.8746,
    "anchor": "end",
    "rotate": -45
  },
  {
    "id": "health",
    "text": "Health",
    "x": 570.5119,
    "y": 160.4786,
    "anchor": "start",
    "rotate": 45
  },
  {
    "id": "wealth",
    "text": "Wealth",
    "x": 228.2325,
    "y": 648.9708,
    "anchor": "end",
    "rotate": 45
  },
  {
    "id": "relationships",
    "text": "Relationships",
    "x": 540.8477,
    "y": 662.9728,
    "anchor": "start",
    "rotate": -45
  }
];

export default function App() {
  const [paws, setPaws] = useState(INITIAL_PAWS);
  const [draggingPaw, setDraggingPaw] = useState(null);
  const [isResetting, setIsResetting] = useState(false);
  const svgRef = useRef(null);
  const animationRef = useRef(null);

  useEffect(() => {
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  useEffect(() => {
    if (!draggingPaw) return;

    const handlePointerMove = (e) => {
      if (!svgRef.current) return;
      const pt = svgRef.current.createSVGPoint();
      pt.x = e.clientX;
      pt.y = e.clientY;
      const svgP = pt.matrixTransform(svgRef.current.getScreenCTM().inverse());

      const nx = Math.max(MIN_X - 80, Math.min(MAX_X + 80, svgP.x));
      const ny = Math.max(MIN_Y - 80, Math.min(MAX_Y + 80, svgP.y));

      setPaws((prev) => ({ ...prev, [draggingPaw]: { x: nx, y: ny } }));
    };

    const handlePointerUp = () => setDraggingPaw(null);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [draggingPaw]);

  const handleReset = () => {
    if (animationRef.current) cancelAnimationFrame(animationRef.current);
    setIsResetting(true);

    const startPaws = { ...paws };
    const startTime = performance.now();
    const duration = 1500;

    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = easeOutCubic(progress);

      const interpolatedPaws = {};
      for (const key in INITIAL_PAWS) {
        interpolatedPaws[key] = {
          x: startPaws[key].x + (INITIAL_PAWS[key].x - startPaws[key].x) * easeProgress,
          y: startPaws[key].y + (INITIAL_PAWS[key].y - startPaws[key].y) * easeProgress,
        };
      }

      setPaws(interpolatedPaws);

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate);
      } else {
        animationRef.current = null;
        setIsResetting(false);
      }
    };

    animationRef.current = requestAnimationFrame(animate);
  };

  const calculatePhysics = () => {
    const avgX = (paws.tl.x + paws.tr.x + paws.bl.x + paws.br.x) / 4;
    const avgY = (paws.tl.y + paws.tr.y + paws.bl.y + paws.br.y) / 4;
    const bodyOffsetX = (avgX - CENTER.x) * 0.4;
    const bodyOffsetY = (avgY - CENTER.y) * 0.4;

    const bodyCenter = { x: CENTER.x + bodyOffsetX, y: CENTER.y + 20 + bodyOffsetY };
    const headCenter = { x: CENTER.x + bodyOffsetX * 0.7, y: CENTER.y - 127 + bodyOffsetY * 0.6 };

    const getDist = (p1, p2) => Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);
    const stretches = [
      getDist(paws.tl, INITIAL_PAWS.tl),
      getDist(paws.tr, INITIAL_PAWS.tr),
      getDist(paws.bl, INITIAL_PAWS.bl),
      getDist(paws.br, INITIAL_PAWS.br)
    ];

    const maxStretch = Math.max(...stretches);
    const stretchPct = Math.min(1, maxStretch / 120);

    return { bodyCenter, headCenter, stretchPct };
  };

  const { bodyCenter, headCenter, stretchPct } = calculatePhysics();
  const hx = headCenter.x; const hy = headCenter.y;
  const bx = bodyCenter.x; const by = bodyCenter.y;

  const isTaiChi = (() => {
    if (isResetting) return false;

    const INSET = 25;
    const TARGET_CORNERS = {
      tl: { x: MIN_X + INSET, y: MIN_Y + INSET },
      tr: { x: MAX_X - INSET, y: MIN_Y + INSET },
      bl: { x: MIN_X + INSET, y: MAX_Y - INSET },
      br: { x: MAX_X - INSET, y: MAX_Y - INSET }
    };

    const threshold = 35;
    const getDist = (p1, p2) => Math.sqrt((p1.x - p2.x) ** 2 + (p1.y - p2.y) ** 2);

    const margin = 10;
    const isStrictlyInside = (p) =>
      p.x >= MIN_X + margin &&
      p.x <= MAX_X - margin &&
      p.y >= MIN_Y + margin &&
      p.y <= MAX_Y - margin;

    return (
      getDist(paws.tl, TARGET_CORNERS.tl) < threshold && isStrictlyInside(paws.tl) &&
      getDist(paws.tr, TARGET_CORNERS.tr) < threshold && isStrictlyInside(paws.tr) &&
      getDist(paws.bl, TARGET_CORNERS.bl) < threshold && isStrictlyInside(paws.bl) &&
      getDist(paws.br, TARGET_CORNERS.br) < threshold && isStrictlyInside(paws.br)
    );
  })();

  const bodyPolygon = `${hx - 25},${hy - 35} ${hx - 10},${hy - 15} ${hx + 10},${hy - 15} ${hx + 25},${hy - 35} ${hx + 42},${hy - 5} ${hx + 65},${hy + 20} ${bx + 90},${by + 30} ${bx + 65},${by + 80} ${bx - 65},${by + 80} ${bx - 90},${by + 30} ${hx - 65},${hy + 20} ${hx - 42},${hy - 5}`;
  const tailPath = `M ${bx} ${by + 65} Q ${bx - 30} ${by + 110}, ${bx + 10} ${by + 125}`;

  const joints = {
    tl: { x: hx - 65, y: hy + 20 }, tr: { x: hx + 65, y: hy + 20 },
    bl: { x: bx - 60, y: by + 65 }, br: { x: bx + 60, y: by + 65 }
  };

  const renderFace = () => {
    const faceY = hy + 5;

    if (isTaiChi) {
      return (
        <g stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={`M ${hx - 18} ${faceY - 1} Q ${hx - 14} ${faceY - 5} ${hx - 10} ${faceY - 1}`} />
          <path d={`M ${hx + 10} ${faceY - 1} Q ${hx + 14} ${faceY - 5} ${hx + 18} ${faceY - 1}`} />
          <path d={`M ${hx - 6} ${faceY + 12} Q ${hx} ${faceY + 16} ${hx + 6} ${faceY + 12}`} />
        </g>
      );
    }

    if (stretchPct < 0.3) {
      return (
        <g stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx={hx - 14} cy={faceY} r="3.5" fill="#111" />
          <circle cx={hx + 14} cy={faceY} r="3.5" fill="#111" />
          <polyline points={`${hx - 8},${faceY + 10} ${hx - 4},${faceY + 14} ${hx},${faceY + 10} ${hx + 4},${faceY + 14} ${hx + 8},${faceY + 10}`} />
        </g>
      );
    } else if (stretchPct < 0.7) {
      return (
        <g stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx={hx - 14} cy={faceY} r="5" fill="#111" />
          <circle cx={hx + 14} cy={faceY} r="5" fill="#111" />
          <polyline points={`${hx - 8},${faceY + 14} ${hx - 4},${faceY + 10} ${hx},${faceY + 14} ${hx + 4},${faceY + 10} ${hx + 8},${faceY + 14}`} />
          <line x1={hx + 24} y1={faceY - 18} x2={hx + 28} y2={faceY - 8} />
          <line x1={hx + 32} y1={faceY - 15} x2={hx + 36} y2={faceY - 5} />
        </g>
      );
    } else {
      return (
        <g stroke="#111" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline points={`${hx - 20},${faceY - 6} ${hx - 12},${faceY - 1} ${hx - 20},${faceY + 4}`} />
          <polyline points={`${hx + 20},${faceY - 6} ${hx + 12},${faceY - 1} ${hx + 20},${faceY + 4}`} />
          <rect x={hx - 8} y={faceY + 10} width="16" height="8" fill="#111" rx="2" />
        </g>
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f4f4] flex flex-col items-center justify-center font-sans overflow-hidden select-none p-4">
      <div className="relative w-[115vw] md:w-full max-w-2xl touch-none shrink-0">
        <svg ref={svgRef} viewBox="0 0 800 800" className="w-full h-auto block drop-shadow-lg">
          <g>
            <circle
              cx={CENTER.x}
              cy="358"
              r="224"
              stroke="#111"
              strokeWidth="2"
              fill="none"
              opacity={isTaiChi ? 0 : 0.6}
              style={{ transition: 'opacity 0.8s ease' }}
            />
            <rect
              x={MIN_X}
              y={MIN_Y}
              width={SQUARE_SIZE}
              height={SQUARE_SIZE}
              stroke="#111"
              strokeWidth="2"
              fill="none"
              opacity="0.6"
            />

            <g
              style={{
                opacity: isTaiChi ? 0.25 : 0,
                transition: 'opacity 1s ease, transform 1.5s cubic-bezier(0.2, 0.8, 0.2, 1)',
                transformOrigin: '400px 358px',
                transform: isTaiChi ? 'rotate(0deg)' : 'rotate(-90deg)'
              }}
            >
              <circle cx="400" cy="358" r="224" fill="none" stroke="#111" strokeWidth="2" />
              <g transform="translate(400, 358)">
                <path d="M 0 -224 A 224 224 0 0 0 0 224 Z" fill="#111" />
                <path d="M 0 -224 A 224 224 0 0 1 0 224 Z" fill="#fff" />
                <circle cx="0" cy="-112" r="112" fill="#111" />
                <circle cx="0" cy="112" r="112" fill="#fff" />
                <circle cx="0" cy="-112" r="28" fill="#fff" />
                <circle cx="0" cy="112" r="28" fill="#111" />
              </g>
            </g>
          </g>

          <g className="fill-[#555] font-sans font-medium" fontSize="14" letterSpacing="0.02em">
            <text x="240" y="54" textAnchor="end">The Renaissance Man =</text>
            <line x1="250" y1="50" x2="710" y2="50" stroke="#555" strokeWidth="1.5" />
            <text x="480" y="38" textAnchor="middle">Personal signal strength (Authentic persona x Viewpoints x Taste)</text>
            <text x="480" y="68" textAnchor="middle">Noise (External + Internal)</text>
          </g>

          <g className="font-black text-xl fill-[#111] font-sans tracking-[0.15em] uppercase">
            {LABELS.map((label) => (
              <text
                key={label.id}
                x={label.x}
                y={label.y}
                textAnchor={label.anchor}
                transform={`rotate(${label.rotate} ${label.x} ${label.y})`}
              >
                {label.text}
              </text>
            ))}
          </g>

          <g>
            <g stroke="#111" strokeWidth="38" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d={tailPath} />
              <path d={`M ${joints.tl.x} ${joints.tl.y} L ${paws.tl.x} ${paws.tl.y}`} />
              <path d={`M ${joints.tr.x} ${joints.tr.y} L ${paws.tr.x} ${paws.tr.y}`} />
              <path d={`M ${joints.bl.x} ${joints.bl.y} L ${paws.bl.x} ${paws.bl.y}`} />
              <path d={`M ${joints.br.x} ${joints.br.y} L ${paws.br.x} ${paws.br.y}`} />
              <polygon points={bodyPolygon} fill="#111" strokeWidth="16" />
            </g>
            <g stroke="#f4f4f4" strokeWidth="24" strokeLinecap="round" strokeLinejoin="round" fill="none">
              <path d={tailPath} />
              <path d={`M ${joints.tl.x} ${joints.tl.y} L ${paws.tl.x} ${paws.tl.y}`} />
              <path d={`M ${joints.tr.x} ${joints.tr.y} L ${paws.tr.x} ${paws.tr.y}`} />
              <path d={`M ${joints.bl.x} ${joints.bl.y} L ${paws.bl.x} ${paws.bl.y}`} />
              <path d={`M ${joints.br.x} ${joints.br.y} L ${paws.br.x} ${paws.br.y}`} />
              <polygon points={bodyPolygon} fill="#f4f4f4" strokeWidth="0" />
            </g>

            {renderFace()}

            {Object.entries(paws).map(([id, pos]) => (
              <g key={id}>
                <circle cx={pos.x} cy={pos.y} r="15" fill="#111" fillOpacity="0.1" />
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r="45"
                  fill="transparent"
                  className="cursor-grab active:cursor-grabbing"
                  onPointerDown={(e) => {
                    if (animationRef.current) {
                      cancelAnimationFrame(animationRef.current);
                      animationRef.current = null;
                    }
                    setIsResetting(false);
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setDraggingPaw(id);
                  }}
                />
              </g>
            ))}
          </g>
        </svg>
      </div>

      <button
        onClick={handleReset}
        className="-mt-10 md:-mt-[83px] relative z-10 px-6 py-2 border-2 border-[#111] text-[#111] bg-transparent font-black text-sm tracking-[0.2em] uppercase md:hover:bg-[#111] md:hover:text-[#f4f4f4] transition-all duration-300 active:scale-95 active:bg-[#111] active:text-[#f4f4f4] shadow-[3px_3px_0px_0px_rgba(17,17,17,1)] md:hover:shadow-none active:shadow-none"
      >
        Reset
      </button>

    </div>
  );
}