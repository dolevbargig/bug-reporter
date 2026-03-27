import { useState, useEffect } from 'react';
import { marked } from 'marked';

// Configure marked to be safe and predictable
marked.setOptions({ breaks: true, gfm: true });

interface Props {
  id: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
  defaultTemplate?: string; // pre-filled template text
}

export function MarkdownEditor({ id, value, onChange, placeholder, rows = 5, defaultTemplate }: Props) {
  const [tab, setTab] = useState<'write' | 'preview'>('write');
  const [preview, setPreview] = useState('');

  // Initialize with template if value is empty and template exists
  useEffect(() => {
    if (defaultTemplate && !value) {
      onChange(defaultTemplate);
    }
  }, []); // only on mount

  useEffect(() => {
    if (tab === 'preview') {
      const html = marked(value || '_Nothing to preview_') as string;
      setPreview(html);
    }
  }, [tab, value]);

  const tabStyle = (active: boolean): React.CSSProperties => ({
    padding: '6px 14px',
    border: 'none',
    borderBottom: active ? '2px solid var(--primary)' : '2px solid transparent',
    background: 'none',
    cursor: 'pointer',
    fontSize: '0.85rem',
    fontWeight: active ? 600 : 400,
    color: active ? 'var(--primary)' : 'var(--text-muted)',
    transition: 'all 0.15s',
  });

  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: '6px', overflow: 'hidden' }}>
      {/* Tab bar */}
      <div style={{
        display: 'flex', borderBottom: '1px solid var(--border)',
        background: '#f8fafc', padding: '0 4px',
      }}>
        <button type="button" style={tabStyle(tab === 'write')} onClick={() => setTab('write')}>
          ✏️ Write
        </button>
        <button type="button" style={tabStyle(tab === 'preview')} onClick={() => setTab('preview')}>
          👁 Preview
        </button>
        <span className="md-hint">Markdown supported</span>
      </div>

      {/* Editor */}
      {tab === 'write' && (
        <textarea
          id={id}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          rows={rows}
          style={{
            width: '100%', border: 'none', outline: 'none', resize: 'vertical',
            padding: '10px 12px', fontFamily: 'monospace', fontSize: '0.875rem',
            lineHeight: 1.6, boxSizing: 'border-box', background: 'white',
          }}
        />
      )}

      {/* Preview */}
      {tab === 'preview' && (
        <div
          className="markdown-preview"
          dangerouslySetInnerHTML={{ __html: preview }}
          style={{
            padding: '10px 14px', minHeight: `${rows * 1.8}em`,
            fontSize: '0.875rem', lineHeight: 1.7,
            background: 'white',
          }}
        />
      )}
    </div>
  );
}
