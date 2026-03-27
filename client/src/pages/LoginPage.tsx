import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../api/client';
import { BugReporterLogo } from '../components/BugReporterLogo';

export function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Basic client-side validation before hitting the server
    if (!email.trim()) {
      setError('Email is required');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const result = await apiClient.checkStatus(email.trim());

      if (result.status === 'blacklisted') {
        setError(result.reason || 'Your account has been suspended');
        return;
      }

      // Save the user in global auth state
      login({ email: email.trim(), status: result.status as 'allowed' | 'admin' });

      // Route based on role
      if (result.status === 'admin') {
        navigate('/reports');
      } else {
        navigate('/report');
      }
    } catch {
      setError('Could not connect to the server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-outer">
      <div className="page" style={{ width: '100%', maxWidth: '440px' }}>

        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.75rem' }}>
            <BugReporterLogo width={170} />
          </div>
          <p style={{ margin: 0, color: '#64748b', fontSize: '0.95rem' }}>Enter your email to continue</p>
        </div>

        <form onSubmit={handleSubmit} className="form">
          <div className="form-group">
            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              disabled={loading}
              autoFocus
            />
          </div>

          {/* Error message — shown for blacklisted users, bad email, server errors */}
          {error && (
            <div className="alert alert-error">{error}</div>
          )}

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '0.875rem', fontSize: '1rem', fontWeight: 700 }}>
            {loading ? 'Checking...' : 'Continue →'}
          </button>
        </form>

        {/* Helper hint for reviewers */}
        <div style={{
          marginTop: '1.5rem', padding: '0.875rem 1rem',
          background: 'rgba(241,245,249,0.8)', borderRadius: '8px',
          border: '1px solid rgba(0,0,0,0.06)', fontSize: '0.8rem', color: '#64748b',
        }}>
          <strong style={{ color: '#475569' }}>Test accounts</strong>
          <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <span>admin@example.com → Admin dashboard</span>
            <span>blocked@example.com → Blocked with reason</span>
            <span>anything@else.com → Regular user</span>
          </div>
        </div>

      </div>
    </div>
  );
}
