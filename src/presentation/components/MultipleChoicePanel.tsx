interface Props {
  options: string[];
  disabled?: boolean;
  onSelect: (option: string) => void;
}

export default function MultipleChoicePanel({ options, disabled, onSelect }: Props) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {options.map((option) => (
        <button
          key={option}
          onClick={() => onSelect(option)}
          disabled={disabled}
          className="px-5 py-4 rounded-md font-sans font-bold bg-surface text-text-primary border border-border-warm hover:bg-border-warm/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {option}
        </button>
      ))}
    </div>
  );
}
