import { useState } from 'react';

interface Props {
  open: boolean;
  title: string;
  placeholder: string;
  maxLength?: number;
  onCancel: () => void;
  onSubmit: (value: string) => void;
}

function DialogBody({ title, placeholder, maxLength, onCancel, onSubmit }: Omit<Props, 'open'>) {
  const [value, setValue] = useState('');

  const submit = () => {
    const trimmed = value.trim();
    if (trimmed) onSubmit(trimmed);
  };

  return (
    <div
      className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50"
      onClick={onCancel}
    >
      <div
        className="bg-surface border border-border-warm rounded-lg p-6 max-w-sm w-full shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-serif text-xl mb-4">{title}</h3>
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') submit();
            if (e.key === 'Escape') onCancel();
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          className="w-full px-3 py-2 border border-border-warm rounded-md bg-background font-mono text-lg focus:outline-none focus:border-primary"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-md text-text-secondary hover:bg-border-warm/30"
          >
            Cancelar
          </button>
          <button
            onClick={submit}
            className="px-4 py-2 rounded-md bg-primary text-white hover:bg-primary-light"
          >
            Aceptar
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InputDialog({ open, ...rest }: Props) {
  if (!open) return null;
  return <DialogBody {...rest} />;
}
