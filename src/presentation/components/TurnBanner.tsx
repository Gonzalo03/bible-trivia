interface Props {
  isMyTurn: boolean;
}

export default function TurnBanner({ isMyTurn }: Props) {
  return (
    <div
      className={`px-4 py-2 rounded-full font-serif text-sm uppercase tracking-widest ${
        isMyTurn ? 'bg-primary text-white' : 'bg-surface text-text-secondary border border-border-warm'
      }`}
    >
      {isMyTurn ? 'Tu turno' : 'Turno del rival'}
    </div>
  );
}
