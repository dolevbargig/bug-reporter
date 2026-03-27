import { useNavigate } from 'react-router-dom';
import { BugReporterLogo } from '../components/BugReporterLogo';
import { useAuth } from '../context/AuthContext';

const features = [
  {
    icon: '📝',
    title: 'Step-by-step reporting',
    desc: 'A guided 4-step form that makes writing a good bug report easy — not overwhelming.',
  },
  {
    icon: '📎',
    title: 'Attach evidence',
    desc: 'Upload screenshots, recordings, or PDFs directly with your report.',
  },
  {
    icon: '🔍',
    title: 'Track your reports',
    desc: 'See the status of every report you submitted and get notified when it moves forward.',
  },
  {
    icon: '⚡',
    title: 'Admin triage',
    desc: 'Admins can set severity, approve, and resolve reports from a full dashboard.',
  },
];

export function HomePage() {
  const navigate = useNavigate();
  const { isLoggedIn, isAdmin } = useAuth();

  // If already logged in, skip login and go straight to the right page
  const handleGetStarted = () => {
    if (isLoggedIn) {
      navigate(isAdmin ? '/reports' : '/report');
    } else {
      navigate('/login');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'linear-gradient(135deg, #f0f4ff 0%, #fafafa 50%, #f0fdf4 100%)' }}>

      {/* Nav */}
      <nav className="home-nav" style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        borderBottom: '1px solid rgba(0,0,0,0.06)',
        background: 'rgba(255,255,255,0.7)',
        backdropFilter: 'blur(8px)',
        position: 'sticky', top: 0, zIndex: 10,
      }}>
        <BugReporterLogo width={150} />
        <button
          onClick={handleGetStarted}
          style={{
            padding: '0.5rem 1.25rem',
            background: 'var(--primary)',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            fontSize: '0.9rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          {isLoggedIn ? 'Go to app →' : 'Login'}
        </button>
      </nav>

      {/* Hero */}
      <section className="home-hero" style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
      }}>
        <div style={{
          display: 'inline-block',
          background: '#eff6ff',
          color: 'var(--primary)',
          fontSize: '0.8rem',
          fontWeight: 600,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          padding: '0.35rem 1rem',
          borderRadius: '999px',
          marginBottom: '1.5rem',
          border: '1px solid #bfdbfe',
        }}>
          Bug reporting, done right
        </div>

        <h1 style={{
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          fontWeight: 800,
          color: '#0f172a',
          margin: '0 0 1.25rem',
          lineHeight: 1.15,
          maxWidth: '700px',
        }}>
          Report bugs.<br />
          <span style={{ color: 'var(--primary)' }}>Track everything.</span>
        </h1>

        <p style={{
          fontSize: '1.15rem',
          color: '#64748b',
          maxWidth: '520px',
          lineHeight: 1.7,
          margin: '0 0 2.5rem',
        }}>
          A clean tool for submitting and managing bug reports.
          Guided form, file uploads, markdown support, and a full admin dashboard.
        </p>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={handleGetStarted}
            style={{
              padding: '0.875rem 2.25rem',
              background: 'var(--primary)',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              fontSize: '1rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 4px 14px rgba(59,130,246,0.35)',
              transition: 'transform 0.15s, box-shadow 0.15s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLButtonElement).style.transform = 'translateY(-1px)';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 6px 20px rgba(59,130,246,0.45)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLButtonElement).style.transform = 'none';
              (e.currentTarget as HTMLButtonElement).style.boxShadow = '0 4px 14px rgba(59,130,246,0.35)';
            }}
          >
            Get started →
          </button>
        </div>
      </section>

      {/* Feature cards */}
      <section className="home-features">
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
        }}>
          {features.map(f => (
            <div key={f.title} style={{
              background: 'rgba(255,255,255,0.85)',
              border: '1px solid rgba(0,0,0,0.07)',
              borderRadius: '12px',
              padding: '1.5rem',
              backdropFilter: 'blur(4px)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.05)',
            }}>
              <div style={{ fontSize: '1.75rem', marginBottom: '0.75rem' }}>{f.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#1e293b', marginBottom: '0.5rem' }}>{f.title}</div>
              <div style={{ fontSize: '0.875rem', color: '#64748b', lineHeight: 1.6 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '1.25rem',
        fontSize: '0.8rem',
        color: '#94a3b8',
        borderTop: '1px solid rgba(0,0,0,0.06)',
      }}>
        Bug Reporter — built as a take-home assignment
      </footer>
    </div>
  );
}
