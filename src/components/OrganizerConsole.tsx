'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, BarChart3, CalendarDays, ClipboardList, Download, ExternalLink, FolderOpen, LayoutDashboard, Megaphone, Plus, Trophy, UsersRound } from 'lucide-react';
import { Empty, EventBadge, Loading } from './Interface';
import EnableHosting from './EnableHosting';
import type { ConsoleData } from './OrganizerTypes';
import { errorMessage, requestJson, useJson } from '@/lib/client';
import { eventDates, eventPhase, eventTypes, isCompetition, isPublicEvent, safeUrl, signInPath, type EventSummary } from '@/lib/events';

const tabs = [
  ['overview', 'Overview', LayoutDashboard],
  ['registrations', 'Registrations', ClipboardList],
  ['teams', 'Teams', UsersRound],
  ['submissions', 'Submissions', FolderOpen],
  ['announcements', 'Announcements', Megaphone],
  ['results', 'Results', Trophy],
  ['analytics', 'Analytics', BarChart3],
  ['calendars', 'Calendars', CalendarDays],
] as const;
type Tab = typeof tabs[number][0];
type OrganizerAction = (path: string, method: 'POST' | 'PUT' | 'PATCH', body: Record<string, unknown>, message: string) => Promise<boolean>;

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map(row => row.map(item => {
    const value = String(item);
    const safe = /^\s*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Metrics({ values }: { values: [string, number][] }) {
  return <div className="metric-grid">{values.map(([label, count]) => <div className="panel metric" key={label}><strong>{count}</strong><span>{label}</span></div>)}</div>;
}

function Overview({ event, counts, act, busy }: { event: EventSummary; counts: [string, number][]; act: OrganizerAction; busy: boolean }) {
  return <>
    <div className="split"><h2>Event overview</h2><EventBadge event={event} /></div>
    <Metrics values={counts} />
    <div className="panel form-panel">
      <h3>{event.title}</h3>
      <p className="muted">{eventTypes[event.type]} · {eventDates(event)} · {event.isOnline ? 'Online' : event.location}</p>
      {event.reviewNote && <p className="banner-note">Reviewer feedback · {event.reviewNote}</p>}
      {event.status === 'review' && <p className="muted">Your draft is in the review queue. It appears in the directory once approved.</p>}
      <div className="actions">
        <Link className="button button-secondary" href={'/events/' + event.slug}>{isPublicEvent(event.status) ? 'View event' : 'Private preview'} <ExternalLink size={15} /></Link>
        {event.status === 'draft' && <>
          <Link className="button button-secondary" href={'/organizer/new?edit=' + event._id}>Edit draft</Link>
          <button className="button button-accent" disabled={busy} onClick={() => act('/api/events/' + event._id + '/manage', 'PATCH', { action: 'request-review' }, 'Draft submitted for review.')}>Submit for review <ArrowRight size={16} /></button>
        </>}
      </div>
    </div>
  </>;
}

function RegistrationList({ event, items, act, busy }: { event: EventSummary; items: ConsoleData['registrations']; act: OrganizerAction; busy: boolean }) {
  const [filter, setFilter] = useState('all');
  const shown = items.filter(item => filter === 'all' || item.status === filter);

  async function checkIn(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    const ok = await act('/api/events/' + event._id + '/check-in', 'POST', { code: new FormData(form).get('code') }, 'Entry pass checked.');
    if (ok) form.reset();
  }

  return <>
    <div className="split"><h2>Registrations</h2><label className="field"><span className="sr-only">Registration status</span><select value={filter} onChange={change => setFilter(change.target.value)}>
      <option value="all">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
    </select></label></div>
    {!event.isOnline && isPublicEvent(event.status) && <form className="panel form-panel" onSubmit={checkIn}>
      <h3>Check in an attendee</h3>
      <div className="actions"><label className="field"><span>Entry code</span><input required autoComplete="off" name="code" placeholder="Enter the attendee’s code" minLength={10} maxLength={10} /></label><button className="button button-accent" disabled={busy}>Check in</button></div>
    </form>}
    {shown.length ? <div className="panel table-wrap"><table className="console-table">
      <thead><tr><th>Attendee</th><th>Status</th><th>Details</th><th>Actions</th></tr></thead>
      <tbody>{shown.map(item => <tr key={item._id}>
        <td><strong>{item.userId?.name || 'Attendee'}</strong><span className="muted small">{item.userId?.email}</span></td>
        <td><span className={'status status-' + item.status}>{item.status}</span>{item.checkedInAt && <p className="success-text small">Checked in</p>}</td>
        <td>
          {item.track && <p className="small">{item.track}</p>}
          {item.teamId && <p className="small">{item.teamId.name}</p>}
          {!!Object.keys(item.responses ?? {}).length && <details><summary className="small">Registration answers</summary><dl className="detail-list">{Object.entries(item.responses ?? {}).map(([name, answer]) => <div key={name}><dt>{name}</dt><dd>{answer}</dd></div>)}</dl></details>}
        </td>
        <td><div className="actions">
          {item.status !== 'approved' && <button disabled={busy} className="button button-secondary button-small" onClick={() => act('/api/registrations/' + item._id + '/status', 'PUT', { status: 'approved' }, 'Registration approved.')}>Approve</button>}
          {item.status !== 'rejected' && !item.checkedInAt && <button disabled={busy} className="button button-secondary button-small" onClick={() => act('/api/registrations/' + item._id + '/status', 'PUT', { status: 'rejected' }, 'Registration declined.')}>Decline</button>}
        </div></td>
      </tr>)}</tbody>
    </table></div> : <Empty title="No matching registrations">Applications and confirmed attendees appear here.</Empty>}
  </>;
}

function Submissions({ event, items, act, busy }: { event: EventSummary; items: ConsoleData['submissions']; act: OrganizerAction; busy: boolean }) {
  async function score(form: FormEvent<HTMLFormElement>, id: string) {
    form.preventDefault();
    const values = new FormData(form.currentTarget);
    await act('/api/submissions/' + id + '/score', 'PUT', { score: Number(values.get('score')), feedback: values.get('feedback') }, 'Score saved.');
  }
  return <>
    <div className="split"><h2>Submissions</h2>{items.length > 0 && <button className="button button-secondary button-small" onClick={() => downloadCsv(event.slug + '-submissions.csv', [
      ['Team', 'Round', 'Repository', 'Demo', 'Score', 'Feedback'],
      ...items.map(item => [item.teamId?.name || '', event.rounds.find(round => round.id === item.roundId)?.name || item.roundId, item.githubUrl ?? '', item.demoUrl ?? '', item.score ?? '', item.feedback ?? '']),
    ])}><Download size={15} /> Export CSV</button>}</div>
    {items.length ? items.map(item => <form className="panel form-panel" key={item._id} onSubmit={form => score(form, item._id)}>
      <div><h3>{item.teamId?.name || 'Team project'}</h3><p className="small muted">{event.rounds.find(round => round.id === item.roundId)?.name || 'Submission'}</p></div>
      <div className="actions">{safeUrl(item.githubUrl) && <a className="button button-secondary button-small" href={item.githubUrl} target="_blank" rel="noreferrer">Repository <ExternalLink size={14} /></a>}{safeUrl(item.demoUrl) && <a className="button button-secondary button-small" href={item.demoUrl} target="_blank" rel="noreferrer">Demo <ExternalLink size={14} /></a>}</div>
      <div className="two-fields">
        <label className="field"><span>Score out of 100</span><input name="score" type="number" required min={0} max={100} defaultValue={item.score ?? 0} /></label>
        <label className="field"><span>Feedback</span><textarea name="feedback" defaultValue={item.feedback} maxLength={3000} /></label>
      </div>
      <button className="button button-accent" disabled={busy}>Save score</button>
    </form>) : <Empty title="No submissions yet">Teams’ projects appear here as they submit them.</Empty>}
  </>;
}

function Announcements({ event, act, busy }: { event: EventSummary; act: OrganizerAction; busy: boolean }) {
  async function announce(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    if (await act('/api/events/' + event._id + '/announcements', 'POST', Object.fromEntries(new FormData(form)), 'Announcement published.')) form.reset();
  }
  return <><h2>Announcements</h2>{isPublicEvent(event.status) ? <form className="panel form-panel" onSubmit={announce}>
    <p className="muted">Post an update to the event page and participant inboxes.</p>
    <label className="field"><span>Title</span><input name="title" required maxLength={120} /></label>
    <label className="field"><span>Message</span><textarea name="content" required maxLength={5000} /></label>
    <button className="button button-accent" disabled={busy}>Publish announcement</button>
  </form> : <Empty title="Publish your event first">The announcement form opens after the event is approved.</Empty>}</>;
}

function Results({ event, items, act, busy }: { event: EventSummary; items: ConsoleData['submissions']; act: OrganizerAction; busy: boolean }) {
  const [winners, setWinners] = useState<string[]>(event.winnerIds ?? []);
  const manage = '/api/events/' + event._id + '/manage';
  return <><h2>Results and certificates</h2>
    {eventPhase(event) !== 'past' ? <Empty title="Results open after the event">Score submissions in the meantime.</Empty> : <>
      {isCompetition(event.type) && <div className="panel form-panel">
        <h3>Publish the project showcase</h3><p className="muted">Choose up to ten winning submissions. Publishing shows the projects and releases scores and feedback to their teams.</p>
        {items.map(item => <label key={item._id} className="check-field"><input type="checkbox" checked={winners.includes(item._id)} disabled={!winners.includes(item._id) && winners.length >= 10} onChange={change => setWinners(previous => change.target.checked ? [...previous, item._id] : previous.filter(id => id !== item._id))} />{item.teamId?.name || 'Project'} · {event.rounds.find(round => round.id === item.roundId)?.name || 'Submission'} · {item.score ?? 0}/100</label>)}
        <button className="button button-accent" disabled={busy || !items.length} onClick={() => act(manage, 'PATCH', { action: 'publish-results', winners }, 'Results published.')}>{event.resultsPublishedAt ? 'Update published results' : 'Publish results'}</button>
      </div>}
      <div className="panel form-panel">
        <h3>Participation certificates</h3><p className="muted">Approved participants can open and print their certificate in My Programs.</p>
        <button className="button button-secondary" disabled={busy || !!event.certificatesIssuedAt} onClick={() => act(manage, 'PATCH', { action: 'issue-certificates' }, 'Certificates are available in My Programs.')}>{event.certificatesIssuedAt ? 'Certificates issued' : 'Issue certificates'}</button>
      </div>
    </>}
  </>;
}

function Analytics({ event, items, act, busy }: { event: EventSummary; items: ConsoleData['registrations']; act: OrganizerAction; busy: boolean }) {
  const [copied, setCopied] = useState('');
  async function referral(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    if (await act('/api/events/' + event._id + '/manage', 'PATCH', { action: 'referral', label: new FormData(form).get('label') }, 'Referral link created.')) form.reset();
  }
  async function copy(code: string) {
    const link = new URL('/events/' + event.slug + '?ref=' + encodeURIComponent(code), window.location.origin);
    try { await navigator.clipboard.writeText(link.href); setCopied(code); }
    catch { setCopied(''); }
  }
  return <>
    <h2>Analytics</h2>
    <Metrics values={[['Event views', event.views ?? 0], ['Registrations', items.length], ['Approved', items.filter(item => item.status === 'approved').length], ['Checked in', items.filter(item => item.checkedInAt).length]]} />
    <div className="panel form-panel">
      <h3>Referral links</h3><p className="muted">Create a link for a partner or channel and see visits and registrations that came from it.</p>
      {isPublicEvent(event.status) && <form className="actions" onSubmit={referral}><label className="field"><span>Link label</span><input name="label" maxLength={80} required placeholder="Campus newsletter" /></label><button className="button button-accent" disabled={busy}>Create link</button></form>}
      {(event.referrals ?? []).map(link => <div className="program-row" key={link.code}>
        <div className="split"><strong>{link.label}</strong><button className="button button-secondary button-small" onClick={() => copy(link.code)}>{copied === link.code ? 'Copied' : 'Copy link'}</button></div>
        <Link className="text-link small" href={'/events/' + event.slug + '?ref=' + encodeURIComponent(link.code)}>Open referral link</Link>
        <p className="muted small">{link.visits} views · {items.filter(item => item.referralCode === link.code).length} registrations</p>
      </div>)}
    </div>
  </>;
}

function Calendars({ calendars, act, busy }: { calendars: ConsoleData['orgs']; act: OrganizerAction; busy: boolean }) {
  const [selected, setSelected] = useState('');
  const peopleUrl = selected ? '/api/orgs/' + selected + '/members' : null;
  const people = useJson<{ canEdit: boolean; members: { _id: string; name: string; email: string; role: 'owner' | 'admin' | 'member' }[] }>(peopleUrl);

  async function create(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    if (await act('/api/orgs', 'POST', Object.fromEntries(new FormData(form)), 'Community calendar created.')) form.reset();
  }
  async function changeRole(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault();
    const form = formEvent.currentTarget;
    if (peopleUrl && await act(peopleUrl, 'POST', Object.fromEntries(new FormData(form)), 'Calendar role updated.')) {
      people.reload();
      form.reset();
    }
  }
  return <>
    <h2>Community calendars</h2>
    {calendars.map(calendar => <div className="panel simple-card stack" key={calendar._id}>
      <div className="split"><div><h3>{calendar.name}</h3>{calendar.description && <p>{calendar.description}</p>}</div><Link className="button button-secondary button-small" href={'/calendars/' + calendar.slug}>View calendar <ExternalLink size={14} /></Link></div>
      <button className="text-button" aria-expanded={selected === calendar._id} onClick={() => setSelected(value => value === calendar._id ? '' : calendar._id)}>{selected === calendar._id ? 'Hide members' : 'Manage members'}</button>
      {selected === calendar._id && <div className="stack">
        {people.loading && <Loading label="Loading members…" />}
        {people.error && <p role="alert" className="error-text">{people.error.message}</p>}
        {people.data?.members.map(member => <div className="split program-row" key={member._id} style={{ display: 'flex' }}>
          <div><strong>{member.name}</strong><p className="small muted">{member.email}</p></div><span className="status">{member.role}</span>
        </div>)}
        {people.data?.canEdit && <form className="form-stack" onSubmit={changeRole}>
          <p className="muted small">Use an existing Strot account. Calendar admins can manage events after enabling hosting.</p>
          <div className="two-fields">
            <label className="field"><span>Account email</span><input type="email" name="email" required /></label>
            <label className="field"><span>Role</span><select name="role"><option value="member">Member</option><option value="admin">Admin</option><option value="remove">Remove from calendar</option></select></label>
          </div>
          <button className="button button-secondary" disabled={busy}>Save role</button>
        </form>}
      </div>}
    </div>)}
    <form className="panel form-panel" onSubmit={create}>
      <h3>Create a calendar</h3>
      <label className="field"><span>Community name</span><input required name="name" maxLength={100} /></label>
      <label className="field"><span>About the community</span><textarea name="description" maxLength={2500} /></label>
      <div className="two-fields">
        <label className="field"><span>Website <small>(optional)</small></span><input type="url" name="website" /></label>
        <label className="field"><span>Logo URL <small>(optional)</small></span><input type="url" name="logo" /></label>
      </div>
      <button className="button button-accent" disabled={busy}>Create calendar</button>
    </form>
  </>;
}

export default function OrganizerConsole({ selectedId, initialTab }: { selectedId?: string; initialTab?: string }) {
  const { data, error, loading, reload } = useJson<ConsoleData>('/api/dashboard');
  const [eventId, setEventId] = useState(selectedId ?? '');
  const [tab, setTab] = useState<Tab>(tabs.find(item => initialTab === item[0])?.[0] ?? 'overview');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ message: string; error?: boolean }>();
  const event = data?.events.find(item => item._id === eventId) ?? data?.events[0];
  const registrations = data?.registrations.filter(item => item.eventId === event?._id) ?? [];
  const teams = data?.teams.filter(item => item.eventId === event?._id) ?? [];
  const submissions = data?.submissions.filter(item => item.eventId === event?._id) ?? [];

  const act: OrganizerAction = async (path, method, body, message) => {
    setBusy(true); setNotice(undefined);
    try {
      const result = await requestJson<{ message?: string }>(path, { method, body: JSON.stringify(body) });
      setNotice({ message: path.endsWith('/check-in') && result.message ? result.message : message });
      reload();
      return true;
    } catch (cause) {
      setNotice({ message: errorMessage(cause), error: true });
      return false;
    } finally { setBusy(false); }
  };

  if (loading) return <div className="shell console"><Loading label="Opening organizer console…" /></div>;
  if (!data) return <div className="shell console"><Empty title={error?.status === 403 ? 'Start hosting on Strot' : error?.status === 401 ? 'Sign in to host' : 'Couldn’t load the console'}
    action={error?.status === 403 ? <EnableHosting onEnabled={reload} /> : error?.status === 401 ? <Link href={signInPath('/organizer')} className="button button-primary">Sign in</Link> : <button className="button button-secondary" onClick={reload}>Try again</button>}>{error?.status === 403 ? 'Enable hosting on your Strot account to start.' : error?.message}</Empty></div>;

  const counts: [string, number][] = [['Registrations', registrations.length], ['Teams', teams.length], ['Submissions', submissions.length], ['Views', event?.views ?? 0]];
  return <div className="shell console">
    <div className="split console-heading">
      <div><p className="eyebrow">Hosting</p><h1>Organizer console</h1><p className="muted">Prepare new events and manage your live programs.</p></div>
      <div className="actions"><Link href="/dashboard" className="button button-secondary">My Programs</Link><Link href="/organizer/new" className="button button-accent"><Plus size={17} /> New event</Link></div>
    </div>
    <div className="console-body">
      <nav className="panel console-nav" aria-label="Organizer console">
        {tabs.map(([id, label, Icon]) => <button key={id} aria-pressed={tab === id} onClick={() => { setTab(id); setNotice(undefined); }}><Icon size={17} /> {label}</button>)}
        {data.canReviewEvents && <Link href="/organizer/review"><ClipboardList size={17} /> Review queue</Link>}
      </nav>
      <div className="console-content">
        {event && tab !== 'calendars' && <label className="field"><span>Active event</span><select value={event._id} onChange={change => { setEventId(change.target.value); setNotice(undefined); }}>{data.events.map(item => <option key={item._id} value={item._id}>{item.title}</option>)}</select></label>}
        {notice && <div className="banner-note" role={notice.error ? 'alert' : 'status'}><span className={notice.error ? 'error-text' : 'success-text'}>{notice.message}</span><button className="text-button" onClick={() => setNotice(undefined)}>Dismiss</button></div>}
        {tab === 'calendars' ? <Calendars calendars={data.orgs} act={act} busy={busy} />
          : !event ? <Empty title="Create your first event" action={<Link className="button button-accent" href="/organizer/new">Start a draft <ArrowRight size={16} /></Link>}>Your events appear here after you save them.</Empty>
            : <div key={event._id + tab} className="console-content">
              {tab === 'overview' && <Overview event={event} counts={counts} act={act} busy={busy} />}
              {tab === 'registrations' && <RegistrationList event={event} items={registrations} act={act} busy={busy} />}
              {tab === 'teams' && <><h2>Teams</h2>{teams.length ? teams.map(team => <div className="panel simple-card" key={team._id}><h3>{team.name}</h3><p>{team.members.map(member => member.name).join(', ')}</p></div>) : <Empty title="No teams yet">Team names and members appear here.</Empty>}</>}
              {tab === 'submissions' && <Submissions event={event} items={submissions} act={act} busy={busy} />}
              {tab === 'announcements' && <Announcements event={event} act={act} busy={busy} />}
              {tab === 'results' && <Results event={event} items={submissions} act={act} busy={busy} />}
              {tab === 'analytics' && <Analytics event={event} items={registrations} act={act} busy={busy} />}
            </div>}
      </div>
    </div>
  </div>;
}
