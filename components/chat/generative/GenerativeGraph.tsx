import type { GraphProps } from "@/lib/ai/stream-parts";

export function GenerativeGraph({ nodes, edges }: GraphProps) {
  if (nodes.length === 0) {
    return null;
  }
  const gap = 110;
  const width = Math.max(nodes.length * gap, 140);
  const height = 96;
  const positions = new Map<string, { x: number; y: number }>();
  nodes.forEach((node, index) => {
    positions.set(node.id, { x: gap / 2 + index * gap, y: 36 });
  });

  return (
    <svg
      role="img"
      aria-label={nodes.map((node) => node.label).join(", ")}
      viewBox={`0 0 ${width} ${height}`}
      className="h-24 w-full rounded-md border bg-background"
    >
      {edges.map((edge) => {
        const from = positions.get(edge.from);
        const to = positions.get(edge.to);
        if (!from || !to) {
          return null;
        }
        return (
          <line
            key={`${edge.from}-${edge.to}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke="currentColor"
            strokeOpacity={0.45}
          />
        );
      })}
      {nodes.map((node) => {
        const point = positions.get(node.id);
        if (!point) {
          return null;
        }
        return (
          <g key={node.id}>
            <circle cx={point.x} cy={point.y} r={16} fill="currentColor" fillOpacity={0.12} />
            <text
              x={point.x}
              y={point.y + 32}
              textAnchor="middle"
              fontSize={11}
              fill="currentColor"
            >
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
