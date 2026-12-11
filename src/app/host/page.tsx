import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowRight, BarChart3, CalendarDays, CheckCircle2, ClipboardList, Megaphone, TicketCheck, Trophy, UsersRound } from 'lucide-react';
import { PageHeading, SectionHeading } from '@/components/Interface';

export const metadata: Metadata = { title: 'Host an Event' };

const steps = [
  ['Start with a calendar', 'Choose a community calendar or set up a new one. Add admins to help manage its events.'],
  ['Set up your event', 'Add the dates, format, venue, capacity, and how people can take part.'],
  ['Prepare the page', 'Add a cover, tracks, prizes, and your program schedule. Choose what to ask on the registration form.'],
  ['Preview and submit for review', 'Share your draft with a Strot reviewer. An approved event appears in the public directory.'],
  ['Run the event', 'Review registrations, send updates, check in attendees, and collect projects.'],
  ['Publish the results', 'Announce winners and issue certificates to participants after the event.'],
];

const tools = [
  { icon: ClipboardList, title: 'Registration', text: 'Collect custom answers, set a deadline and capacity, and choose whether to approve people manually.' },
  { icon: UsersRound, title: 'Teams and submissions', text: 'Let participants form teams with invite codes and submit projects for each round.' },
  { icon: TicketCheck, title: 'Entry passes', text: 'Check in approved participants using the entry codes in My Programs.' },
  { icon: Megaphone, title: 'Announcements', text: 'Send updates to the event page and participant inboxes.' },
  { icon: BarChart3, title: 'Analytics and referrals', text: 'See event views, registrations and sign-ups from the links you share.' },
  { icon: Trophy, title: 'Results and certificates', text: 'Score submissions, publish the showcase and make participation certificates available.' },
];

export default function Host() {
  return <div className="shell">
    <PageHeading eyebrow="For organizers" title="Host your event" accent="on Strot." className="large">
      <p>Bring your next meetup, workshop or hackathon to Strot. Manage the agenda, registrations, check-in and results from one console.</p>
      <div className="actions center-actions">
        <Link href="/organizer/new" className="button button-accent">Start hosting <ArrowRight size={17} /></Link>
        <Link href="/events" className="button button-secondary">Browse events</Link>
      </div>
    </PageHeading>

    <section className="panel host-preview" aria-label="Organizer console preview">
      <div className="console-body">
        <div className="console-nav panel small muted">
          <strong style={{ padding: '6px 9px' }}>Console preview</strong>
          <span className="actions"><CalendarDays size={16} /> Events</span>
          <span className="actions"><UsersRound size={16} /> Registrations</span>
          <span className="actions"><Trophy size={16} /> Results</span>
        </div>
        <div className="console-content">
          <div className="split"><h2>Your next event</h2><span className="status status-draft">Draft</span></div>
          <div className="metric-grid">
            <div className="panel metric"><strong><UsersRound size={23} /></strong><span>Registrations</span></div>
            <div className="panel metric"><strong><TicketCheck size={23} /></strong><span>Check-ins</span></div>
            <div className="panel metric"><strong><BarChart3 size={23} /></strong><span>Event views</span></div>
          </div>
          <div className="panel simple-card"><h3>Launch checklist</h3><p className="actions"><CheckCircle2 size={16} /> Event details and dates</p><p className="actions"><CheckCircle2 size={16} /> Registration and schedule</p><p className="actions"><CheckCircle2 size={16} /> Preview and review</p></div>
        </div>
      </div>
    </section>

    <section className="section">
      <SectionHeading eyebrow="How it works" title={<>From first idea <span className="accent">to finale.</span></>}>Set up your event page in private, then run the program from your organizer console.</SectionHeading>
      <div className="feature-grid">{steps.map(([title, description]) => <article className="panel feature-card" key={title}><h3>{title}</h3><p>{description}</p></article>)}</div>
    </section>

    <section className="section compact">
      <SectionHeading eyebrow="The console" title="Everything you need, in one place." />
      <div className="feature-grid">{tools.map(({ icon: Icon, title, text }) => <article className="panel feature-card" key={title}><Icon size={23} /><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>

    <section className="section"><div className="panel cta-panel"><h2>Ready to host?</h2><p>Start a draft and make the page yours.</p><Link href="/organizer/new" className="button button-accent">Create an event <ArrowRight size={16} /></Link></div></section>
  </div>;
}
