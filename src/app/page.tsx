'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Archive, ArrowRight, ArrowUpRight, CalendarClock, CalendarDays, Compass, Megaphone, Ticket, UsersRound } from 'lucide-react';
import { Empty, EventCard, Loading, SectionHeading } from '@/components/Interface';
import { eventPhase, type Calendar, type EventSummary } from '@/lib/events';
import { useJson } from '@/lib/client';
import styles from './home.module.css';

const hackShastra = 'https://hack-shastra.vercel.app/';

const nextSteps = [
  { icon: Compass, title: 'Discover events', text: 'Find hackathons, workshops and meetups that are open to join.', href: '/events' },
  { icon: Ticket, title: 'Track your programs', text: 'See your team, deadlines, updates and entry passes in one place.', href: '/dashboard' },
  { icon: Megaphone, title: 'Host an event', text: 'Set up registration, manage your attendees and share results.', href: '/host' },
];

export default function Home() {
  const events = useJson<{ events: EventSummary[] }>('/api/events');
  const calendars = useJson<{ organizations: Calendar[] }>('/api/orgs');
  const all = events.data?.events ?? [];
  const active = all.filter(event => ['live', 'upcoming'].includes(eventPhase(event)))
    .sort((a, b) => Number(eventPhase(b) === 'live') - Number(eventPhase(a) === 'live'));
  const communities = calendars.data?.organizations ?? [];
  const metrics = [
    { label: 'Live and upcoming', value: active.length, icon: CalendarClock, href: '/events' },
    { label: 'Past events', value: all.length - active.length, icon: Archive, href: '/archive' },
    { label: 'Community calendars', value: communities.length, icon: UsersRound, href: '/calendars' },
  ];

  return <>
    <section className={styles.hero}>
      <div className={styles.heroField} aria-hidden="true" />
      <div className={'shell ' + styles.heroContent}>
        <a className={styles.attribution} href={hackShastra} target="_blank" rel="noreferrer">
          <Image src="/hackshastra-mark.png" alt="" width={28} height={28} unoptimized />
          <strong>Strot</strong>
          <span className={styles.attributionDivider} aria-hidden="true" />
          <span>by HackShastra</span>
        </a>
        <h1 className={styles.heroTitle}>
          <span>Build</span>{' '}<span className="accent">together.</span>
        </h1>
        <p className={styles.heroDescription}>Find hackathons and tech events, meet your team, and build something worth sharing.</p>
        <div className={'actions center-actions ' + styles.heroActions}>
          <Link href="/events" className="button button-accent"><CalendarDays size={17} aria-hidden="true" /> Explore events <ArrowRight size={17} aria-hidden="true" /></Link>
          <Link href="/host" className="button button-secondary">Host an event <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>

    {events.data && calendars.data && (all.length > 0 || communities.length > 0) && <section className={'shell ' + styles.activity} aria-labelledby="community-activity">
      <div className={styles.activityTitle}>
        <p className="eyebrow">On Strot</p>
        <h2 id="community-activity">Community activity</h2>
      </div>
      <div className={styles.metrics}>
        {metrics.map(({ label, value, icon: Icon, href }) => <Link className={'panel ' + styles.metric} href={href} key={label}>
          <span className={styles.metricIcons}><Icon size={18} aria-hidden="true" /><ArrowUpRight size={14} aria-hidden="true" /></span>
          <strong>{value}</strong>
          <span className={styles.metricLabel}>{label}</span>
        </Link>)}
      </div>
    </section>}

    <section className={'shell section ' + styles.section}>
      <div className="split section-top">
        <SectionHeading eyebrow="Programs" title={<>Find your next <span className="accent">event.</span></>}>
          Join a hackathon, workshop or meetup hosted by a developer community.
        </SectionHeading>
        <Link href="/events" className="button button-secondary">All events <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      {events.loading ? <Loading label="Loading programs…" /> : events.error ?
        <Empty title="Couldn’t load events" action={<button className="button button-secondary" onClick={events.reload}>Try again</button>}>
          {events.error.message}
        </Empty>
        : active.length > 0 ? <div className="event-grid">{active.slice(0, 3).map(event => <EventCard key={event._id} event={event} />)}</div>
        : <Empty title="No upcoming events" action={<Link href={all.length ? '/archive' : '/host'} className="button button-secondary">{all.length ? 'Browse past events' : 'Host an event'} <ArrowRight size={16} aria-hidden="true" /></Link>} />}
    </section>

    <section className={'shell section ' + styles.community}>
      <div className={styles.communityCopy}>
        <SectionHeading eyebrow="The community behind Strot" title={<>Built by <span className="accent">HackShastra.</span></>}>
          HackShastra is a student-led tech community that brings builders together through hackathons, workshops and campus chapters.
        </SectionHeading>
        <div className="actions">
          <a className="button button-secondary" href={hackShastra} target="_blank" rel="noreferrer">Meet HackShastra <ArrowUpRight size={16} aria-hidden="true" /></a>
          <Link className="text-link" href="/calendars">Explore calendars</Link>
        </div>
      </div>
      <figure className={'panel ' + styles.communityImage}>
        <div className={styles.photo}>
          <Image src="/hackshastra-arena.webp" alt="HackShastra participants and organizers celebrating with trophies onstage" fill sizes="(max-width: 780px) 100vw, (max-width: 1200px) 55vw, 620px" />
        </div>
        <figcaption><span aria-hidden="true" /> HackShastra community event</figcaption>
      </figure>
    </section>

    <section className={'shell section ' + styles.section}>
      <SectionHeading eyebrow="How it works" title={<>Take your <span className="accent">next step.</span></>} />
      <div className="feature-grid">
        {nextSteps.map(({ icon: Icon, title, text, href }) => <Link className={'panel feature-card ' + styles.stepCard} key={title} href={href}>
          <span className={styles.stepIcons}><Icon size={24} aria-hidden="true" /><ArrowUpRight size={17} aria-hidden="true" /></span>
          <h3>{title}</h3>
          <p>{text}</p>
        </Link>)}
      </div>
    </section>

    {communities.length > 0 && <section className={'shell section ' + styles.section}>
      <div className="split section-top">
        <SectionHeading eyebrow="Calendars" title="Find your community.">Follow a calendar to see what each community is hosting.</SectionHeading>
        <Link href="/calendars" className="button button-secondary">All calendars <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="feature-grid">
        {communities.slice(0, 3).map(calendar => <Link className="panel calendar-tile" key={calendar._id} href={'/calendars/' + calendar.slug}>
          <CalendarDays size={22} aria-hidden="true" /><h3>{calendar.name}</h3>{calendar.description && <p>{calendar.description}</p>}
        </Link>)}
      </div>
    </section>}
  </>;
}
