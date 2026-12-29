import type { SkillScores } from "@/lib/schemas/portal";

interface SkillRadarChartProps {
  skills: SkillScores;
}

const AXES: Array<{ key: keyof SkillScores; label: string }> = [
  { key: "listening", label: "Listening" },
  { key: "speaking", label: "Speaking" },
  { key: "reading", label: "Reading" },
  { key: "writing", label: "Writing" },
  { key: "vocabulary", label: "Vocabulary" },
  { key: "grammar", label: "Grammar" },
];

export function SkillRadarChart({ skills }: SkillRadarChartProps) {
  const cx = 160;
  const cy = 140;
  const radius = 95;
  const rings = [0.25, 0.5, 0.75, 1];

  function pointAt(index: number, ratio: number): [number, number] {
    const angle = (Math.PI * 2 * index) / AXES.length - Math.PI / 2;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  }

  const polygonPoints = AXES.map((axis, idx) => {
    const ratio = Math.max(0, Math.min(100, skills[axis.key])) / 100;
    const [x, y] = pointAt(idx, ratio);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <svg
        viewBox="0 0 320 280"
        className="h-64 w-full max-w-[320px]"
        role="img"
        aria-label="Skill radar chart"
        data-testid="skill-radar-chart"
      >
        {rings.map((ring) => {
          const pts = AXES.map((_, idx) => {
            const [x, y] = pointAt(idx, ring);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          }).join(" ");
          return <polygon key={ring} points={pts} fill="none" stroke="#E6E6E6" strokeWidth="1" />;
        })}

        {AXES.map((axis, idx) => {
          const [x, y] = pointAt(idx, 1);
          const [lx, ly] = pointAt(idx, 1.24);
          return (
            <g key={axis.key}>
              <line x1={cx} y1={cy} x2={x} y2={y} stroke="#E6E6E6" strokeWidth="1" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-[#333333] text-[11px] font-semibold"
              >
                {axis.label}
              </text>
            </g>
          );
        })}

        <polygon
          points={polygonPoints}
          fill="rgba(0, 58, 132, 0.22)"
          stroke="#003A84"
          strokeWidth="2.5"
        />

        {AXES.map((axis, idx) => {
          const ratio = Math.max(0, Math.min(100, skills[axis.key])) / 100;
          const [x, y] = pointAt(idx, ratio);
          return <circle key={axis.key} cx={x} cy={y} r="4" fill="#D9202F" />;
        })}
      </svg>

      <dl className="grid w-full flex-1 grid-cols-2 gap-2.5 text-sm">
        {AXES.map((axis) => (
          <div
            key={axis.key}
            className="border-border bg-surface-tint/50 rounded-lg border px-3 py-2"
          >
            <dt className="text-muted-foreground text-xs font-medium">{axis.label}</dt>
            <dd className="font-heading text-brand-primary text-lg font-bold">
              {skills[axis.key]} / 100
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
