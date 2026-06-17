interface Props {
  label: string;
  sublabel?: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger';
}

export default function ActionButton({ label, sublabel, onClick, disabled, variant = 'primary' }: Props) {
  const variants = {
    primary: 'bg-primary text-white hover:bg-primary-light',
    secondary: 'bg-surface text-text-primary border border-border-warm hover:bg-border-warm/30',
    danger: 'bg-danger text-white hover:bg-danger/80',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-5 py-3 rounded-md font-sans font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]}`}
    >
      <span>{label}</span>
      {sublabel && <span className="block text-xs opacity-80 mt-0.5">{sublabel}</span>}
    </button>
  );
}
