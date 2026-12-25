import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { Dialog } from './Dialog';

/**
 * Sign-in for editors. A sign-in only proves who someone is: whether they may
 * publish is decided by the account's server-side role.
 */
export const SignInDialog: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setIsBusy(true);
    try {
      const { data, error: refusal } = await supabase.auth.signInWithPassword({ email, password });
      if (data.user && !refusal) {
        onClose();
        return;
      }
      setError(refusal?.message ?? 'Sign-in did not go through. Try again.');
    } catch {
      setError('The sign-in server could not be reached. Try again in a moment.');
    }
    setIsBusy(false);
  };

  return (
    <Dialog title="Sign in" onClose={onClose} maxWidth={440}>
      <form className="form" onSubmit={signIn}>
        <p>For editors who publish to the Feed. Everything else works without an account.</p>
        <label className="field">
          <span>Email</span>
          <input
            className="input"
            type="email"
            autoComplete="username"
            required
            data-autofocus
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <div role="alert">{error && <p className="form-error">{error}</p>}</div>
        <div className="form-foot">
          <button type="submit" className="btn btn-main" disabled={isBusy}>
            {isBusy ? 'Signing in' : 'Sign in'}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
