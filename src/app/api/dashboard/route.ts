import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event, Registration, Team, Submission, Organization } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'organizer') {
      return NextResponse.json({ error: 'Unauthorized. Organizers only.' }, { status: 403 });
    }

    await dbConnect();

    // 1. Fetch organizations owned by this organizer
    const orgs = await Organization.find({ members: user._id });

    // 2. Fetch events created by this organizer
    const events = await Event.find({ organizerId: user._id })
      .sort({ startDate: -1 })
      .populate('organizationId', 'name slug');

    const eventIds = events.map(e => e._id);

    // 3. Fetch registrations for these events
    const registrations = await Registration.find({ eventId: { $in: eventIds } })
      .populate('eventId', 'title type')
      .populate('userId', 'name email image')
      .populate('teamId', 'name')
      .sort({ createdAt: -1 });

    // 4. Fetch teams for these events
    const teams = await Team.find({ eventId: { $in: eventIds } })
      .populate('eventId', 'title')
      .populate('leaderId', 'name')
      .populate('members', 'name email');

    // 5. Fetch submissions for these events
    const submissions = await Submission.find({ eventId: { $in: eventIds } })
      .populate('eventId', 'title')
      .populate({
        path: 'teamId',
        select: 'name members',
        populate: { path: 'members', select: 'name' }
      })
      .sort({ createdAt: -1 });

    // 6. Calculate total analytics metrics
    const analytics = {
      totalEvents: events.length,
      totalRegistrations: registrations.length,
      approvedRegistrations: registrations.filter(r => r.status === 'approved').length,
      totalTeams: teams.length,
      totalSubmissions: submissions.length,
    };

    return NextResponse.json(
      {
        orgs,
        events,
        registrations,
        teams,
        submissions,
        analytics,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Fetch dashboard details error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}
