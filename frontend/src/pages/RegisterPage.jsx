import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    first_name: '', last_name: '', email: '', password: '', password_confirm: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (formData.password !== formData.password_confirm) {
      return setError('Passwords do not match.');
    }
    setLoading(true);
    try {
      await register(formData);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.email?.[0] || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      {/* Left branding */}
      <div className="auth-left">
        <div style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: 400 }}>
          <div style={{
            width: 72, height: 72, borderRadius: 20,
            background: 'rgba(255,255,255,0.15)',
            border: '1.5px solid rgba(255,255,255,0.25)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2.25rem', margin: '0 auto 2rem',
          }}>
            💰
          </div>
          <h1 style={{ fontSize: '2.4rem', fontWeight: 800, letterSpacing: '-0.04em', marginBottom: '1rem' }}>
            Start for free
          </h1>
          <p style={{ fontSize: '1.05rem', opacity: 0.85, lineHeight: 1.65 }}>
            Join Revonix and take control of your personal finances with AI-powered insights.
          </p>
          <div style={{ marginTop: '2.5rem', padding: '1.5rem', background: 'rgba(255,255,255,0.12)', borderRadius: 16, border: '1px solid rgba(255,255,255,0.2)', textAlign: 'left' }}>
            <p style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '0.95rem' }}>What you get:</p>
            {['Unlimited transaction imports', 'Real-time spending analytics', 'AI-powered financial Q&A', 'Category & merchant tracking'].map(f => (
              <div key={f} style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', marginBottom: '0.65rem', fontSize: '0.88rem', opacity: 0.9 }}>
                <span>✅</span> {f}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="auth-right">
        <div className="auth-card animate-in">
          <h1>Create account</h1>
          <p className="auth-subtitle">Get started with Revonix today</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="form-label" htmlFor="reg-first">First name</label>
                <input
                  id="reg-first"
                  type="text"
                  name="first_name"
                  className="input-field"
                  placeholder="Jane"
                  onChange={handleChange}
                />
              </div>
              <div>
                <label className="form-label" htmlFor="reg-last">Last name</label>
                <input
                  id="reg-last"
                  type="text"
                  name="last_name"
                  className="input-field"
                  placeholder="Doe"
                  onChange={handleChange}
                />
              </div>
            </div>
            <div>
              <label className="form-label" htmlFor="reg-email">Email</label>
              <input
                id="reg-email"
                type="email"
                name="email"
                className="input-field"
                placeholder="you@example.com"
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="form-label" htmlFor="reg-pass">Password</label>
              <input
                id="reg-pass"
                type="password"
                name="password"
                className="input-field"
                placeholder="Min 8 characters"
                onChange={handleChange}
                required
              />
            </div>
            <div>
              <label className="form-label" htmlFor="reg-confirm">Confirm password</label>
              <input
                id="reg-confirm"
                type="password"
                name="password_confirm"
                className="input-field"
                placeholder="Repeat password"
                onChange={handleChange}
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
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p style={{ marginTop: '1.75rem', fontSize: '0.875rem', color: 'var(--text-secondary)', textAlign: 'center' }}>
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
