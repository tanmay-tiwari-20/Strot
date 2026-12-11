import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Event, Registration } from '@/lib/models';
import { isPublicEvent } from '@/lib/events';
import { replyError } from '@/lib/event-server';
import { canManageEvent } from '@/lib/hosting';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'organizer') return replyError('Organizer access is required.', 403);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Event not found.', 404);
  try {
    const { code } = await req.json();
    if (typeof code !== 'string' || !/^[A-F0-9]{10}$/i.test(code.trim())) return replyError('Enter a valid entry code.');
    const event = await Event.findById(id);
    if (!event || !isPublicEvent(event.status) || event.isOnline) return replyError('In-person check-in is unavailable.', 404);
    if (!await canManageEvent(event, user._id)) return replyError('Organizer access is required.', 403);
    const filter = { eventId: id, status: 'approved', entryCode: code.trim().toUpperCase() };
    const registration = await Registration.findOneAndUpdate({ ...filter, checkedInAt: null }, { $set: { checkedInAt: new Date() } }, { new: true });
    if (!registration) {
      const checkedIn = await Registration.exists(filter);
      return checkedIn ? Response.json({ message: 'Attendee already checked in.' }) : replyError('No approved attendee has that code.', 404);
    }
    return Response.json({ message: 'Attendee checked in.', registration });
  } catch (error) {
    console.error('Check in:', error);
    return replyError('Could not check in this attendee.', 500);
  }
}
