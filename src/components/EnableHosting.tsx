'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { errorMessage, requestJson } from '@/lib/client';

export default function EnableHosting({ onEnabled }: { onEnabled: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function enable() {
    setBusy(true); setError('');
    try {
      await requestJson('/api/auth/host', { method: 'POST' });
      onEnabled();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }
  return <div className="stack">
    <button className="button button-accent" disabled={busy} onClick={enable}>{busy ? 'Opening…' : 'Enable hosting'} <ArrowRight size={16} /></button>
    {error && <p role="alert" className="error-text">{error}</p>}
  </div>;
}
