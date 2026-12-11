'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, ChevronRight, Clock3, Copy, MapPin, Share2, Ticket, Trophy, UsersRound } from 'lucide-react';
import { Empty, EventBadge, EventCover, Loading } from './Interface';
import { dateLabel, eventDates, eventPhase, eventSummary, eventTypes, isCompetition, isPublicEvent, registrationOpen, safeUrl, submissionOpen, type EventDetails, type EventSummary, type Round, type Submission } from '@/lib/events';
import { errorMessage, requestJson, useJson } from '@/lib/client';

function calendarLink(title: string, start: string, end: string, location: string, description = '') {
  const toCalendarDate = (value: string) => new Date(value).toISOString().replace(/[-:]|\.\d+/g, '');
  const query = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: toCalendarDate(start) + '/' + toCalendarDate(end), location, details: description });
  return 'https://calendar.google.com/calendar/render?' + query;
}

function Countdown({ target, now }: { target: string; now: number }) {
  const seconds = Math.max(0, Math.floor((Date.parse(target) - now) / 1000));
  const values = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return <div className="countdown" aria-label="Time remaining">
    {['days', 'hrs', 'min', 'sec'].map((unit, index) => <div key={unit}><strong>{String(values[index]).padStart(2, '0')}</strong><span>{unit}</span></div>)}
  </div>;
}

function Fact({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return <div>{icon}<dt>{label}</dt><dd>{children}</dd></div>;
}

export function EventFacts({ event }: { event: EventSummary }) {
  return <dl className="fact-list">
    <Fact icon={<CalendarDays size={15} />} label="Runs from">{eventDates(event)}</Fact>
    <Fact icon={<MapPin size={15} />} label="Happening">{event.isOnline ? 'Online' : event.location}</Fact>
    <Fact icon={<UsersRound size={15} />} label="Entry">{isCompetition(event.type) && (event.teamSize ?? 4) > 1 ? 'Teams of 1–' + (event.teamSize ?? 4) : 'Individual'}</Fact>
    {event.prizes && <Fact icon={<Trophy size={15} />} label="Prizes">{event.prizes}</Fact>}
    <Fact icon={<Ticket size={15} />} label="Registered">{event.registrationCount ?? 0}{event.capacity ? ' / ' + event.capacity : ''}</Fact>
  </dl>;
}

function Description({ text }: { text: string }) {
  return <div className="prose">{text.split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => paragraph.startsWith('#')
    ? <h3 key={index}>{paragraph.replace(/^#+\s*/, '')}</h3>
    : <p key={index}>{paragraph.split(/(\*\*.+?\*\*)/g).map((part, number) => part.startsWith('**') && part.endsWith('**') ? <strong key={number}>{part.slice(2, -2)}</strong> : part)}</p>)}</div>;
}

function Schedule({ event, rounds, now }: { event: EventSummary; rounds: Round[]; now: number }) {
  const next = rounds.find(round => Date.parse(round.deadline) > now);
  return <section id="schedule" className="event-section">
    <p className="eyebrow">Timeline</p><h2>Schedule</h2>
    {rounds.map(round => {
      const date = new Date(round.deadline);
      const start = round.opensAt || new Date(date.getTime() - 30 * 60 * 1000).toISOString();
      return <div key={round.id} className="schedule-item">
        <time dateTime={round.deadline}><strong>{date.getDate()}</strong>{date.toLocaleString('en', { month: 'short' })}</time>
        <div>
          <div className="actions"><h3>{round.name}</h3>{next?.id === round.id && <span className="status status-live">Up next</span>}</div>
          {round.description && <p className="muted">{round.description}</p>}
          <p className="small muted">{round.opensAt && dateLabel(round.opensAt, true) + ' – '}{dateLabel(round.deadline, true)}</p>
          <div className="actions">
            {round.acceptsSubmissions !== false && <span className="status">{submissionOpen(round, now) ? 'Submissions open' : Date.parse(round.deadline) <= now ? 'Submission window closed' : 'Submission window'}</span>}
            <a className="button button-secondary button-small" href={calendarLink(event.title + ' • ' + round.name, start, round.deadline, event.location, round.description)} target="_blank" rel="noreferrer"><CalendarDays size={14} /> Add to calendar</a>
          </div>
        </div>
      </div>;
    })}
  </section>;
}

function ProjectLinks({ submission }: { submission: Submission }) {
  const repository = safeUrl(submission.githubUrl);
  const demo = safeUrl(submission.demoUrl);
  return <div className="actions">
    {repository && <a className="button button-secondary button-small" href={repository} target="_blank" rel="noreferrer">Repository</a>}
    {demo && <a className="button button-secondary button-small" href={demo} target="_blank" rel="noreferrer">Demo</a>}
  </div>;
}

function ParticipantTools({ details, now, onUpdate }: { details: EventDetails; now: number; onUpdate: () => void }) {
  const { event, userRegistration, userTeam, ownSubmissions } = details;
  const available = event.rounds.filter(round => submissionOpen(round, now) && eventPhase(event, now) !== 'past');
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const selectedRound = available.find(round => round.id === selected) || available[0];
  const previous = ownSubmissions.find(item => item.roundId === selectedRound?.id);
  const base = '/api/events/' + event._id;

  async function submit(eventForm: FormEvent<HTMLFormElement>, route: string, extras: Record<string, string> = {}) {
    eventForm.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      await requestJson(base + route, { method: 'POST', body: JSON.stringify({ ...Object.fromEntries(new FormData(eventForm.currentTarget)), ...extras }) });
      onUpdate();
      setMessage(route === '/submit' ? 'Project saved.' : 'Team updated.');
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setMessage('Team code copied.');
    } catch {
      setError('Select the team code to copy it.');
    }
  }

  if (!userRegistration || userRegistration.status !== 'approved' || !isCompetition(event.type)) return null;
  return <section id="participation" className="event-section">
    <p className="eyebrow">Your program</p><h2>Team and submissions</h2>
    {userTeam ? <div className="panel simple-card stack">
      <div className="split"><h3>{userTeam.name}</h3><span className="status">{userTeam.members.length} members</span></div>
      <p>{userTeam.members.map(member => member.name).join(', ')}</p>
      <div className="actions">
        <code className="pass-code">{userTeam.inviteCode || userTeam._id}</code>
        <button className="button button-secondary button-small" onClick={() => copyCode(userTeam.inviteCode || userTeam._id)}><Copy size={14} /> Copy invite code</button>
      </div>
    </div> : eventPhase(event, now) !== 'past' && <div className="two-fields">
      <form className="panel form-panel" onSubmit={form => submit(form, '/team', { action: 'create' })}>
        <h3>Create a team</h3><label className="field"><span>Team name</span><input name="teamName" maxLength={80} required /></label>
        <button className="button button-primary" disabled={busy}>Create team</button>
      </form>
      {(event.teamSize ?? 4) > 1 && <form className="panel form-panel" onSubmit={form => submit(form, '/team', { action: 'join' })}>
        <h3>Join a team</h3><label className="field"><span>Invite code</span><input name="teamId" maxLength={24} required /></label>
        <button className="button button-secondary" disabled={busy}>Join team</button>
      </form>}
    </div>}
    {userTeam && selectedRound && <form key={selectedRound.id} className="panel form-panel" onSubmit={form => submit(form, '/submit', { roundId: selectedRound.id })}>
      <h3>{previous ? 'Edit submission' : 'Submit your project'}</h3>
      <label className="field"><span>Round</span><select value={selectedRound.id} onChange={change => setSelected(change.target.value)}>{available.map(round => <option key={round.id} value={round.id}>{round.name}</option>)}</select></label>
      <div className="two-fields">
        <label className="field"><span>Repository URL</span><input name="githubUrl" type="url" placeholder="https://github.com/…" defaultValue={previous?.githubUrl} /></label>
        <label className="field"><span>Demo URL</span><input name="demoUrl" type="url" placeholder="https://…" defaultValue={previous?.demoUrl} /></label>
      </div>
      <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save submission'}</button>
    </form>}
    {ownSubmissions.map(item => <div key={item._id} className="panel submission-card"><div className="split"><strong>{event.rounds.find(round => round.id === item.roundId)?.name || 'Submission'}</strong>{typeof item.score === 'number' && <span className="status">{item.score} / 100</span>}</div><ProjectLinks submission={item} />{item.feedback && <p className="muted">{item.feedback}</p>}</div>)}
    {error && <p className="error-text" role="alert">{error}</p>}
    {message && <p className="success-text" role="status">{message}</p>}
  </section>;
}

export default function EventDetail({ slug, referral }: { slug: string; referral?: string }) {
  const [now, setNow] = useState(() => Date.now());
  const [copyMessage, setCopyMessage] = useState('');
  const query = new URLSearchParams({ visit: '1', ...(referral && { ref: referral }) });
  const { data, error, loading, reload } = useJson<EventDetails>('/api/events/by-slug/' + encodeURIComponent(slug) + '?' + query);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const loadedEvent = data?.event._id;
  useEffect(() => {
    if (loadedEvent && window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, [loadedEvent]);
  if (loading) return <div className="shell event-layout"><Loading label="Loading event…" /></div>;
  if (!data) return <div className="shell event-layout"><Empty title={error?.status === 404 ? 'Event unavailable' : 'Couldn’t load this event'} action={error?.status === 404
    ? <Link className="button button-secondary" href="/events">Browse events</Link>
    : <button className="button button-secondary" onClick={reload}>Try again</button>}>{error?.message}</Empty></div>;

  const { event, userRegistration, submissions, announcements, canManage } = data;
  const phase = eventPhase(event, now);
  const open = registrationOpen(event, now);
  const deadline = event.registrationDeadline;
  const useRegistrationTimer = open && deadline && Date.parse(deadline) < Date.parse(event.startDate);
  const target = phase === 'live' ? event.endDate : useRegistrationTimer ? deadline : event.startDate;
  const sections = [
    ['overview', 'About'],
    ...(event.rounds.length ? [['schedule', 'Schedule']] : []),
    ...(event.tracks?.length ? [['tracks', 'Tracks']] : []),
    ...(userRegistration?.status === 'approved' && isCompetition(event.type) ? [['participation', 'Your team']] : []),
    ...(announcements.length ? [['announcements', 'Updates']] : []),
    ...(submissions.length || event.resultsPublishedAt ? [['results', 'Results']] : []),
  ];
  const rounds = [...event.rounds].sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline));
  const path = '/events/' + slug;
  const registerPath = path + '/register' + (referral ? '?ref=' + encodeURIComponent(referral) : '');

  async function share() {
    const link = new URL(path + window.location.search, window.location.origin).href;
    try {
      if (navigator.share) await navigator.share({ title: event.title, url: link });
      else { await navigator.clipboard.writeText(link); setCopyMessage('Link copied.'); }
    } catch {
      setCopyMessage('');
    }
  }

  return <div className="shell event-layout">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href={phase === 'past' ? '/archive' : '/events'}>{phase === 'past' ? 'Archive' : 'Events'}</Link><ChevronRight size={14} /><span>{event.title}</span></nav>
    {!isPublicEvent(event.status) && <div className="banner-note"><span>Private preview · {event.status === 'review' ? 'Awaiting review' : 'Draft'}</span>{canManage && <Link className="text-link" href={'/organizer?event=' + event._id}>Back to organizer console</Link>}</div>}
    <div className="event-columns">
      <article className="event-article">
        <EventCover event={event} className="event-feature" eager />
        <header className="event-title">
          <div className="actions"><EventBadge event={event} /><span className="status">{eventTypes[event.type]}</span></div>
          <h1>{event.title}</h1>
          <p className="summary">{eventSummary(event)}</p>
          <div className="split">
            <p className="small muted">Organized by {event.organizationId ? <Link className="text-link" href={'/calendars/' + event.organizationId.slug}>{event.organizationId.name}</Link> : event.organizerId?.name || 'Strot community'}</p>
            {isPublicEvent(event.status) && <button className="button button-secondary button-small" onClick={share}><Share2 size={15} /> Share</button>}
          </div>
          {copyMessage && <p className="success-text" role="status">{copyMessage}</p>}
        </header>
        <div className="event-main-content">
          <nav aria-label="Program sections" className="section-nav">{sections.map(([id, name]) => <a key={id} href={'#' + id}>{name}</a>)}</nav>
          <section id="overview" className="event-section"><p className="eyebrow">Overview</p><h2>About</h2><Description text={event.description} /></section>
          {rounds.length > 0 && <Schedule event={event} rounds={rounds} now={now} />}
          {event.tracks && event.tracks.length > 0 && <section id="tracks" className="event-section"><p className="eyebrow">Tracks</p><h2>What to build</h2>{event.tracks.map(track => <div className="panel simple-card" key={track.name}><h3>{track.name}</h3>{track.description && <p>{track.description}</p>}</div>)}</section>}
          <ParticipantTools details={data} now={now} onUpdate={reload} />
          {announcements.length > 0 && <section id="announcements" className="event-section"><h2>Updates</h2>{announcements.map(item => <article className="panel simple-card" key={item._id}><span className="small muted">{dateLabel(item.createdAt, true)}</span><h3>{item.title}</h3><p>{item.content}</p></article>)}</section>}
          {(submissions.length > 0 || event.resultsPublishedAt) && <section id="results" className="event-section"><p className="eyebrow">Results</p><h2>Project showcase</h2>{submissions.length ? submissions.map(item => <article className="panel submission-card" key={item._id}>
            <div className="split"><h3>{item.teamId?.name || 'Team project'}</h3>{event.winnerIds?.includes(item._id) ? <span className="status status-live"><Trophy size={13} /> Winner</span> : typeof item.score === 'number' && <span className="status">{item.score} / 100</span>}</div><ProjectLinks submission={item} />
          </article>) : <p className="muted">The event results have been published.</p>}</section>}
        </div>
      </article>

      <aside className="event-side">
        <div className="panel side-panel">
          <div className="actions small"><EventBadge event={event} /><span className="muted">{event.isOnline ? 'Online' : 'In person'}</span></div>
          {(phase === 'live' || phase === 'upcoming') && <>
            <p className="small muted">{phase === 'live' ? 'Ends in' : useRegistrationTimer ? 'Registration closes in' : 'Starts in'}</p>
            <Countdown target={target} now={now} />
          </>}
          <EventFacts event={event} />
          {userRegistration ? <Link href="/dashboard" className="button button-accent button-block">Open My Programs <ArrowRight size={16} /></Link>
            : open ? <Link href={registerPath} className="button button-accent button-block">{event.requiresApproval ? 'Apply to attend' : 'Register now'} <ArrowRight size={16} /></Link>
              : <button className="button button-quiet button-block" disabled>{phase === 'past' ? 'Event ended' : isPublicEvent(event.status) ? 'Registrations closed' : 'Registration opens after publication'}</button>}
          {deadline && open && <p className="small muted actions"><Clock3 size={14} /> Closes {dateLabel(deadline, true)}</p>}
          {(phase === 'live' || phase === 'upcoming') && <a className="button button-secondary button-block" href={calendarLink(event.title, event.startDate, event.endDate, event.location)} target="_blank" rel="noreferrer"><CalendarDays size={16} /> Add to calendar</a>}
        </div>
        {event.organizationId && <Link className="panel side-panel" href={'/calendars/' + event.organizationId.slug}><p className="eyebrow">Community calendar</p><h2>{event.organizationId.name}</h2><span className="small muted actions">Browse events <ArrowRight size={15} /></span></Link>}
      </aside>
    </div>
  </div>;
}
