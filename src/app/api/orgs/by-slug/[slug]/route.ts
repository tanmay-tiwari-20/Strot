import dbConnect from '@/lib/db';
import { Event, Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { publicStatuses } from '@/lib/events';
import { registrationCounts, replyError } from '@/lib/event-server';

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    await dbConnect();
    const [organization, viewer] = await Promise.all([Organization.findOne({ slug }).lean(), getCurrentUser()]);
    if (!organization) return replyError('Calendar not found.', 404);
    const { followers, members } = organization;
    const { _id, name, slug: calendarSlug, description, logo, website } = organization;
    const events = await Event.find({ organizationId: _id, status: { $in: publicStatuses } })
      .select('-reviewNote -views -referrals').populate('organizerId', 'name').sort('startDate').lean();
    const counts = await registrationCounts(events.map(event => event._id));
    return Response.json({
      org: { _id, name, slug: calendarSlug, description, logo, website, followerCount: followers.length },
      events: events.map(event => ({ ...event, registrationCount: counts.get(String(event._id)) ?? 0 })),
      isFollowing: followers.some(id => String(id) === String(viewer?._id)),
      isMember: members.some(id => String(id) === String(viewer?._id)),
      stats: { eventCount: events.length, followerCount: followers.length, memberCount: members.length },
    });
  } catch (error) {
    console.error('Calendar profile:', error);
    return replyError('Could not load this calendar.', 500);
  }
}
