interface Props {
  code: string;
}

export default function RoomCodeDisplay({ code }: Props) {
  const copy = () => navigator.clipboard?.writeText(code).catch(() => {});
  return (
    <button
      onClick={copy}
      className="flex flex-col items-center gap-1 cursor-pointer group"
      title="Copiar al portapapeles"
    >
      <span className="font-serif text-xs uppercase tracking-widest text-text-secondary">Código de sala</span>
      <span className="font-mono text-4xl font-bold tracking-[0.4em] text-primary group-hover:text-primary-light">
        {code}
      </span>
      <span className="text-xs text-text-secondary opacity-0 group-hover:opacity-100 transition-opacity">
        clic para copiar
      </span>
    </button>
  );
}
