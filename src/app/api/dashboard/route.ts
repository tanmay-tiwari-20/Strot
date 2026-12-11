import { Event, Registration, Team, Submission, Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { replyError } from '@/lib/event-server';
import { managedCalendars } from '@/lib/hosting';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return replyError('Sign in to open the organizer console.', 401);
  if (user.role !== 'organizer') return replyError('Enable hosting to open the organizer console.', 403);

  try {
    const orgs = await Organization.find(managedCalendars(user._id)).select('name slug description website logo').sort('name').lean();
    const events = await Event.find({
      $or: [{ organizerId: user._id }, { organizationId: { $in: orgs.map(org => org._id) } }],
    }).sort('-createdAt').populate('organizationId', 'name slug logo').lean();
    const eventIds = events.map(event => event._id);
    const [registrations, teams, submissions] = await Promise.all([
      Registration.find({ eventId: { $in: eventIds } }).populate('userId', 'name email').populate('teamId', 'name').sort('-createdAt').lean(),
      Team.find({ eventId: { $in: eventIds } }).populate('members', 'name').lean(),
      Submission.find({ eventId: { $in: eventIds } }).populate('teamId', 'name').sort('-createdAt').lean(),
    ]);
    const analytics = {
      totalEvents: events.length,
      totalRegistrations: registrations.length,
      approvedRegistrations: registrations.filter(registration => registration.status === 'approved').length,
      totalTeams: teams.length,
      totalSubmissions: submissions.length,
    };
    return Response.json({ orgs, events, registrations, teams, submissions, analytics, canReviewEvents: !!user.canReviewEvents });
  } catch (error) {
    console.error('Organizer console:', error);
    return replyError('Could not load the organizer console.', 500);
  }
}
