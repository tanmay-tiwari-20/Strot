import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event, Registration, Team, Announcement, Submission } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await dbConnect();

    // 1. Fetch Event
    const event = await Event.findOne({ slug })
      .populate('organizerId', 'name email bio image socialLinks')
      .populate('organizationId', 'name slug logo description website socialLinks');

    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    // 2. Fetch Announcements
    const announcements = await Announcement.find({ eventId: event._id })
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name');

    // 3. Check current user's registration & team
    let userRegistration = null;
    let userTeam = null;
    const user = await getCurrentUser();

    if (user) {
      userRegistration = await Registration.findOne({
        eventId: event._id,
        userId: user._id,
      });

      if (userRegistration?.teamId) {
        userTeam = await Team.findById(userRegistration.teamId)
          .populate('members', 'name email bio')
          .populate('leaderId', 'name email');
      }
    }

    // 4. If hackathon, fetch teams & submissions for public showcase
    let submissions: any[] = [];
    if (event.type === 'hackathon') {
      submissions = await Submission.find({ eventId: event._id })
        .populate({
          path: 'teamId',
          select: 'name members',
          populate: { path: 'members', select: 'name' }
        })
        .sort({ score: -1 });
    }

    // 5. Total registration count
    const registrationCount = await Registration.countDocuments({
      eventId: event._id,
      status: 'approved',
    });

    return NextResponse.json(
      {
        event,
        announcements,
        userRegistration,
        userTeam,
        submissions,
        registrationCount,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Fetch event detail error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch event detail' },
      { status: 500 }
    );
  }
}
