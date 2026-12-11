import { createHash } from 'node:crypto';
import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Event, Notification, Registration } from '@/lib/models';
import { registrationOpen, safeUrl } from '@/lib/events';
import { newCode, replyError } from '@/lib/event-server';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to register.', 401);
  const { id: eventId } = await params;
  if (!Types.ObjectId.isValid(eventId)) return replyError('Event not found.', 404);

  try {
    const event = await Event.findById(eventId);
    if (!event || event.status !== 'published') return replyError('Event not found.', 404);
    const filter = { eventId: event._id, userId: user._id };
    const existing = await Registration.findOne(filter);
    if (existing) return Response.json({ registration: existing });
    const registrationCount = await Registration.countDocuments({ eventId, status: 'approved' });
    if (!registrationOpen({ status: event.status, startDate: event.startDate, endDate: event.endDate, registrationDeadline: event.registrationDeadline, capacity: event.capacity, registrationCount })) {
      return replyError('Registration is closed for this event.', 409);
    }

    const body = await req.json();
    const answers = new Map<string, string>();
    for (const field of event.registrationForm) {
      const value = body?.responses?.[field.label];
      const answer = typeof value === 'boolean' ? String(value) : typeof value === 'string' ? value.trim().slice(0, 4000) : '';
      if ((field.required && (!answer || (field.type === 'checkbox' && answer !== 'true'))) || (field.type === 'url' && answer && !safeUrl(answer))) {
        return replyError('Enter a valid response for ' + field.label + '.');
      }
      if (answer) answers.set(field.label, answer);
    }
    const track = typeof body?.track === 'string' ? body.track : '';
    if (event.tracks?.length && !event.tracks.some(item => item.name === track)) return replyError('Choose a track.');
    const referralCode = event.referrals?.find(item => item.code === body?.ref)?.code;
    const status = event.requiresApproval ? 'pending' : 'approved';
    // A deterministic ID makes concurrent applications from the same account idempotent.
    const requestId = new Types.ObjectId(createHash('sha256').update(eventId + ':' + String(user._id)).digest('hex').slice(0, 24));
    const result = await Registration.findOneAndUpdate({ _id: requestId }, {
      $setOnInsert: { ...filter, status, responses: answers, track, referralCode, entryCode: status === 'approved' && !event.isOnline ? newCode() : undefined },
    }, { upsert: true, new: true, includeResultMetadata: true });
    if (result.lastErrorObject?.upserted) {
      await Notification.create({
        userId: user._id,
        title: status === 'approved' ? 'Registration confirmed' : 'Registration received',
        message: 'Your registration for ' + event.title + (status === 'approved' ? ' is confirmed.' : ' is awaiting approval.'),
      }).catch(error => console.error('Registration notification:', error));
    }
    return Response.json({ registration: result.value }, { status: result.lastErrorObject?.upserted ? 201 : 200 });
  } catch (error) {
    console.error('Register:', error);
    return replyError('Could not complete your registration.', 500);
  }
}
