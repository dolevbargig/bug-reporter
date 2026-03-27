import { useState, useRef, useEffect } from 'react';

interface Props {
  id?: string;
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder?: string;
}

export function CustomSelect({ id, value, onChange, options, placeholder = '— Select —' }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} style={{ position: 'relative' }} id={id}>

      {/* The visible "input" box */}
      <div
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem',
          border: `1px solid ${open ? 'var(--primary)' : 'var(--border)'}`,
          borderRadius: open ? '6px 6px 0 0' : '6px',
          background: 'white',
          fontSize: '1rem',
          cursor: 'pointer',
          userSelect: 'none',
          boxShadow: open ? '0 0 0 3px rgba(59,130,246,0.1)' : undefined,
          transition: 'border-color 0.2s',
          color: value ? 'var(--text)' : 'var(--text-muted)',
        }}
      >
        <span>{value || placeholder}</span>
        <svg
          width="12" height="12" viewBox="0 0 12 12"
          style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0 }}
        >
          <path fill="currentColor" d="M6 8L1 3h10z" />
        </svg>
      </div>

      {/* Options list */}
      {open && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          background: 'white',
          border: '1px solid var(--primary)',
          borderTop: 'none',
          borderRadius: '0 0 6px 6px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 50,
          overflow: 'hidden',
        }}>
          {options.map(opt => (
            <div
              key={opt}
              onClick={() => { onChange(opt); setOpen(false); }}
              style={{
                padding: '0.65rem 0.75rem',
                cursor: 'pointer',
                fontSize: '1rem',
                background: opt === value ? '#eff6ff' : 'white',
                color: opt === value ? 'var(--primary)' : 'var(--text)',
                fontWeight: opt === value ? 600 : 400,
                borderBottom: '1px solid var(--border)',
              }}
              onMouseEnter={e => (e.currentTarget.style.background = '#f8fafc')}
              onMouseLeave={e => (e.currentTarget.style.background = opt === value ? '#eff6ff' : 'white')}
            >
              {opt}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
