interface Props {
  revealed: string;
  reference: string;
}

export default function VerseDisplay({ revealed, reference }: Props) {
  return (
    <div className="bg-surface border border-border-warm rounded-lg p-6 shadow-sm">
      <p className="font-mono text-lg sm:text-xl leading-relaxed text-text-primary whitespace-pre-wrap break-words">
        {revealed}
      </p>
      <p className="mt-4 font-serif text-sm text-text-secondary text-right">{reference}</p>
    </div>
  );
}
