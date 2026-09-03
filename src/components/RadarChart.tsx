interface Axis {
  key: string;
  label: string;
  value: number; // 0-100
}

export function RadarChart({ axes, size = 280, color = 'var(--color-primary)' }: { axes: Axis[]; size?: number; color?: string }) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 34;
  const n = axes.length;
  const angleFor = (i: number) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

  const pointAt = (i: number, frac: number) => {
    const a = angleFor(i);
    return [cx + r * frac * Math.cos(a), cy + r * frac * Math.sin(a)];
  };

  const dataPoints = axes.map((ax, i) => pointAt(i, clamp01(ax.value / 100))).map((p) => p.join(',')).join(' ');
  const ringLevels = [0.25, 0.5, 0.75, 1];

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {ringLevels.map((level) => (
        <polygon
          key={level}
          points={axes.map((_, i) => pointAt(i, level).join(',')).join(' ')}
          fill="none"
          stroke="var(--color-border)"
          strokeWidth={1}
        />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pointAt(i, 1);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--color-border)" strokeWidth={1} />;
      })}
      <polygon points={dataPoints} fill={color} fillOpacity={0.18} stroke={color} strokeWidth={2} />
      {axes.map((ax, i) => {
        const [x, y] = pointAt(i, 1.22);
        return (
          <text
            key={ax.key}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={11}
            fill="var(--color-muted)"
            fontWeight={600}
          >
            {ax.label}
          </text>
        );
      })}
    </svg>
  );
}

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}
