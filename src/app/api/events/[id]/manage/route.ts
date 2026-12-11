import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Event, Organization, Submission } from '@/lib/models';
import { eventPhase, isPublicEvent } from '@/lib/events';
import { newCode, readEventInput, replyError } from '@/lib/event-server';
import { canManageEvent, managedCalendars } from '@/lib/hosting';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to manage this event.', 401);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Event not found.', 404);
  try {
    const body = await req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) return replyError('Choose an event action.');
    const { action } = body;
    const event = await Event.findById(id);
    if (!event) return replyError('Event not found.', 404);
    const owner = String(event.organizerId) === String(user._id);
    const matches = { _id: event._id, status: event.status };
    const update = async (changes: Record<string, unknown>) => {
      const saved = await Event.findOneAndUpdate(matches, changes, { new: true, runValidators: true });
      return saved ? Response.json({ event: saved }) : replyError('This event changed. Reload and try again.', 409);
    };

    if (action === 'approve' || action === 'return') {
      if (!user.canReviewEvents) return replyError('Event reviewer access is required.', 403);
      if (event.status !== 'review') return replyError('This event is no longer in review.', 409);
      const reviewNote = typeof body.note === 'string' ? body.note.trim().slice(0, 1500) : '';
      if (action === 'return' && !reviewNote) return replyError('Explain what the organizer should revise.');
      if (action === 'approve' && event.endDate.getTime() <= Date.now()) return replyError('The event has already ended.');
      return update({ $set: { status: action === 'approve' ? 'published' : 'draft', reviewNote } });
    }
    if (user.role !== 'organizer' || !await canManageEvent(event, user._id)) return replyError('Organizer access is required.', 403);

    if (action === 'save') {
      if (event.status !== 'draft') return replyError('Only a draft can be edited.', 409);
      const input = readEventInput(body);
      if (typeof input === 'string') return replyError(input);
      if (!owner && String(input.organizationId) !== String(event.organizationId)) return replyError('Only the event owner can move it to another calendar.', 403);
      if (input.organizationId && !await Organization.exists({ _id: input.organizationId, ...managedCalendars(user._id) })) {
        return replyError('Choose a calendar you manage.', 403);
      }
      const { organizationId, registrationDeadline, ...details } = input;
      return update({
        $set: { ...details, ...(organizationId && { organizationId }), ...(registrationDeadline && { registrationDeadline }) },
        $unset: { ...(!organizationId && { organizationId: 1 }), ...(!registrationDeadline && { registrationDeadline: 1 }) },
      });
    }
    if (action === 'request-review') {
      if (event.status !== 'draft') return replyError('Only a draft can be submitted.', 409);
      if (event.endDate.getTime() <= Date.now()) return replyError('Update the dates before requesting review.');
      return update({ $set: { status: 'review', reviewNote: '' } });
    }
    if (!isPublicEvent(event.status)) return replyError('Publish the event first.', 409);
    if (action === 'referral') {
      const label = typeof body.label === 'string' ? body.label.trim().slice(0, 80) : '';
      if (!label) return replyError('Give this referral link a label.');
      if ((event.referrals?.length ?? 0) >= 30) return replyError('This event already has 30 referral links.');
      return update({ $push: { referrals: { code: newCode(), label, visits: 0 } } });
    }
    if (eventPhase(event) !== 'past') return replyError('This action is available after the event ends.', 409);
    if (action === 'issue-certificates') {
      return update({ $set: { certificatesIssuedAt: event.certificatesIssuedAt || new Date() } });
    }
    if (action === 'publish-results') {
      const ids: unknown[] = Array.isArray(body.winners) ? [...new Set(body.winners as unknown[])] : [];
      if (ids.length > 10 || ids.some(item => typeof item !== 'string' || !Types.ObjectId.isValid(item))) {
        return replyError('Select up to ten valid submissions.');
      }
      const submissions = await Submission.find({ eventId: id, _id: { $in: ids } }).select('_id');
      if (submissions.length !== ids.length) return replyError('Choose submissions from this event.');
      return update({ $set: { winnerIds: ids, resultsPublishedAt: new Date() } });
    }
    return replyError('Choose a valid event action.');
  } catch (error) {
    console.error('Manage event:', error);
    return replyError('Could not update the event.', 500);
  }
}
