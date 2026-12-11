import { createHash } from 'node:crypto';
import { Types } from 'mongoose';
import { getCurrentUser } from '@/lib/auth';
import { Event, Registration, Team, Submission, Notification } from '@/lib/models';
import { isCompetition, safeUrl, submissionOpen } from '@/lib/events';
import { replyError } from '@/lib/event-server';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to submit a project.', 401);
  const { id: eventId } = await params;
  if (!Types.ObjectId.isValid(eventId)) return replyError('Event not found.', 404);
  try {
    const [event, registration] = await Promise.all([
      Event.findById(eventId),
      Registration.findOne({ eventId, userId: user._id, status: 'approved' }).select('teamId'),
    ]);
    if (!event || event.status !== 'published' || !isCompetition(event.type)) return replyError('Submissions are unavailable for this event.', 404);
    if (!registration?.teamId) return replyError('Join or create a team to submit.', 403);
    const team = await Team.findOne({ _id: registration.teamId, eventId, members: user._id });
    if (!team) return replyError('Join or create a team to submit.', 403);
    const body = await req.json();
    const round = event.rounds.find(item => item.id === body?.roundId);
    if (!round || !submissionOpen(round) || event.endDate.getTime() <= Date.now()) {
      return replyError('This submission window is closed.', 409);
    }
    const githubUrl = safeUrl(body.githubUrl);
    const demoUrl = safeUrl(body.demoUrl);
    const files = Array.isArray(body.files) ? body.files.slice(0, 10).map(safeUrl).filter(Boolean) : [];
    if ((!githubUrl && !demoUrl && !files.length) || (body.githubUrl && !githubUrl) || (body.demoUrl && !demoUrl)) {
      return replyError('Add at least one valid project link.');
    }
    const filter = { eventId, teamId: team._id, roundId: round.id };
    const existing = await Submission.findOne(filter).select('_id');
    const submissionId = existing?._id ?? new Types.ObjectId(createHash('sha256').update(String(team._id) + ':' + round.id).digest('hex').slice(0, 24));
    const submission = await Submission.findOneAndUpdate({ _id: submissionId }, {
      $setOnInsert: filter,
      $set: { githubUrl, demoUrl, files },
    }, { upsert: true, new: true }).select('-score -feedback');

    await Notification.insertMany(team.members.map(userId => ({
      userId, title: 'Project saved', message: team.name + ' saved a submission for ' + round.name + '.',
    }))).catch(error => console.error('Submission notification:', error));
    return Response.json({ submission }, { status: existing ? 200 : 201 });
  } catch (error) {
    console.error('Submit project:', error);
    return replyError('Could not save the submission.', 500);
  }
}
