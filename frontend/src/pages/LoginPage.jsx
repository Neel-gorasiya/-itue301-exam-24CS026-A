import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, ArrowRight, Lock, Mail, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.login({ email: email.trim(), password });
      login(data.user, data.token);
      if (data.user?.role === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/book');
      }
    } catch (err) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-hero">
        <div className="hero-badge">
          <ShieldCheck size={16} />
          <span>Trusted Clinic Scheduling</span>
        </div>
        <h1>
          Seamless clinic care, <span>booked in seconds.</span>
        </h1>
        <p className="hero-subtitle">
          Schedule in-person visits or discounted video consultations with verified specialists,
          track live check-in progress, and manage appointments effortlessly.
        </p>

        <div className="hero-illustration" aria-hidden="true">
          <svg viewBox="0 0 360 220" className="medical-svg">
            <defs>
              <linearGradient id="cardGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#0d9488" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            <rect x="12" y="16" width="336" height="188" rx="20" fill="url(#cardGrad)" />
            <rect x="34" y="38" width="180" height="144" rx="14" fill="#ffffff" />
            <circle cx="72" cy="76" r="18" fill="#e0f2fe" />
            <path d="M72 67v18M63 76h18" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
            <rect x="102" y="64" width="90" height="10" rx="5" fill="#0f2942" opacity="0.85" />
            <rect x="102" y="82" width="66" height="8" rx="4" fill="#64748b" opacity="0.45" />
            <rect x="52" y="114" width="144" height="22" rx="8" fill="#f0fdfa" />
            <rect x="64" y="122" width="76" height="6" rx="3" fill="#0d9488" />
            <rect x="52" y="144" width="144" height="22" rx="8" fill="#eff6ff" />
            <rect x="64" y="152" width="96" height="6" rx="3" fill="#2563eb" opacity="0.7" />
            <rect x="230" y="54" width="96" height="112" rx="14" fill="#ffffff" />
            <circle cx="278" cy="92" r="22" fill="#ccfbf1" />
            <path
              d="M266 92l8 8 16-16"
              fill="none"
              stroke="#0f766e"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="248" y="128" width="60" height="8" rx="4" fill="#0f2942" opacity="0.8" />
            <rect x="256" y="143" width="44" height="7" rx="3.5" fill="#0d9488" opacity="0.55" />
          </svg>
        </div>

        <div className="demo-box">
          <h3>Demo Accounts (after running seed script)</h3>
          <div className="demo-grid">
            <div>
              <strong>Patient:</strong> <code>patient@medislot.com</code> / <code>Patient@123</code>
            </div>
            <div>
              <strong>Doctor:</strong> <code>doctor@medislot.com</code> / <code>Doctor@123</code>
            </div>
          </div>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-brand-header">
          <div className="brand-icon large">
            <Activity size={24} />
          </div>
          <div>
            <h2>Welcome back to MediSlot</h2>
            <p>Sign in to manage your clinic appointments</p>
          </div>
        </div>

        {error && (
          <div className="alert alert-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email Address</label>
            <div className="input-with-icon">
              <Mail size={18} className="input-icon" />
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <div className="input-with-icon">
              <Lock size={18} className="input-icon" />
              <input
                id="login-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          <button type="submit" className="btn-primary btn-full" disabled={submitting}>
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
            <ArrowRight size={18} />
          </button>
        </form>

        <p className="auth-footer">
          New patient to MediSlot?{' '}
          <Link to="/register" className="text-link">
            Create a patient account
          </Link>
        </p>
      </section>
    </div>
  );
}
