import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, CalendarDays, MapPin, Trophy, Users } from 'lucide-react';
import type { ReactNode } from 'react';
import { eventDates, eventPhase, eventSummary, eventTypes, isCompetition, registrationOpen, safeUrl, type EventSummary } from '@/lib/events';

export function PageHeading({ eyebrow, title, accent, children, className = '' }: { eyebrow: string; title: string; accent?: string; children?: ReactNode; className?: string }) {
  return <div className={'page-heading ' + className}>
    <p className="eyebrow">{eyebrow}</p>
    <h1>{title}{accent && <> <span className="accent">{accent}</span></>}</h1>
    {children && <div className="heading-content">{children}</div>}
  </div>;
}

export function SectionHeading({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return <div className="section-heading">
    {eyebrow && <p className="eyebrow">{eyebrow}</p>}
    <h2>{title}</h2>
    {children && <p className="muted">{children}</p>}
  </div>;
}

export function Empty({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return <div className="empty panel"><CalendarDays size={28} aria-hidden="true" /><h3>{title}</h3>{children && <p>{children}</p>}{action}</div>;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <div className="empty" role="status"><span className="spinner" />{label}</div>;
}

export function EventCover({ event, className = '', eager = false }: { event: Pick<EventSummary, 'banner' | 'type' | 'title'>; className?: string; eager?: boolean }) {
  const src = safeUrl(event.banner);
  return <div className={'event-cover ' + className}>
    <Image src={src || '/strot-community.jpg'} alt="" fill unoptimized={!!src} sizes="(max-width: 720px) 100vw, 760px" preload={eager} />
  </div>;
}

export function EventBadge({ event }: { event: EventSummary }) {
  const phase = eventPhase(event);
  const label = { live: 'Live now', upcoming: 'Upcoming', past: 'Ended', draft: 'Draft', review: 'In review' }[phase];
  return <span className={'status status-' + phase}>{phase === 'live' && <i />}{label}</span>;
}

export function EventCard({ event }: { event: EventSummary }) {
  const href = '/events/' + event.slug;
  const open = registrationOpen(event);
  const phase = eventPhase(event);
  return <article className="event-card panel">
    <Link href={href} className="event-card-image" aria-label={'View ' + event.title}>
      <EventCover event={event} />
      <div className="card-overlay"><span className="cover-tag">{eventTypes[event.type]}</span><EventBadge event={event} /></div>
    </Link>
    <div className="event-card-content">
      <p className="small muted">{event.organizationId?.name || event.organizerId?.name || 'Strot community'}</p>
      <h3><Link href={href}>{event.title}</Link></h3>
      <p className="card-summary">{eventSummary(event)}</p>
      <ul className="event-meta">
        <li><CalendarDays size={15} />{eventDates(event)}</li>
        <li><MapPin size={15} />{event.isOnline ? 'Online' : event.location}</li>
        {isCompetition(event.type) && <li><Users size={15} />{(event.teamSize ?? 4) === 1 ? 'Solo' : 'Teams of 1–' + (event.teamSize ?? 4)}</li>}
        {event.prizes && <li><Trophy size={15} />{event.prizes}</li>}
      </ul>
      <div className="card-foot">
        <span className="small muted">{typeof event.registrationCount === 'number' ? event.registrationCount + ' registered' : eventTypes[event.type]}</span>
        <Link className="button button-secondary button-small" href={open ? href + '/register' : href}>
          {open ? 'Register' : phase === 'past' ? 'View event' : 'Details'}<ArrowRight size={14} />
        </Link>
      </div>
    </div>
  </article>;
}
