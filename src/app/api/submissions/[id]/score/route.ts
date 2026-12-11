import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Event, Submission } from '@/lib/models';
import { canManageEvent } from '@/lib/hosting';
import { replyError } from '@/lib/event-server';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'organizer') return replyError('Organizer access is required.', 403);
  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) return replyError('Submission not found.', 404);
  try {
    const { score, feedback } = await req.json();
    if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 100) return replyError('Enter a score between 0 and 100.');
    const submission = await Submission.findById(id);
    if (!submission) return replyError('Submission not found.', 404);
    const event = await Event.findById(submission.eventId);
    if (!event || !await canManageEvent(event, user._id)) return replyError('Organizer access is required.', 403);
    submission.score = score;
    submission.feedback = typeof feedback === 'string' ? feedback.trim().slice(0, 3000) : '';
    await submission.save();
    return Response.json({ submission });
  } catch (error) {
    console.error('Score submission:', error);
    return replyError('Could not save the score.', 500);
  }
}
