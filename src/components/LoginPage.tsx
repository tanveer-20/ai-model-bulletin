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
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
      background: 'var(--bg-primary)',
      position: 'relative',
      overflow: 'hidden'
    }}>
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
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        marginBottom: '2.5rem',
        animation: 'slideInUp 0.5s ease-out'
      }}>
        <div style={{
          width: '56px',
          height: '56px',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-strong)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: '1.25rem',
          boxShadow: 'var(--shadow-md)',
          color: 'var(--accent-blue)'
        }}>
          <Sparkles size={28} />
        </div>
        <h1 style={{
          fontSize: '1.875rem',
          fontWeight: 700,
          letterSpacing: '-0.03em',
          color: 'var(--text-primary)',
          marginBottom: '0.5rem'
        }}>
          FrontierRadar
        </h1>
        <p style={{
          fontSize: '0.9rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
          maxWidth: '320px',
          lineHeight: 1.5
        }}>
          Track frontier models, read deep-dives, and stay ahead of the AI curve.
        </p>
      </div>

      {/* Action Cards */}
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '0.75rem',
        width: '100%',
        maxWidth: '380px',
        animation: 'slideInUp 0.6s ease-out'
      }}>
        {/* Skip / Guest Button */}
        <button
          onClick={onSkip}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            padding: '0.875rem 1.25rem',
            background: 'var(--text-primary)',
            border: '1px solid transparent',
            borderRadius: 'var(--radius-lg)',
            color: 'var(--bg-primary)',
            fontSize: '0.95rem',
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'all var(--transition-fast)',
            boxShadow: 'var(--shadow-sm)'
          }}
          onMouseOver={e => (e.currentTarget.style.opacity = '0.92')}
          onMouseOut={e => (e.currentTarget.style.opacity = '1')}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <ArrowRight size={20} />
            <div style={{ textAlign: 'left' }}>
              <div>Explore as Guest</div>
              <div style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.85, marginTop: '0.15rem' }}>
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
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              width: '100%',
              padding: '0.85rem 1.25rem',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              color: 'var(--text-secondary)',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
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
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '0.75rem',
              padding: '1.25rem',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '14px',
              animation: 'slideInUp 0.3s ease-out'
            }}
          >
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '0.25rem'
            }}>
              <Shield size={16} style={{ color: 'var(--accent-amber)' }} />
              <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>Administrator Sign In</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.6rem' }}>
              Publishing rights come from your account, not from signing in.
            </p>

            <input
              type="email"
              placeholder="Admin email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              style={{
                padding: '0.75rem 1rem',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '10px',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
              onBlur={e => (e.target.style.borderColor = 'var(--border-subtle)')}
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              style={{
                padding: '0.75rem 1rem',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '10px',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
                transition: 'border-color 0.2s'
              }}
              onFocus={e => (e.target.style.borderColor = 'var(--accent-blue)')}
              onBlur={e => (e.target.style.borderColor = 'var(--border-subtle)')}
            />

            {error && (
              <p style={{
                fontSize: '0.75rem',
                color: 'var(--accent-rose)',
                margin: 0,
                padding: '0.25rem 0'
              }}>
                {error}
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="submit"
                disabled={isLoading}
                style={{
                  flex: 1,
                  padding: '0.7rem',
                  background: 'var(--accent-amber)',
                  border: 'none',
                  borderRadius: '10px',
                  color: '#000',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: isLoading ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.5rem',
                  opacity: isLoading ? 0.7 : 1
                }}
              >
                {isLoading ? <Loader size={16} className="spin-animation" /> : <LogIn size={16} />}
                {isLoading ? 'Signing in...' : 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => { setShowLogin(false); setError(''); }}
                style={{
                  padding: '0.7rem 1rem',
                  background: 'transparent',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '10px',
                  color: 'var(--text-muted)',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Footer */}
      <p style={{
        position: 'absolute',
        bottom: '1.5rem',
        fontSize: '0.75rem',
        color: 'var(--text-muted)',
        opacity: 0.5
      }}>
        Built for AI engineers who ship.
      </p>
    </div>
  );
};
