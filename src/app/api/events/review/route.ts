import { getCurrentUser } from '@/lib/auth';
import { Event } from '@/lib/models';
import { replyError } from '@/lib/event-server';

export async function GET() {
  const user = await getCurrentUser();
  if (!user?.canReviewEvents) return replyError('Event reviewer access is required.', 403);
  try {
    const events = await Event.find({ status: 'review' }).sort('startDate')
      .populate('organizerId', 'name').populate('organizationId', 'name slug').lean();
    return Response.json({ events });
  } catch (error) {
    console.error('Review queue:', error);
    return replyError('Could not load the review queue.', 500);
  }
}
