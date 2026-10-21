import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { Shield, LogIn, ArrowRight, Loader, Sparkles } from 'lucide-react';

interface LoginPageProps {
  onSkip: () => void;
  /** Called after a successful sign-in. The role is decided by the account's
   *  server-side metadata, not by the fact that a sign-in succeeded. */
  onSignedIn: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSkip, onSignedIn }) => {
  const [showLogin, setShowLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (authError) {
        setError(authError.message);
        setIsLoading(false);
        return;
      }

      if (data.user) {
        onSignedIn();
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    }
    setIsLoading(false);
  };

  return (
    <div className="u-flex u-column u-items-center u-center u-relative u-overflow-hidden" style={{ minHeight: '100vh', padding: '2rem', background: 'var(--bg-primary)' }}>
      {/* Background gradient orbs */}
      <div style={{
        position: 'absolute',
        top: '-20%',
        left: '-10%',
        width: '400px',
        height: '400px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />
      <div style={{
        position: 'absolute',
        bottom: '-15%',
        right: '-10%',
        width: '350px',
        height: '350px',
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)',
        pointerEvents: 'none'
      }} />

      {/* Logo & Brand */}
      <div className="u-flex u-column u-items-center" style={{ marginBottom: '2.5rem', animation: 'slideInUp 0.5s ease-out' }}>
        <div className="u-radius-lg u-flex u-items-center u-center u-mb-5 u-accent" style={{ width: '56px', height: '56px', background: 'var(--bg-secondary)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-md)' }}>
          <Sparkles size={28} />
        </div>
        <h1 className="u-bold u-ls-tighter u-primary u-mb-2" style={{ fontSize: '1.875rem' }}>
          FrontierRadar
        </h1>
        <p className="u-text-md u-muted u-center-text u-lh-15" style={{ maxWidth: '320px' }}>
          Track frontier models, read deep-dives, and stay ahead of the AI curve.
        </p>
      </div>

      {/* Action Cards */}
      <div className="u-flex u-column u-gap-3 u-full" style={{ maxWidth: '380px', animation: 'slideInUp 0.6s ease-out' }}>
        {/* Skip / Guest Button */}
        <button
          onClick={onSkip}
          className="u-flex u-items-center u-between u-full u-radius-lg u-text-l u-semibold u-cursor-pointer u-shadow-sm" style={{ padding: '0.875rem 1.25rem', background: 'var(--text-primary)', border: '1px solid transparent', color: 'var(--bg-primary)', transition: 'all var(--transition-fast)' }}
          onMouseOver={e => (e.currentTarget.style.opacity = '0.92')}
          onMouseOut={e => (e.currentTarget.style.opacity = '1')}
        >
          <div className="u-flex u-items-center u-gap-3">
            <ArrowRight size={20} />
            <div className="u-left-text">
              <div>Explore as Guest</div>
              <div className="u-text-xs" style={{ fontWeight: 400, opacity: 0.85, marginTop: '0.15rem' }}>
                Full access to models, feed & comparisons
              </div>
            </div>
          </div>
          <ArrowRight size={16} style={{ opacity: 0.7 }} />
        </button>

        {/* Admin Login Toggle */}
        {!showLogin ? (
          <button
            onClick={() => setShowLogin(true)}
            className="u-flex u-items-center u-center u-gap-2 u-full u-border u-secondary u-text-s u-semibold u-cursor-pointer" style={{ padding: '0.85rem 1.25rem', background: 'var(--bg-secondary)', borderRadius: '14px', transition: 'all 0.2s ease' }}
            onMouseOver={e => {
              e.currentTarget.style.borderColor = 'var(--accent-amber)';
              e.currentTarget.style.color = 'var(--accent-amber)';
            }}
            onMouseOut={e => {
              e.currentTarget.style.borderColor = 'var(--border-subtle)';
              e.currentTarget.style.color = 'var(--text-secondary)';
            }}
          >
            <Shield size={16} />
            Admin Login
          </button>
        ) : (
          /* Admin Login Form */
          <form
            onSubmit={handleLogin}
            className="u-flex u-column u-gap-3 u-border" style={{ padding: '1.25rem', background: 'var(--bg-secondary)', borderRadius: '14px', animation: 'slideInUp 0.3s ease-out' }}
          >
            <div className="u-flex u-items-center u-gap-2 u-mb-1">
              <Shield size={16} className="u-amber" />
              <span className="u-bold u-text-md">Administrator Sign In</span>
            </div>
            <p className="u-text-xs u-muted" style={{ marginBottom: '0.6rem' }}>
              Publishing rights come from your account, not from signing in.
            </p>

            <input
              type="email"
              placeholder="Admin email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              className="u-border u-primary u-text-s" style={{ padding: '0.75rem 1rem', background: 'var(--bg-primary)', borderRadius: '10px', outline: 'none', transition: 'border-color 0.2s' }}
              onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
              onBlur={e => (e.target.style.borderColor = 'var(--border-subtle)')}
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              className="u-border u-primary u-text-s" style={{ padding: '0.75rem 1rem', background: 'var(--bg-primary)', borderRadius: '10px', outline: 'none', transition: 'border-color 0.2s' }}
              onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
              onBlur={e => (e.target.style.borderColor = 'var(--border-subtle)')}
            />

            {error && (
              <p className="u-text-xs u-rose" style={{ margin: 0, padding: '0.25rem 0' }}>
                {error}
              </p>
            )}

            <div className="u-flex u-gap-2">
              <button
                type="submit"
                disabled={isLoading}
                className="u-flex-1 u-border-none u-text-s u-bold u-flex u-items-center u-center u-gap-2" style={{ padding: '0.7rem', background: 'var(--accent-amber)', borderRadius: '10px', color: '#000', cursor: isLoading ? 'wait' : 'pointer', opacity: isLoading ? 0.7 : 1 }}
              >
                {isLoading ? <Loader size={16} className="spin-animation" /> : <LogIn size={16} />}
                {isLoading ? 'Signing in...' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => { setShowLogin(false); setError(''); }}
                className="u-border u-muted u-text-s u-semibold u-cursor-pointer" style={{ padding: '0.7rem 1rem', background: 'transparent', borderRadius: '10px' }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer */}
      <p className="u-text-xs u-muted" style={{ position: 'absolute', bottom: '1.5rem', opacity: 0.5 }}>
        Built for AI engineers who ship.
      </p>
    </div>
  );
};
