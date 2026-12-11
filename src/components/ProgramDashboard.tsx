'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, Check, Megaphone, Ticket, Trophy, UsersRound } from 'lucide-react';
import { Empty, EventBadge, EventCover, Loading } from './Interface';
import { dateLabel, eventDates, eventPhase, isCompetition, signInPath, type Announcement, type EventSummary, type Registration, type Submission, type Team } from '@/lib/events';
import { useJson } from '@/lib/client';

type Program = { event: EventSummary; registration: Registration; team?: Team; submissions: Submission[]; announcements: Announcement[] };
type Programs = { name: string; organizer: boolean; programs: Program[]; notifications: { _id: string; title: string; message: string; createdAt: string }[] };
const labels = { pending: 'Awaiting approval', approved: 'Registered', rejected: 'Not accepted' };

function ProgramCard({ program, now }: { program: Program; now: number }) {
  const { event, registration, team, submissions, announcements } = program;
  const path = '/events/' + event.slug;
  const next = [...event.rounds].sort((a, b) => Date.parse(a.deadline) - Date.parse(b.deadline)).find(round => Date.parse(round.deadline) > now);
  const ended = eventPhase(event, now) === 'past';
  const winners = submissions.filter(item => event.winnerIds?.includes(item._id));
  return <article className="panel program-card">
    <Link href={path} aria-label={'View ' + event.title}><EventCover event={event} /></Link>
    <div className="program-content">
      <div className="split"><span className={'status status-' + registration.status}>{labels[registration.status]}</span><EventBadge event={event} /></div>
      <div><h3><Link href={path}>{event.title}</Link></h3><p className="muted small">{eventDates(event)} · {event.isOnline ? 'Online' : event.location}</p></div>
      {registration.track && <p className="muted small">Track · {registration.track}</p>}
      {registration.status === 'approved' && <>
        {next && !ended && <div className="program-row"><h4 className="actions"><CalendarClock size={16} /> Next on the schedule</h4><p>{next.name} <span className="muted small">· {dateLabel(next.deadline, true)}</span></p></div>}
        {isCompetition(event.type) && <div className="program-row"><h4 className="actions"><UsersRound size={16} /> Your team</h4>
          {team ? <p>{team.name} <span className="muted small">· {team.members.length} {team.members.length === 1 ? 'member' : 'members'}</span></p> :
            !ended && <Link className="text-link small" href={path + '#participation'}>Create or join a team</Link>}
          {submissions.length > 0 && <p className="muted small">{submissions.length} {submissions.length === 1 ? 'submission' : 'submissions'} saved</p>}
          {submissions.some(item => typeof item.score === 'number') && <ul className="stack small">{submissions.filter(item => typeof item.score === 'number').map(item => <li key={item._id}>{event.rounds.find(round => round.id === item.roundId)?.name ?? 'Submission'} · {item.score}/100{item.feedback && <p className="muted">{item.feedback}</p>}</li>)}</ul>}
        </div>}
        {winners.length > 0 && <p className="actions success-text"><Trophy size={16} /> Your team is a published winner.</p>}
        {registration.entryCode && !event.isOnline && !ended && <div className="program-row"><h4 className="actions"><Ticket size={16} /> Entry pass</h4>
          {registration.checkedInAt ? <p className="success-text actions"><Check size={16} /> Checked in</p> : <><code className="pass-code">{registration.entryCode}</code><p className="muted small">Show this code at the venue.</p></>}
        </div>}
        {event.certificatesIssuedAt && <Link className="button button-secondary button-small" href={path + '/certificate'}><Trophy size={15} /> View certificate</Link>}
      </>}
      {announcements.length > 0 && <div className="program-row"><h4 className="actions"><Megaphone size={16} /> Latest update</h4><Link href={path + '#announcements'}>{announcements[0].title}</Link><p className="muted small">{dateLabel(announcements[0].createdAt)}</p></div>}
      <Link href={path + (team ? '#participation' : '')} className="button button-primary">Open program <ArrowRight size={16} /></Link>
    </div>
  </article>;
}

export default function ProgramDashboard({ highlighted }: { highlighted?: string }) {
  const { data, error, loading, reload } = useJson<Programs>('/api/programs');
  const [now] = useState(() => Date.now());
  const [tab, setTab] = useState<'current' | 'past' | 'updates'>('current');
  const active = data?.programs.filter(item => eventPhase(item.event, now) !== 'past') ?? [];
  const past = data?.programs.filter(item => eventPhase(item.event, now) === 'past') ?? [];
  const justRegistered = data?.programs.find(item => item.event.slug === highlighted);
  if (loading) return <div className="shell console"><Loading label="Loading My Programs…" /></div>;
  if (!data) return <div className="shell console"><Empty title={error?.status === 401 ? 'Sign in to see your programs' : 'Couldn’t load your programs'}
    action={error?.status === 401 ? <Link className="button button-primary" href={signInPath('/dashboard')}>Sign in</Link> : <button className="button button-secondary" onClick={reload}>Try again</button>}>{error?.message}</Empty></div>;

  return <div className="shell console">
    <div className="split console-heading">
      <div><p className="eyebrow">Your account</p><h1>My Programs</h1><p className="muted">Welcome, {data.name}. Your events, teams and deadlines are here.</p></div>
      <div className="actions"><Link href="/events" className="button button-primary">Explore events <ArrowRight size={16} /></Link><Link href={data.organizer ? '/organizer' : '/host'} className="button button-secondary">{data.organizer ? 'Organizer console' : 'Host an event'}</Link></div>
    </div>
    {justRegistered && <div className="banner-note" role="status"><span>{justRegistered.registration.status === 'pending' ? 'Application received for ' : 'Registration confirmed for '}{justRegistered.event.title}.</span></div>}
    <div className="stack">
      <nav className="segmented" aria-label="My programs">
        <button aria-pressed={tab === 'current'} onClick={() => setTab('current')}>Current<span>{active.length}</span></button>
        <button aria-pressed={tab === 'past'} onClick={() => setTab('past')}>Past<span>{past.length}</span></button>
        <button aria-pressed={tab === 'updates'} onClick={() => setTab('updates')}>Updates<span>{data.notifications.length}</span></button>
      </nav>
      {tab === 'updates' ? data.notifications.length ? <div className="stack">{data.notifications.map(item => <article className="panel simple-card" key={item._id}><span className="muted small">{dateLabel(item.createdAt, true)}</span><h3>{item.title}</h3><p>{item.message}</p></article>)}</div>
        : <Empty title="You’re all caught up">Your event notifications appear here.</Empty>
        : (tab === 'past' ? past : active).length ? <div className="program-grid">{(tab === 'past' ? past : active).map(program => <ProgramCard key={program.registration._id} program={program} now={now} />)}</div>
          : <Empty title={tab === 'past' ? 'No past programs yet' : 'Your next program awaits'} action={<Link className="button button-secondary" href="/events">Browse events <ArrowRight size={16} /></Link>}>Programs appear here after you register.</Empty>}
    </div>
  </div>;
}
