import { useState } from 'react';
import { Button, Card } from '../components/ui';
import { authErrorMessage, GUEST_MAX_COMPANIES, useAuth } from '../state/AuthContext';

type Mode = 'login' | 'signup';

function Field({
  label,
  type,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  type: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
}) {
  return (
    <label className="block text-left mb-4">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted mb-1.5 block">{label}</span>
      <input
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm outline-none focus:border-primary transition"
        required
      />
    </label>
  );
}

export function Auth() {
  const { signUp, logIn, resetPassword, playAsGuest } = useAuth();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setInfo(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'signup') {
        await signUp(email, password);
      } else {
        await logIn(email, password);
      }
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const forgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email above first, then tap "Forgot password?"');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await resetPassword(email);
      setInfo('Check your inbox for a password reset link.');
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto py-10 sm:py-20 px-4 sm:px-6">
      <div className="text-center mb-6">
        <div className="text-3xl mb-2">🪞</div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight mb-1">
          {mode === 'login' ? 'Welcome back' : 'Create your account'}
        </h1>
        <p className="text-sm text-muted">
          {mode === 'login'
            ? 'Log in to continue your round or see your last report.'
            : 'Takes a few seconds. Your progress will be saved to this account.'}
        </p>
      </div>

      <Card>
        <div className="flex gap-1 mb-5 bg-surface-2 rounded-xl p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${
              mode === 'login' ? 'bg-surface shadow-sm text-primary' : 'text-muted'
            }`}
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`flex-1 rounded-lg py-1.5 text-sm font-semibold transition ${
              mode === 'signup' ? 'bg-surface shadow-sm text-primary' : 'text-muted'
            }`}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit}>
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />

          {error && <div className="text-sm text-bad mb-4">{error}</div>}
          {info && <div className="text-sm text-good mb-4">{info}</div>}

          <Button type="submit" variant="primary" disabled={busy} className="w-full py-3">
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in →' : 'Create account →'}
          </Button>
        </form>

        {mode === 'login' && (
          <button
            type="button"
            onClick={forgotPassword}
            disabled={busy}
            className="text-xs text-muted hover:text-primary mt-4 w-full text-center"
          >
            Forgot password?
          </button>
        )}
      </Card>

      {/* Guest entry, no account needed for a quick taste of the game */}
      <div className="flex items-center gap-3 my-5 text-xs text-muted">
        <span className="flex-1 h-px bg-border" />
        or
        <span className="flex-1 h-px bg-border" />
      </div>
      <button
        type="button"
        onClick={playAsGuest}
        className="w-full rounded-lg border-2 border-ink bg-[#c4f04d] text-ink font-bold py-3 shadow-[4px_4px_0_#111] active:translate-x-1 active:translate-y-1 active:shadow-none transition"
      >
        🎮 Play as guest
      </button>
      <p className="text-xs text-muted text-center mt-2 leading-relaxed">
        Quick Round with up to {GUEST_MAX_COMPANIES} companies. Progress isn’t saved, log in to unlock longer seasons.
      </p>
    </div>
  );
}
