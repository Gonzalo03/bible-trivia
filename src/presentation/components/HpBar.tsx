import { INITIAL_HP } from '../../domain/game-rules';

interface Props {
  label: string;
  hp: number;
  align?: 'left' | 'right';
}

export default function HpBar({ label, hp, align = 'left' }: Props) {
  const pct = Math.max(0, Math.min(100, (hp / INITIAL_HP) * 100));
  const barColor = hp > 50 ? 'bg-success' : hp > 25 ? 'bg-primary-light' : 'bg-danger';

  return (
    <div className={`flex flex-col gap-1 ${align === 'right' ? 'items-end' : 'items-start'}`}>
      <span className="font-serif text-sm text-text-warm uppercase tracking-wide">{label}</span>
      <div className="w-40 h-3 rounded-full bg-border-warm/40 overflow-hidden">
        <div className={`h-full ${barColor} transition-all duration-300`} style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-xs text-text-secondary">{hp} HP</span>
    </div>
  );
}
