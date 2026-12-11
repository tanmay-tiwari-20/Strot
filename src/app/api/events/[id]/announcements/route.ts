import { Types } from 'mongoose';
import dbConnect from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Announcement, Event, Notification, Registration, User } from '@/lib/models';
import { isPublicEvent } from '@/lib/events';
import { replyError } from '@/lib/event-server';
import { canManageEvent } from '@/lib/hosting';
import { sendEmail } from '@/lib/notifications';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Event not found.', 404);
  try {
    await dbConnect();
    const event = await Event.findById(id);
    if (!event || !isPublicEvent(event.status)) return replyError('Event not found.', 404);
    const announcements = await Announcement.find({ eventId: event._id }).sort('-createdAt').populate('createdBy', 'name').lean();
    return Response.json({ announcements });
  } catch (error) {
    console.error('Announcements:', error);
    return replyError('Could not load announcements.', 500);
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'organizer') return replyError('Organizer access is required.', 403);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Event not found.', 404);
  try {
    const event = await Event.findById(id);
    if (!event || !await canManageEvent(event, user._id)) return replyError('Organizer access is required.', 403);
    if (!isPublicEvent(event.status)) return replyError('Publish the event first.', 409);
    const body = await req.json();
    const title = typeof body?.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const content = typeof body?.content === 'string' ? body.content.trim().slice(0, 5000) : '';
    if (!title || !content) return replyError('Enter a title and message.');
    const attendeeIds = await Registration.distinct('userId', { eventId: id, status: { $in: ['approved', 'pending'] } });
    const announcement = await Announcement.create({ eventId: id, title, content, createdBy: user._id });

    await Notification.insertMany(attendeeIds.map(userId => ({ userId, title, message: event.title + ' · ' + content })))
      .catch(error => console.error('Announcement notifications:', error));
    if (process.env.RESEND_API_KEY && attendeeIds.length) {
      const attendees = await User.find({ _id: { $in: attendeeIds } }).select('email').lean().catch(error => {
        console.error('Announcement recipients:', error);
        return [];
      });
      for (const attendee of attendees) {
        await sendEmail({ to: attendee.email, subject: event.title + ' · ' + title, html: '<h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(content).replaceAll('\n', '<br />') + '</p>' });
      }
    }
    return Response.json({ announcement }, { status: 201 });
  } catch (error) {
    console.error('Post announcement:', error);
    return replyError('Could not publish the announcement.', 500);
  }
}
