// Barra "Leads activos: 7 / 20". Cambia de color cerca del límite y al llegar a él.
interface Props {
  active: number;
  max: number;
  label?: string;
}

// A partir de cuántos huecos libres avisamos (con 20 de máximo: desde 18)
const warnMargin = 2;

export function usageLevel(active: number, max: number): "ok" | "warn" | "full" {
  if (active >= max) return "full";
  if (active >= max - warnMargin) return "warn";
  return "ok";
}

export default function LeadUsage({ active, max, label = "Leads activos" }: Props) {
  const level = usageLevel(active, max);
  const percent = max > 0 ? Math.min(100, Math.round((active / max) * 100)) : 0;

  return (
    <div className={`usage usage--${level}`}>
      <p className="usage__text">
        {label}: <b>{active} / {max}</b>
      </p>
      <div className="usage__bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={active}>
        <div className="usage__fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
