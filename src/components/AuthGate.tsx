import React, { useState } from 'react';
import { Mail, Lock, User as UserIcon, ArrowRight, EyeOff } from 'lucide-react';
import heroStadiumImg from '../assets/images/hero_stadium_night_1798490978552.jpg';
import { BrandLogo } from './BrandLogo';
import {
  auth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from '../lib/firebase';

interface AuthGateProps {
  onGuestContinue: () => void;
  onNotice?: (message: string) => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({ onGuestContinue, onNotice }) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Sign-in popup was closed. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const cleanName = displayName.trim().slice(0, 24) || cleanEmail.split('@')[0];
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => undefined);
        await sendEmailVerification(cred.user).catch(() => undefined);
        onNotice?.('Account created! Check your email to verify your address and enable cloud saving.');
      } else {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/operation-not-allowed') {
        setError(
          'Email/Password sign-in is not enabled in the Firebase Console yet. Use Continue with Google, or enable Email/Password under Authentication → Sign-in method.'
        );
      } else if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setError('Invalid email or password.');
      } else if (code === 'auth/email-already-in-use') {
        setError('An account with this email already exists. Try signing in.');
      } else if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1116] text-white overflow-y-auto p-4">
      <img
        src={heroStadiumImg}
        alt=""
        referrerPolicy="no-referrer"
        className="fixed inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
      />
      <div className="fixed inset-0 bg-gradient-to-t from-[#0C1116] via-[#0C1116]/85 to-[#0C1116]/75 pointer-events-none" />

      <div className="relative w-full max-w-md bg-[#11161D]/95 backdrop-blur-md border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
        {/* Top brand bar */}
        <div className="px-6 pt-7 pb-5 text-center border-b border-white/10">
          <div className="flex justify-center mb-2">
            <BrandLogo className="w-60 sm:w-72" />
          </div>
          <h1 className="font-display font-extrabold text-3xl tracking-tight text-white">
            {mode === 'signin' ? 'Sign In to Play' : 'Create Your Account'}
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Save your Career, Tournament progress, trophies, stats, and settings automatically.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Primary Google Sign-In */}
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-bold text-sm flex items-center justify-center gap-2.5 transition cursor-pointer shadow"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="flex items-center gap-3 text-[11px] text-slate-500 uppercase tracking-wider">
            <span className="flex-1 h-px bg-white/10" />
            <span>or use email</span>
            <span className="flex-1 h-px bg-white/10" />
          </div>

          {/* Mode Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0B0F14] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'signin' ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                mode === 'signup' ? 'bg-[#1DB954] text-[#052E16]' : 'text-slate-400 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {mode === 'signup' && (
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={24}
                  placeholder="Player name"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 focus:border-[#1DB954] text-sm text-white outline-none"
                />
              </div>
            )}
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 focus:border-[#1DB954] text-sm text-white outline-none"
              />
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#0B0F14] border border-white/10 focus:border-[#1DB954] text-sm text-white outline-none"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 leading-relaxed">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 rounded-xl bg-[#1DB954] hover:bg-[#17A348] disabled:opacity-50 text-[#052E16] font-display font-bold text-lg tracking-wide flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {mode === 'signin' ? 'Log In' : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Guest option */}
          <div className="pt-4 border-t border-white/10 text-center space-y-2">
            <button
              type="button"
              onClick={onGuestContinue}
              className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <EyeOff className="w-3.5 h-3.5 text-amber-300" />
              Play as Guest
            </button>
            <p className="text-[11px] text-amber-300/80">
              Guest mode lets you play every mode right away, but progress and stats will not be saved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
