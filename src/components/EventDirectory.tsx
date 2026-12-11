'use client';

import Link from 'next/link';
import { Archive, ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { Empty, EventCard, Loading, PageHeading } from '@/components/Interface';
import { eventPhase, eventSummary, eventTypes, isCompetition, registrationOpen, type EventSummary } from '@/lib/events';
import { useJson } from '@/lib/client';

const statuses = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open for registration' },
  { value: 'live', label: 'Live now' },
  { value: 'upcoming', label: 'Upcoming' },
];

function matchesStatus(event: EventSummary, status: string) {
  if (status === 'all') return true;
  return status === 'open' ? registrationOpen(event) : eventPhase(event) === status;
}

export default function EventDirectory({ archive = false }: { archive?: boolean }) {
  const { data, error, loading, reload } = useJson<{ events: EventSummary[] }>('/api/events');
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('');
  const [type, setType] = useState('');
  const [participation, setParticipation] = useState('');
  const [sort, setSort] = useState('closing');
  const programs = (data?.events ?? []).filter(event => (eventPhase(event) === 'past') === archive);
  const q = query.trim().toLowerCase();
  const visible = programs.filter(event => matchesStatus(event, status)
    && (!q || [event.title, event.location, eventSummary(event), event.organizationId?.name, event.organizerId?.name].some(value => value?.toLowerCase().includes(q)))
    && (!mode || event.isOnline === (mode === 'online'))
    && (!type || event.type === type)
    && (!participation || (isCompetition(event.type) && (event.teamSize ?? 4) > 1) === (participation === 'teams')))
    .sort((a, b) => archive ? Date.parse(b.endDate) - Date.parse(a.endDate) : sort === 'closing'
      ? Number(registrationOpen(b)) - Number(registrationOpen(a)) || Date.parse(a.registrationDeadline || a.endDate) - Date.parse(b.registrationDeadline || b.endDate)
      : Date.parse(a.startDate) - Date.parse(b.startDate));

  return <div className="shell directory">
    <PageHeading eyebrow={archive ? 'Archive' : 'Events'} title={archive ? 'See what we' : 'Pick your next'} accent={archive ? 'built.' : 'event.'}>
      <p>{archive ? 'Explore previous events, see the projects teams shipped, and revisit the communities behind them.' : 'Browse live and upcoming events. Explore the details and agenda, then join on your own or with a team.'}</p>
    </PageHeading>
    <div className="panel filter-panel" aria-label="Event filters">
      {!archive && <div className="segmented" aria-label="Registration status">
        {statuses.map(item => <button key={item.value} aria-pressed={status === item.value} onClick={() => setStatus(item.value)}>{item.label}<span>{programs.filter(event => matchesStatus(event, item.value)).length}</span></button>)}
      </div>}
      <div className="filter-fields">
        <label className="search-field"><Search size={16} /><input type="search" aria-label="Search events" placeholder="Search by name, city or organizer" value={query} onChange={event => setQuery(event.target.value)} /></label>
        <select aria-label="Mode" value={mode} onChange={event => setMode(event.target.value)}><option value="">Any mode</option><option value="online">Online</option><option value="in-person">In person</option></select>
        <select aria-label="Type" value={type} onChange={event => setType(event.target.value)}><option value="">Any type</option>{Object.entries(eventTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        {!archive && <>
          <select aria-label="Participation" value={participation} onChange={event => setParticipation(event.target.value)}><option value="">Any participation</option><option value="teams">Team events</option><option value="solo">Solo events</option></select>
          <select aria-label="Sort by" value={sort} onChange={event => setSort(event.target.value)}><option value="closing">Closing soon</option><option value="starting">Starting soon</option></select>
        </>}
      </div>
    </div>
    <p className="result-count" aria-live="polite">{loading || error ? 'Programs' : visible.length + (visible.length === 1 ? ' program' : ' programs')}</p>
    {loading ? <Loading label="Loading programs…" /> : error ? <Empty title="Couldn’t load events" action={<button className="button button-secondary" onClick={reload}>Try again</button>}>{error.message}</Empty> :
      visible.length ? <div className="event-grid">{visible.map(event => <EventCard key={event._id} event={event} />)}</div> :
        <Empty title={programs.length ? 'No matching events' : archive ? 'No past events yet' : 'No scheduled events yet'}>{programs.length ? 'Try a different search or change your filters.' : archive ? 'Completed events will appear here.' : 'Published events will appear here when organizers add them.'}</Empty>}
    <Link href={archive ? '/events' : '/archive'} className="archive-link panel">
      <div className="actions"><Archive size={22} /><div><strong>{archive ? 'Live and upcoming' : 'Past editions'}</strong><p>{archive ? 'Find a program you can join.' : 'Browse past events and published projects.'}</p></div></div><ArrowRight size={19} />
    </Link>
  </div>;
}
