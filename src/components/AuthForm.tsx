'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { EventCover } from './Interface';
import { errorMessage, requestJson } from '@/lib/client';

export default function AuthForm({ signup = false, destination }: { signup?: boolean; destination?: string }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const query = destination ? '?redirect=' + encodeURIComponent(destination) : '';

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(''); setBusy(true);
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const data = await requestJson<{ user: { role: 'organizer' | 'user' } }>(signup ? '/api/auth/signup' : '/api/auth/login', {
        method: 'POST', body: JSON.stringify({ ...values, ...(signup && { role: 'user' }) }),
      });
      window.location.assign(destination || (data.user.role === 'organizer' ? '/organizer' : '/dashboard'));
    } catch (cause) {
      setError(errorMessage(cause)); setBusy(false);
    }
  }

  return <div className="shell panel auth-shell">
    <aside className="auth-art">
      <EventCover event={{ type: 'meetup', title: 'Strot community' }} />
      <p className="eyebrow">Build with your community</p>
      <h2>Make something<br /> worth sharing.</h2>
      <p>One account for the events you join, the teams you build with, and the programs you host.</p>
    </aside>
    <div className="auth-form">
      <Link className="breadcrumb" href="/events"><ArrowLeft size={15} /> Back to events</Link>
      <div className="form-heading">
        <h1>{signup ? 'Create your account' : 'Sign in to Strot'}</h1>
        <p>{signup ? 'Find your next event and meet the people building it.' : 'Pick up where you left off.'}</p>
        <nav className="auth-tabs" aria-label="Account">
          <Link href={'/login' + query} aria-current={signup ? undefined : 'page'}>Sign in</Link>
          <Link href={'/signup' + query} aria-current={signup ? 'page' : undefined}>Create account</Link>
        </nav>
      </div>
      <form className="form-stack" onSubmit={authenticate}>
        {signup && <label className="field"><span>Name</span><input required name="name" autoComplete="name" maxLength={80} /></label>}
        <label className="field"><span>Email</span><input type="email" required name="email" autoComplete="email" placeholder="you@example.com" maxLength={254} /></label>
        <div className="field">
          <label htmlFor="auth-password">Password</label>
          <div className="actions" style={{ flexWrap: 'nowrap' }}>
            <input id="auth-password" type={show ? 'text' : 'password'} required name="password" minLength={signup ? 6 : undefined} maxLength={72} autoComplete={signup ? 'new-password' : 'current-password'} />
            <button className="icon-button" type="button" onClick={() => setShow(value => !value)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
          </div>
        </div>
        {error && <p role="alert" className="error-text">{error}</p>}
        <button type="submit" className="button button-accent button-block" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={16} /></button>
      </form>
    </div>
  </div>;
}
