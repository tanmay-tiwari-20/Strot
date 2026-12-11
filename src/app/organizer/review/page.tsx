'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Empty, Loading } from '@/components/Interface';
import { errorMessage, requestJson, useJson } from '@/lib/client';
import { dateLabel, signInPath, type EventSummary } from '@/lib/events';

export default function ReviewQueue() {
  const { data, error, loading, reload } = useJson<{ events: EventSummary[] }>('/api/events/review');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [message, setMessage] = useState('');

  async function review(formEvent: FormEvent<HTMLFormElement>, event: EventSummary) {
    formEvent.preventDefault();
    setBusy(true); setProblem(''); setMessage('');
    const button = (formEvent.nativeEvent as SubmitEvent).submitter;
    const action = button instanceof HTMLButtonElement ? button.value : '';
    if (!['approve', 'return'].includes(action)) { setBusy(false); return; }
    try {
      await requestJson('/api/events/' + event._id + '/manage', { method: 'PATCH', body: JSON.stringify({ action, note: new FormData(formEvent.currentTarget).get('note') }) });
      setMessage(action === 'approve' ? 'Event approved and published.' : 'Draft returned to the organizer.');
      reload();
    } catch (cause) {
      setProblem(errorMessage(cause));
    } finally { setBusy(false); }
  }

  return <div className="shell console">
    <Link className="breadcrumb" href="/organizer"><ArrowLeft size={16} /> Back to organizer console</Link>
    <div className="console-heading"><p className="eyebrow">Publishing</p><h1>Review queue</h1><p className="muted">Preview drafts before listing them in the event directory.</p></div>
    <div className="stack">
      {problem && <p role="alert" className="error-text">{problem}</p>}
      {message && <p role="status" className="success-text">{message}</p>}
      {loading ? <Loading label="Loading the review queue…" /> : error ? <Empty title="Review queue unavailable" action={error.status === 401 ? <Link className="button button-primary" href={signInPath('/organizer/review')}>Sign in</Link> : null}>{error.message}</Empty> :
        data?.events.length ? data.events.map(event => <form key={event._id} className="panel form-panel" onSubmit={form => review(form, event)}>
          <div className="split"><div><h3>{event.title}</h3><p className="muted small">{event.organizerId?.name} · {dateLabel(event.startDate, true)}</p></div><Link className="button button-secondary button-small" href={'/events/' + event.slug}>Private preview <ExternalLink size={15} /></Link></div>
          <label className="field"><span>Reviewer note</span><textarea name="note" maxLength={1500} placeholder="Required when returning a draft" /></label>
          <div className="actions"><button className="button button-accent" value="approve" disabled={busy}>Approve and publish</button><button className="button button-secondary" value="return" disabled={busy}>Return for edits</button></div>
        </form>) : <Empty title="No drafts to review">Submitted events appear here.</Empty>}
    </div>
  </div>;
}
