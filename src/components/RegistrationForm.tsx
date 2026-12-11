'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Empty, EventBadge, EventCover, Loading } from './Interface';
import { EventFacts } from './EventDetail';
import { eventTypes, registrationOpen, signInPath, type EventDetails, type Registration } from '@/lib/events';
import { errorMessage, requestJson, useJson } from '@/lib/client';

export default function RegistrationForm({ slug, referral }: { slug: string; referral?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const { data, loading, error, reload } = useJson<EventDetails>('/api/events/by-slug/' + encodeURIComponent(slug));
  const eventPath = '/events/' + slug;
  const ownPath = eventPath + '/register' + (referral ? '?ref=' + encodeURIComponent(referral) : '');
  if (loading) return <div className="shell form-shell"><Loading label="Loading registration…" /></div>;
  if (!data) return <div className="shell form-shell"><Empty title={error?.status === 404 ? 'Registration unavailable' : 'Couldn’t load registration'} action={error?.status === 404
    ? <Link className="button button-secondary" href="/events">Browse events</Link>
    : <button className="button button-secondary" onClick={reload}>Try again</button>}>{error?.message}</Empty></div>;
  const { event, viewer, userRegistration } = data;

  async function register(form: FormEvent<HTMLFormElement>) {
    form.preventDefault();
    setBusy(true);
    setProblem('');
    const values = new FormData(form.currentTarget);
    const responses = Object.fromEntries(event.registrationForm.map((field, index) => [field.label, field.type === 'checkbox' ? values.has('question-' + index) : values.get('question-' + index)]));
    try {
      await requestJson<{ registration: Registration }>('/api/events/' + event._id + '/register', { method: 'POST', body: JSON.stringify({ responses, track: values.get('track'), ref: referral }) });
      router.push('/dashboard?registered=' + encodeURIComponent(slug));
      router.refresh();
    } catch (cause) {
      setProblem(errorMessage(cause));
      setBusy(false);
    }
  }

  return <div className="shell form-shell">
    <Link className="breadcrumb" href={eventPath}><ArrowLeft size={16} /> Back to event</Link>
    <div className="event-columns">
      <div>
        <div className="form-heading"><span className="eyebrow">{eventTypes[event.type]} registration</span><h1>{event.title}</h1><p>{event.requiresApproval ? 'Send your application to the organizer.' : 'Confirm your place and access your program from your dashboard.'}</p></div>
        {userRegistration ? <Empty title="You’ve already registered" action={<Link href="/dashboard" className="button button-primary">Open My Programs <ArrowRight size={16} /></Link>}>Your current registration is {userRegistration.status}.</Empty>
          : !registrationOpen(event) ? <Empty title="Registrations are closed" action={<Link className="button button-secondary" href={eventPath}>View event</Link>} />
            : !viewer ? <Empty title="Sign in to register" action={<Link className="button button-primary" href={signInPath(ownPath)}>Sign in <ArrowRight size={16} /></Link>}>Use your Strot account to register and track this event.</Empty>
              : <form className="panel form-panel" onSubmit={register}>
                <h2>Your registration</h2>
                <div className="two-fields">
                  <label className="field"><span>Name</span><input readOnly value={viewer.name} /></label>
                  <label className="field"><span>Email</span><input readOnly value={viewer.email} /></label>
                </div>
                {event.tracks && event.tracks.length > 0 && <label className="field"><span>Track</span><select required name="track" defaultValue=""><option value="" disabled>Choose a track</option>{event.tracks.map(track => <option key={track.name}>{track.name}</option>)}</select></label>}
                {event.registrationForm.map((field, index) => <label className={field.type === 'checkbox' ? 'check-field' : 'field'} key={field.label}>
                  {field.type === 'checkbox' ? <><input required={field.required} name={'question-' + index} type="checkbox" /><span>{field.label}</span></>
                    : <><span>{field.label}{!field.required && <small> (optional)</small>}</span>{field.type === 'textarea'
                      ? <textarea required={field.required} maxLength={4000} name={'question-' + index} />
                      : <input required={field.required} maxLength={4000} name={'question-' + index} type={field.type} />}</>}
                </label>)}
                {problem && <p className="error-text" role="alert">{problem}</p>}
                <button className="button button-accent" disabled={busy}>{busy ? 'Submitting…' : event.requiresApproval ? 'Submit application' : 'Confirm registration'} <ArrowRight size={16} /></button>
              </form>}
      </div>
      <aside className="event-side"><EventCover event={event} className="event-feature" /><div className="panel side-panel"><EventBadge event={event} /><EventFacts event={event} /></div></aside>
    </div>
  </div>;
}
