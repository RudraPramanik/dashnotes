import { chartLayout, type ChartProps } from "@/lib/ai/stream-parts";

export function GenerativeChart(props: ChartProps) {
  const layout = chartLayout(props);
  if (!layout) {
    return null;
  }
  const label = props.series.map((point) => `${point.label} ${point.value}`).join(", ");
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      className="h-36 w-full rounded-md border bg-background"
    >
      {layout.variant === "line" ? (
        <polyline
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          points={layout.linePoints}
        />
      ) : null}
      {layout.bars.map((bar) => (
        <g key={bar.label}>
          {layout.variant === "bar" ? (
            <rect
              x={bar.x}
              y={bar.y}
              width={bar.width}
              height={bar.height}
              fill="currentColor"
              fillOpacity={0.75}
              rx={2}
            />
          ) : (
            <circle cx={bar.x + bar.width / 2} cy={bar.y} r={3} fill="currentColor" />
          )}
          <text
            x={bar.x + bar.width / 2}
            y={layout.height - 8}
            textAnchor="middle"
            fontSize={11}
            fill="currentColor"
          >
            {bar.label}
          </text>
        </g>
      ))}
    </svg>
  );
}
