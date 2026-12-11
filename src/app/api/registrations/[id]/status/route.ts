import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Registration, Event, Notification } from '@/lib/models';
import { newCode, replyError } from '@/lib/event-server';
import { canManageEvent } from '@/lib/hosting';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'organizer') return replyError('Organizer access is required.', 403);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Registration not found.', 404);
  try {
    const { status } = await req.json();
    if (!['approved', 'rejected', 'pending'].includes(status)) return replyError('Choose a registration status.');
    const current = await Registration.findById(id);
    if (!current) return replyError('Registration not found.', 404);
    const event = await Event.findById(current.eventId);
    if (!event || !await canManageEvent(event, user._id)) return replyError('That registration belongs to another organizer.', 403);
    if (current.checkedInAt && status !== 'approved') return replyError('This attendee has already checked in.', 409);
    if (current.status !== 'approved' && status === 'approved' && event.capacity) {
      const count = await Registration.countDocuments({ eventId: event._id, status: 'approved' });
      if (count >= event.capacity) return replyError('The event has reached capacity.', 409);
    }
    const reg = await Registration.findOneAndUpdate({ _id: id, status: current.status, ...(!current.checkedInAt && { checkedInAt: null }) }, {
      $set: { status, ...(status === 'approved' && !event.isOnline && !current.entryCode ? { entryCode: newCode() } : {}) },
    }, { new: true });
    if (!reg) return replyError('This registration changed. Refresh and try again.', 409);
    if (current.status !== status) {
      await Notification.create({
        userId: reg.userId, title: 'Registration ' + status,
        message: 'Your registration for ' + event.title + ' is ' + status + '.',
      }).catch(error => console.error('Registration status notification:', error));
    }
    return Response.json({ reg });
  } catch (error) {
    console.error('Set registration status:', error);
    return replyError('Could not update the registration.', 500);
  }
}
