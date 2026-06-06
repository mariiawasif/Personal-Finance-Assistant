import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {/* Left branding panel */}
      <div className="auth-left">
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 400 }}>
          <div style={{
            width: 72, height: 72,
            borderRadius: 20,
            background: 'rgba(255,255,255,0.15)',
            border: '1.5px solid rgba(255,255,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2.25rem', margin: '0 auto 2rem',
            backdropFilter: 'blur(8px)'
          }}>
            💰
          </div>
          <h1 style={{ fontSize: '2.4rem', fontWeight: 800, letterSpacing: '-0.04em', marginBottom: '1rem' }}>
            Revonix
          </h1>
          <p style={{ fontSize: '1.1rem', opacity: 0.85, lineHeight: 1.6, marginBottom: '2.5rem' }}>
            Your intelligent personal finance assistant. Track spending, discover insights, and chat with AI.
          </p>

          {/* Features */}
          {[
            ['📊', 'Smart Analytics', 'Visual breakdowns by category and month'],
            ['🤖', 'AI Assistant', 'Ask questions about your finances in plain English'],
            ['📂', 'CSV Import', 'Upload bank statements with one click'],
          ].map(([icon, title, desc]) => (
            <div key={title} style={{
              display: 'flex', gap: '1rem', alignItems: 'flex-start',
              textAlign: 'left', marginBottom: '1.25rem',
              padding: '0.875rem 1rem',
              background: 'rgba(255,255,255,0.1)',
              borderRadius: 12,
              border: '1px solid rgba(255,255,255,0.15)'
            }}>
              <span style={{ fontSize: '1.4rem', flexShrink: 0 }}>{icon}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.2rem' }}>{title}</div>
                <div style={{ fontSize: '0.82rem', opacity: 0.8 }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right login form */}
      <div className="auth-right">
        <div className="auth-card animate-in">
          <h1>Welcome back</h1>
          <p className="auth-subtitle">Sign in to your Revonix account</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div>
              <label className="form-label" htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </div>
            <div>
              <label className="form-label" htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="input-field"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <div className="error-text">{error}</div>}

            <button
              type="submit"
              className="btn-primary"
              disabled={loading}
              style={{ marginTop: '0.5rem', width: '100%', padding: '0.875rem' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p style={{ marginTop: '2rem', fontSize: '0.875rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            Don't have an account?{' '}
            <Link to="/register">Create one for free</Link>
          </p>

          {/* Demo hint */}
          <div style={{
            marginTop: '1.5rem',
            padding: '0.875rem',
            background: 'var(--teal-50)',
            border: '1px solid var(--teal-100)',
            borderRadius: 10,
            fontSize: '0.82rem',
            color: 'var(--teal-700)',
            textAlign: 'center'
          }}>
            <strong>Demo mode</strong> — any email & password will work ✓
          </div>
        </div>
      </div>
    </div>
  );
}
