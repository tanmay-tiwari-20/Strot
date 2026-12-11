import dbConnect from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { Announcement, Event, Registration, Submission, Team } from '@/lib/models';
import { eventPhase, isCompetition, isPublicEvent } from '@/lib/events';
import { replyError, trackEventVisit } from '@/lib/event-server';
import { canManageEvent } from '@/lib/hosting';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    await dbConnect();
    const [event, viewer] = await Promise.all([
      Event.findOne({ slug }).select('-referrals -views')
        .populate('organizerId', 'name image').populate('organizationId', 'name slug logo description website').lean(),
      getCurrentUser(),
    ]);
    if (!event) return replyError('Event not found.', 404);
    const canManage = !!viewer && viewer.role === 'organizer' && await canManageEvent(event, viewer._id);
    if (!isPublicEvent(event.status) && !canManage && !viewer?.canReviewEvents) return replyError('Event not found.', 404);
    const showResults = !!event.resultsPublishedAt || (event.resultsPublishedAt === undefined && eventPhase(event) === 'past');
    const url = new URL(req.url);
    if (isPublicEvent(event.status) && url.searchParams.get('visit') === '1') {
      await trackEventVisit(event._id, url.searchParams.get('ref')).catch(error => console.error('Count event visit:', error));
    }

    const [announcements, userRegistration, registrationCount, submissions] = await Promise.all([
      Announcement.find({ eventId: event._id }).sort({ createdAt: -1 }).select('title content createdAt').lean(),
      viewer ? Registration.findOne({ eventId: event._id, userId: viewer._id }).lean() : null,
      Registration.countDocuments({ eventId: event._id, status: 'approved' }),
      showResults && isCompetition(event.type)
        ? Submission.find({ eventId: event._id }).select('teamId score roundId githubUrl demoUrl')
          .populate('teamId', 'name').sort({ score: -1 }).lean()
        : [],
    ]);
    const userTeam = userRegistration?.teamId && userRegistration.status === 'approved'
      ? await Team.findOne({ _id: userRegistration.teamId, eventId: event._id, members: viewer?._id })
        .populate('members', 'name').lean()
      : null;
    const ownSubmissions = userTeam
      ? await Submission.find({ eventId: event._id, teamId: userTeam._id })
        .select(showResults || canManage ? 'roundId githubUrl demoUrl score feedback' : 'roundId githubUrl demoUrl').lean()
      : [];
    const { reviewNote, ...publicEvent } = event;
    return Response.json({
      event: { ...publicEvent, ...(canManage || viewer?.canReviewEvents ? { reviewNote } : {}), registrationCount },
      registrationCount, announcements, userRegistration, userTeam, submissions, ownSubmissions, canManage,
      viewer: viewer ? { name: viewer.name, email: viewer.email } : null,
    });
  } catch (error) {
    console.error('Fetch event:', error);
    return replyError('Could not load the event.', 500);
  }
}
