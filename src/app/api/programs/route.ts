import { getCurrentUser } from '@/lib/auth';
import { Announcement, Event, Notification, Registration, Submission, Team } from '@/lib/models';
import { eventPhase, publicStatuses } from '@/lib/events';
import { newCode, replyError } from '@/lib/event-server';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to see your programs.', 401);
  try {
    const registrations = await Registration.find({ userId: user._id }).sort({ createdAt: -1 }).lean();
    const eventIds = registrations.map(item => item.eventId);
    const teamIds = registrations.filter(item => item.status === 'approved').flatMap(item => item.teamId ? [item.teamId] : []);
    const [events, teams, submissions, announcements, notifications] = await Promise.all([
      Event.find({ _id: { $in: eventIds }, status: { $in: publicStatuses } }).select('-reviewNote -views -referrals')
        .populate('organizationId', 'name slug').lean(),
      Team.find({ _id: { $in: teamIds }, members: user._id }).populate('members', 'name').lean(),
      Submission.find({ eventId: { $in: eventIds }, teamId: { $in: teamIds } }).sort('-createdAt').lean(),
      Announcement.find({ eventId: { $in: eventIds } }).select('title content createdAt eventId').sort('-createdAt').limit(250).lean(),
      Notification.find({ userId: user._id }).sort('-createdAt').limit(8).lean(),
    ]);
    const eventsById = new Map(events.map(event => [String(event._id), event]));
    const teamsById = new Map(teams.map(team => [String(team._id), team]));
    const programs = await Promise.all(registrations.flatMap(registration => {
      const event = eventsById.get(String(registration.eventId));
      if (!event) return [];
      return [(async () => {
        if (registration.status === 'approved' && !event.isOnline && !registration.entryCode && eventPhase(event) !== 'past') {
          const updated = await Registration.findOneAndUpdate({ _id: registration._id, status: 'approved', entryCode: null },
            { $set: { entryCode: newCode() } }, { new: true }).select('entryCode').lean();
          const current = updated ?? await Registration.findById(registration._id).select('entryCode').lean();
          registration.entryCode = current?.entryCode;
        }
        if (registration.status !== 'approved') registration.entryCode = undefined;
        const team = teamsById.get(String(registration.teamId));
        const resultsVisible = !!event.resultsPublishedAt || (event.resultsPublishedAt === undefined && eventPhase(event) === 'past');
        const teamSubmissions = team ? submissions.filter(item => String(item.teamId) === String(team._id) && String(item.eventId) === String(event._id)) : [];
        return {
          event, registration, team,
          submissions: teamSubmissions.map(({ score, feedback, ...submission }) => resultsVisible ? { ...submission, score, feedback } : submission),
          announcements: announcements.filter(item => String(item.eventId) === String(event._id)).slice(0, 3),
        };
      })()];
    }));
    return Response.json({ name: user.name, organizer: user.role === 'organizer', programs, notifications });
  } catch (error) {
    console.error('My programs:', error);
    return replyError('Could not load your programs.', 500);
  }
}
