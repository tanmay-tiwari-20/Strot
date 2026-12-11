'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Globe, Heart, Search, UsersRound } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Empty, EventCard, Loading, PageHeading } from './Interface';
import { errorMessage, RequestError, requestJson, useJson } from '@/lib/client';
import { eventPhase, eventSummary, eventTypes, safeUrl, signInPath, type Calendar, type EventSummary } from '@/lib/events';

function CalendarAvatar({ calendar }: { calendar: Calendar }) {
  const logo = safeUrl(calendar.logo);
  return <span className="calendar-avatar">{logo ? <Image src={logo} alt="" unoptimized fill sizes="48px" /> : calendar.name.slice(0, 2).toUpperCase()}</span>;
}

export function CommunityDirectory() {
  const [query, setQuery] = useState('');
  const { data, loading, error, reload } = useJson<{ organizations: Calendar[] }>('/api/orgs');
  const found = (data?.organizations ?? []).filter(calendar => (calendar.name + ' ' + (calendar.description ?? '')).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="shell directory">
    <PageHeading eyebrow="Community" title="Find your" accent="people."><p>Follow the communities you build with and see what they’re hosting next.</p></PageHeading>
    <div className="panel filter-panel"><div className="filter-fields"><label className="search-field"><Search size={17} /><input type="search" aria-label="Search calendars" placeholder="Search communities" value={query} onChange={event => setQuery(event.target.value)} /></label></div></div>
    <p className="result-count" aria-live="polite">{loading || error ? 'Community calendars' : found.length + (found.length === 1 ? ' calendar' : ' calendars')}</p>
    {loading ? <Loading label="Loading calendars…" /> : error ? <Empty title="Couldn’t load calendars" action={<button className="button button-secondary" onClick={reload}>Try again</button>}>{error.message}</Empty> :
      found.length ? <div className="feature-grid">{found.map(calendar => <Link className="panel calendar-tile" key={calendar._id} href={'/calendars/' + calendar.slug}>
        <div className="split"><CalendarAvatar calendar={calendar} /><ArrowRight size={18} /></div>
        <h3>{calendar.name}</h3>{calendar.description && <p>{calendar.description}</p>}<p className="small actions"><UsersRound size={15} />{calendar.followerCount ?? 0} followers</p>
      </Link>)}</div> : <Empty title="No matching calendars" action={<Link href="/host" className="button button-secondary">Host with your community</Link>}>Try a new search or create your own calendar.</Empty>}
  </div>;
}

type Profile = { org: Calendar; events: EventSummary[]; isFollowing: boolean; isMember: boolean; stats: { eventCount: number; followerCount: number } };

function Month({ events, value, onChange }: { events: EventSummary[]; value: Date | null; onChange: (value: Date | null) => void }) {
  const [month, setMonth] = useState(() => new Date());
  const year = month.getFullYear();
  const index = month.getMonth();
  const offset = new Date(year, index, 1).getDay();
  const days = new Date(year, index + 1, 0).getDate();
  const withEvents = new Set(events.map(event => new Date(event.startDate)).filter(date => date.getFullYear() === year && date.getMonth() === index).map(date => date.getDate()));
  const label = month.toLocaleDateString('en', { month: 'long', year: 'numeric' });
  return <section className="panel side-panel">
    <h2>Calendar</h2>
    <div className="split"><button className="icon-button" aria-label="Previous month" onClick={() => setMonth(new Date(year, index - 1, 1))}><ChevronLeft size={17} /></button><strong className="small">{label}</strong><button className="icon-button" aria-label="Next month" onClick={() => setMonth(new Date(year, index + 1, 1))}><ChevronRight size={17} /></button></div>
    <div className="month-grid" aria-label={label}>
      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => <span key={day} className="muted">{day}</span>)}
      {Array.from({ length: offset }, (_, position) => <span key={'blank-' + position} />)}
      {Array.from({ length: days }, (_, position) => {
        const day = position + 1;
        const date = new Date(year, index, day);
        const selected = value?.toDateString() === date.toDateString();
        return <button key={day} className={withEvents.has(day) ? 'has-events' : undefined} aria-pressed={selected} aria-label={date.toDateString() + (withEvents.has(day) ? ', has events' : '')} onClick={() => onChange(selected ? null : date)}>{day}</button>;
      })}
    </div>
    {value && <button className="text-button" onClick={() => onChange(null)}>Clear day filter</button>}
  </section>;
}

export function CommunityProfile({ slug }: { slug: string }) {
  const router = useRouter();
  const { data, loading, error, reload } = useJson<Profile>('/api/orgs/by-slug/' + encodeURIComponent(slug));
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('');
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [day, setDay] = useState<Date | null>(null);
  const [follow, setFollow] = useState<{ isFollowing: boolean; followerCount: number }>();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  if (loading) return <div className="shell event-layout"><Loading label="Loading community…" /></div>;
  if (!data) return <div className="shell event-layout"><Empty title="Couldn’t open this calendar" action={error?.status === 404
    ? <Link className="button button-secondary" href="/calendars">Browse calendars</Link>
    : <button className="button button-secondary" onClick={reload}>Try again</button>}>{error?.message}</Empty></div>;
  const { org, events, stats } = data;
  const isFollowing = follow?.isFollowing ?? data.isFollowing;
  const followerCount = follow?.followerCount ?? stats.followerCount;
  const calendarPath = '/calendars/' + slug;
  const cityName = (event: EventSummary) => event.isOnline ? 'Online' : event.location.split(',').at(-1)?.trim() || event.location;
  const cities = [...new Set(events.map(cityName))].sort();
  const q = query.trim().toLowerCase();
  const visible = events.filter(event => (day ? new Date(event.startDate).toDateString() === day.toDateString() : (eventPhase(event) === 'past') === (tab === 'past'))
    && (!mode || event.isOnline === (mode === 'online'))
    && (!city || cityName(event) === city)
    && (!type || event.type === type)
    && (!q || (event.title + ' ' + eventSummary(event) + ' ' + event.location).toLowerCase().includes(q)));
  const website = safeUrl(org.website);

  async function toggleFollow() {
    setBusy(true); setProblem('');
    try {
      const result = await requestJson<{ isFollowing: boolean; followerCount: number }>('/api/orgs/' + org._id + '/follow', { method: 'POST', body: JSON.stringify({ follow: !isFollowing }) });
      setFollow(result);
    } catch (cause) {
      if (cause instanceof RequestError && cause.status === 401) router.push(signInPath(calendarPath));
      else setProblem(errorMessage(cause));
    } finally { setBusy(false); }
  }

  return <div className="shell event-layout">
    <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/calendars">Community calendars</Link><ChevronRight size={15} />{org.name}</nav>
    <section className="panel form-panel" style={{ marginBottom: 24, background: 'radial-gradient(ellipse at 85% 5%, var(--accent-soft), transparent 55%), var(--surface)' }}>
      <div className="actions"><CalendarAvatar calendar={org} /><span className="eyebrow">Community calendar</span></div>
      <div className="form-heading" style={{ marginBottom: 0 }}><h1>{org.name}</h1>{org.description && <p>{org.description}</p>}</div>
      <div className="actions">
        <button className="button button-accent" disabled={busy} onClick={toggleFollow} aria-pressed={isFollowing}><Heart size={17} fill={isFollowing ? 'currentColor' : 'none'} /> {isFollowing ? 'Following' : 'Follow calendar'}</button>
        {website && <a href={website} className="button button-secondary" target="_blank" rel="noreferrer"><Globe size={16} /> Website</a>}
        <span className="small muted">{followerCount} followers · {stats.eventCount} events</span>
      </div>
      {problem && <p className="error-text" role="alert">{problem}</p>}
    </section>
    <div className="event-columns">
      <div className="stack">
        <h2 style={{ fontSize: 31 }}>Community events</h2>
        <div className="panel filter-panel">
          <div className="segmented"><button aria-pressed={tab === 'upcoming'} onClick={() => { setTab('upcoming'); setDay(null); }}>Live and upcoming</button><button aria-pressed={tab === 'past'} onClick={() => { setTab('past'); setDay(null); }}>Past</button></div>
          <div className="filter-fields">
            <label className="search-field"><Search size={15} /><input type="search" aria-label="Search community events" placeholder="Search events" value={query} onChange={event => setQuery(event.target.value)} /></label>
            <select aria-label="Mode" value={mode} onChange={event => setMode(event.target.value)}><option value="">Any mode</option><option value="online">Online</option><option value="in-person">In person</option></select>
            <select aria-label="City" value={city} onChange={event => setCity(event.target.value)}><option value="">Any city</option>{cities.map(name => <option key={name}>{name}</option>)}</select>
            <select aria-label="Event type" value={type} onChange={event => setType(event.target.value)}><option value="">Any type</option>{Object.entries(eventTypes).map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select>
          </div>
        </div>
        {visible.length ? <div className="program-grid">{visible.map(event => <EventCard key={event._id} event={event} />)}</div> : <Empty title="No matching events"><CalendarDays size={16} /> Choose a different date or change the filters.</Empty>}
      </div>
      <aside className="event-side"><Month events={events} value={day} onChange={date => {
        setDay(date);
        if (date) setTab(date < new Date(new Date().setHours(0, 0, 0, 0)) ? 'past' : 'upcoming');
      }} /></aside>
    </div>
  </div>;
}
