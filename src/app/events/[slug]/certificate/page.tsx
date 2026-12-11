import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Award } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { Event, Registration } from '@/lib/models';
import { dateLabel, publicStatuses, signInPath } from '@/lib/events';
import PrintCertificate from '@/components/PrintCertificate';

export default async function Certificate({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(signInPath('/events/' + slug + '/certificate'));
  const event = await Event.findOne({ slug, status: { $in: publicStatuses }, certificatesIssuedAt: { $exists: true, $ne: null } });
  if (!event || !await Registration.exists({ eventId: event._id, userId: user._id, status: 'approved' })) notFound();
  return <div className="shell form-shell stack">
    <article className="panel certificate">
      <Award size={42} style={{ margin: '0 auto 13px' }} aria-hidden="true" />
      <p className="eyebrow">Strot · Certificate of participation</p>
      <h1>{user.name}</h1>
      <p>Participated in <strong>{event.title}</strong></p>
      <p className="muted">{dateLabel(event.endDate)}</p>
    </article>
    <div className="actions center-actions print-action"><PrintCertificate /><Link className="button button-secondary" href="/dashboard">Back to My Programs</Link></div>
  </div>;
}
