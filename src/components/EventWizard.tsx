'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { Empty, EventCover, Loading } from './Interface';
import EnableHosting from './EnableHosting';
import type { ConsoleData } from './OrganizerTypes';
import { errorMessage, requestJson, useJson } from '@/lib/client';
import { dateLabel, eventTypes, isCompetition, signInPath, type Calendar, type EventSummary, type EventType, type RegistrationField, type Round } from '@/lib/events';

const steps = ['Basics', 'Dates and entry', 'Event page', 'Registration and schedule', 'Preview'];

type Draft = {
  title: string;
  type: EventType;
  organizationId: string;
  description: string;
  summary: string;
  banner: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  location: string;
  isOnline: boolean;
  requiresApproval: boolean;
  capacity: number;
  teamSize: number;
  tracksText: string;
  prizes: string;
};

function localDate(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Wizard({ existing, calendars }: { existing?: EventSummary; calendars: Calendar[] }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<RegistrationField[]>(existing?.registrationForm ?? []);
  const [rounds, setRounds] = useState<Round[]>(() => (existing?.rounds ?? []).map(round => ({ ...round, deadline: localDate(round.deadline), opensAt: localDate(round.opensAt) })));
  const [draft, setDraft] = useState<Draft>(() => ({
    title: existing?.title ?? '',
    type: existing?.type ?? 'hackathon',
    organizationId: existing?.organizationId?._id ?? '',
    description: existing?.description ?? '',
    summary: existing?.summary ?? '',
    banner: existing?.banner ?? '',
    startDate: localDate(existing?.startDate),
    endDate: localDate(existing?.endDate),
    registrationDeadline: localDate(existing?.registrationDeadline),
    location: existing?.location ?? '',
    isOnline: existing?.isOnline ?? false,
    requiresApproval: existing?.requiresApproval ?? false,
    capacity: existing?.capacity ?? 100,
    teamSize: existing?.teamSize ?? 4,
    tracksText: existing?.tracks?.map(track => track.name + (track.description ? ' | ' + track.description : '')).join('\n') ?? '',
    prizes: existing?.prizes ?? '',
  }));
  const competition = isCompetition(draft.type);
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft(previous => ({ ...previous, [key]: value }));
  const changeField = (index: number, change: Partial<RegistrationField>) => setFields(previous => previous.map((field, position) => position === index ? { ...field, ...change } : field));
  const changeRound = (id: string, change: Partial<Round>) => setRounds(previous => previous.map(round => round.id === id ? { ...round, ...change } : round));

  async function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (step === 1 && (draft.endDate <= draft.startDate || (draft.registrationDeadline && draft.registrationDeadline > draft.endDate))) {
      setError('Check that the event ends after it starts and registration closes by the event end.');
      return;
    }
    if (step < steps.length - 1) { setStep(step + 1); return; }
    setBusy(true);
    try {
      const asIso = (value?: string) => value ? new Date(value).toISOString() : undefined;
      const tracks = draft.tracksText.split('\n').map(line => {
        const [name, ...description] = line.split('|');
        return { name: name.trim(), description: description.join('|').trim() };
      }).filter(track => track.name);
      const body = {
        ...draft,
        startDate: asIso(draft.startDate), endDate: asIso(draft.endDate), registrationDeadline: asIso(draft.registrationDeadline),
        registrationForm: fields, rounds: rounds.map(round => ({ ...round, deadline: asIso(round.deadline), opensAt: asIso(round.opensAt), acceptsSubmissions: competition && round.acceptsSubmissions !== false })),
        tracks,
        ...(existing && { action: 'save' }),
      };
      const { event: saved } = await requestJson<{ event: EventSummary }>(existing ? '/api/events/' + existing._id + '/manage' : '/api/events', {
        method: existing ? 'PATCH' : 'POST', body: JSON.stringify(body),
      });
      router.push('/organizer?event=' + saved._id);
      router.refresh();
    } catch (cause) {
      setError(errorMessage(cause)); setBusy(false);
    }
  }

  function addRound() {
    setRounds(previous => [...previous, { id: crypto.randomUUID(), name: '', description: '', deadline: draft.endDate, acceptsSubmissions: competition }]);
  }

  return <div className="narrow form-shell">
    <Link href="/organizer" className="breadcrumb"><ArrowLeft size={16} /> Back to organizer console</Link>
    <div className="form-heading">
      <span className="eyebrow">Organizer console</span><h1>{existing ? 'Edit your event draft' : 'Create your event'}</h1>
      <p>Build your page in private, then preview and submit it for review.</p>
      <ol className="wizard-steps">{steps.map((name, index) => <li key={name} aria-current={step === index ? 'step' : undefined}>{name}</li>)}</ol>
    </div>
    <form className="panel form-panel" onSubmit={advance}>
      <h2>{steps[step]}</h2>
      {step === 0 && <>
        <label className="field"><span>Event name</span><input required maxLength={120} value={draft.title} onChange={event => update('title', event.target.value)} /></label>
        <div className="two-fields">
          <label className="field"><span>Event type</span><select value={draft.type} onChange={event => update('type', event.target.value as EventType)}>{Object.entries(eventTypes).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></label>
          <label className="field"><span>Community calendar</span><select value={draft.organizationId} onChange={event => update('organizationId', event.target.value)}><option value="">Standalone event</option>{calendars.map(calendar => <option key={calendar._id} value={calendar._id}>{calendar.name}</option>)}</select></label>
        </div>
        <label className="field"><span>Short summary <small>(optional)</small></span><input value={draft.summary} onChange={event => update('summary', event.target.value)} maxLength={220} /></label>
      </>}
      {step === 1 && <>
        <div className="two-fields">
          <label className="field"><span>Starts</span><input type="datetime-local" required value={draft.startDate} onChange={event => update('startDate', event.target.value)} /></label>
          <label className="field"><span>Ends</span><input type="datetime-local" required min={draft.startDate} value={draft.endDate} onChange={event => update('endDate', event.target.value)} /></label>
        </div>
        <div className="two-fields">
          <label className="field"><span>Registration closes <small>(optional)</small></span><input type="datetime-local" max={draft.endDate} value={draft.registrationDeadline} onChange={event => update('registrationDeadline', event.target.value)} /></label>
          <label className="field"><span>Capacity</span><input type="number" required min={1} max={100000} value={draft.capacity} onChange={event => update('capacity', event.target.valueAsNumber)} /></label>
        </div>
        <div className="two-fields">
          <label className="field"><span>Format</span><select value={draft.isOnline ? 'online' : 'in-person'} onChange={event => update('isOnline', event.target.value === 'online')}><option value="in-person">In person</option><option value="online">Online</option></select></label>
          <label className="field"><span>{draft.isOnline ? 'Online location (optional)' : 'Venue and city'}</span><input required={!draft.isOnline} maxLength={250} value={draft.location} onChange={event => update('location', event.target.value)} /></label>
        </div>
        {competition && <label className="field"><span>Maximum team size</span><input type="number" required min={1} max={20} value={draft.teamSize} onChange={event => update('teamSize', event.target.valueAsNumber)} /></label>}
        <label className="check-field"><input type="checkbox" checked={draft.requiresApproval} onChange={event => update('requiresApproval', event.target.checked)} /><span>Review each registration before confirming it</span></label>
      </>}
      {step === 2 && <>
        <label className="field"><span>Cover image URL <small>(optional)</small></span><input type="url" value={draft.banner} onChange={event => update('banner', event.target.value)} placeholder="https://…" /></label>
        <label className="field"><span>About the event</span><textarea required maxLength={20000} rows={6} value={draft.description} onChange={event => update('description', event.target.value)} placeholder="Explain the format, who can take part, and any event rules." /></label>
        {competition && <>
          <label className="field"><span>Tracks <small>(optional)</small></span><textarea value={draft.tracksText} onChange={event => update('tracksText', event.target.value)} placeholder="Open track | Build on any topic" /><small>One track per line. Add a description after a vertical bar.</small></label>
          <label className="field"><span>Prizes <small>(optional)</small></span><input value={draft.prizes} maxLength={1500} onChange={event => update('prizes', event.target.value)} /></label>
        </>}
      </>}
      {step === 3 && <>
        <div className="split"><h3>Registration questions</h3><button className="button button-secondary button-small" type="button" disabled={fields.length >= 20} onClick={() => setFields(previous => [...previous, { label: '', type: 'text', required: false }])}><Plus size={15} /> Add question</button></div>
        {fields.map((field, index) => <div className="panel simple-card form-stack" key={index}>
          <div className="two-fields">
            <label className="field"><span>Question</span><input required value={field.label} maxLength={120} onChange={event => changeField(index, { label: event.target.value })} /></label>
            <label className="field"><span>Answer type</span><select value={field.type} onChange={event => changeField(index, { type: event.target.value as RegistrationField['type'] })}><option value="text">Short text</option><option value="textarea">Long text</option><option value="checkbox">Checkbox</option><option value="url">URL</option></select></label>
          </div>
          <div className="split"><label className="check-field"><input type="checkbox" checked={field.required} onChange={event => changeField(index, { required: event.target.checked })} /> Required</label><button type="button" className="icon-button" aria-label={'Remove question ' + (index + 1)} onClick={() => setFields(previous => previous.filter((_, position) => position !== index))}><Trash2 size={16} /></button></div>
        </div>)}
        <div className="split"><h3>Program schedule</h3><button className="button button-secondary button-small" type="button" disabled={rounds.length >= 20} onClick={addRound}><Plus size={15} /> Add schedule item</button></div>
        {rounds.map((round, index) => <div className="panel simple-card form-stack" key={round.id}>
          <label className="field"><span>Round or session name</span><input required maxLength={120} value={round.name} onChange={event => changeRound(round.id, { name: event.target.value })} /></label>
          <label className="field"><span>Description <small>(optional)</small></span><textarea value={round.description} maxLength={1600} onChange={event => changeRound(round.id, { description: event.target.value })} /></label>
          <div className="two-fields">
            <label className="field"><span>Opens <small>(optional)</small></span><input type="datetime-local" max={round.deadline} value={round.opensAt ?? ''} onChange={event => changeRound(round.id, { opensAt: event.target.value })} /></label>
            <label className="field"><span>Ends or due</span><input type="datetime-local" required min={draft.startDate} max={draft.endDate} value={round.deadline} onChange={event => changeRound(round.id, { deadline: event.target.value })} /></label>
          </div>
          <div className="split">
            {competition ? <label className="check-field"><input type="checkbox" checked={round.acceptsSubmissions !== false} onChange={event => changeRound(round.id, { acceptsSubmissions: event.target.checked })} /> Accepts project submissions</label> : <span />}
            <button type="button" className="icon-button" aria-label={'Remove schedule item ' + (index + 1)} onClick={() => setRounds(previous => previous.filter(item => item.id !== round.id))}><Trash2 size={16} /></button>
          </div>
        </div>)}
      </>}
      {step === 4 && <>
        <EventCover className="event-feature" event={{ title: draft.title, banner: draft.banner, type: draft.type }} />
        <div className="stack"><span className="status">{eventTypes[draft.type]}</span><h3>{draft.title}</h3><p className="muted">{draft.summary || draft.description.slice(0, 220)}</p></div>
        <dl className="detail-list">
          <div><dt>Dates</dt><dd>{dateLabel(draft.startDate, true)} – {dateLabel(draft.endDate, true)}</dd></div>
          <div><dt>Location</dt><dd>{draft.isOnline ? draft.location || 'Online' : draft.location}</dd></div>
          <div><dt>Registration</dt><dd>{draft.capacity} places · {draft.requiresApproval ? 'Manual approval' : 'Automatic confirmation'}</dd></div>
          <div><dt>Schedule and questions</dt><dd>{rounds.length} schedule items · {fields.length} custom questions</dd></div>
        </dl>
      </>}
      {error && <p className="error-text" role="alert">{error}</p>}
      <div className="split">
        {step > 0 ? <button type="button" className="button button-secondary" disabled={busy} onClick={() => { setError(''); setStep(step - 1); }}><ArrowLeft size={16} /> Back</button> : <span />}
        <button type="submit" className="button button-accent" disabled={busy}>{busy ? 'Saving…' : step < steps.length - 1 ? 'Continue' : 'Save private draft'} <ArrowRight size={16} /></button>
      </div>
    </form>
  </div>;
}

export default function EventWizard({ eventId }: { eventId?: string }) {
  const { data, error, loading, reload } = useJson<ConsoleData>('/api/dashboard');
  const path = '/organizer/new' + (eventId ? '?edit=' + encodeURIComponent(eventId) : '');
  if (loading) return <div className="narrow form-shell"><Loading label="Opening event setup…" /></div>;
  if (!data) return <div className="narrow form-shell"><Empty title={error?.status === 403 ? 'Start hosting on Strot' : error?.status === 401 ? 'Sign in to host' : 'Couldn’t open event setup'}
    action={error?.status === 403 ? <EnableHosting onEnabled={reload} /> : error?.status === 401 ? <Link className="button button-primary" href={signInPath(path)}>Sign in</Link> : <button className="button button-secondary" onClick={reload}>Try again</button>}>{error?.status === 403 ? 'Create drafts and run events with your existing Strot account.' : error?.message}</Empty></div>;
  const existing = data.events.find(event => event._id === eventId);
  if (eventId && (!existing || existing.status !== 'draft')) return <div className="narrow form-shell"><Empty title="Draft unavailable" action={<Link href="/organizer" className="button button-secondary">Organizer console</Link>}>Select an editable draft in your console.</Empty></div>;
  return <Wizard key={existing?._id ?? 'new'} existing={existing} calendars={data.orgs} />;
}
