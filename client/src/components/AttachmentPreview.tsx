import { useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

interface Props {
  url: string;
}

// Renders attachment based on file extension: image inline, PDF/other as a link.
// Images are clickable — clicking opens a full-screen lightbox overlay.
export function AttachmentPreview({ url }: Props) {
  const [lightbox, setLightbox] = useState(false);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightbox) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setLightbox(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [lightbox]);

  if (!url || url === '/uploads/placeholder.txt') return null;

  const fullUrl = `${API_BASE}${url}`;
  const isImage = /\.(png|jpe?g)$/i.test(url);
  const isPdf   = /\.pdf$/i.test(url);

  return (
    <div>
      <strong
        className="meta"
        style={{ textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: '0.05em' }}
      >
        Attachment
      </strong>

      {isImage ? (
        <>
          {/* Thumbnail — click to open lightbox */}
          <img
            src={fullUrl}
            alt="Report attachment"
            onClick={() => setLightbox(true)}
            style={{
              marginTop: '8px', display: 'block',
              maxWidth: '100%', maxHeight: '360px',
              borderRadius: '6px', border: '1px solid var(--border)',
              cursor: 'zoom-in',
              transition: 'opacity 0.15s',
            }}
            onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')}
            onMouseLeave={e => (e.currentTarget.style.opacity = '1')}
          />

          {/* Lightbox overlay */}
          {lightbox && (
            <div
              onClick={() => setLightbox(false)}
              style={{
                position: 'fixed', inset: 0,
                background: 'rgba(0,0,0,0.85)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                zIndex: 2000,
                cursor: 'zoom-out',
                animation: 'fadeIn 0.15s ease',
              }}
            >
              {/* Close button */}
              <button
                onClick={() => setLightbox(false)}
                style={{
                  position: 'absolute', top: '20px', right: '24px',
                  background: 'rgba(255,255,255,0.15)', border: 'none',
                  color: 'white', borderRadius: '50%',
                  width: '36px', height: '36px',
                  fontSize: '1.1rem', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                ✕
              </button>

              {/* Full-size image */}
              <img
                src={fullUrl}
                alt="Report attachment"
                onClick={e => e.stopPropagation()}
                style={{
                  maxWidth: '90vw', maxHeight: '90vh',
                  borderRadius: '8px',
                  boxShadow: '0 8px 40px rgba(0,0,0,0.6)',
                  cursor: 'default',
                }}
              />
            </div>
          )}
        </>
      ) : isPdf ? (
        <a href={fullUrl} target="_blank" rel="noreferrer"
          style={{ marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontSize: '0.875rem' }}>
          📄 View PDF
        </a>
      ) : (
        <a href={fullUrl} target="_blank" rel="noreferrer"
          style={{ marginTop: '6px', display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--primary)', fontSize: '0.875rem' }}>
          📎 Download file
        </a>
      )}
    </div>
  );
}
