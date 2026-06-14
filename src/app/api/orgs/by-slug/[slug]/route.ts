import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Organization, Event } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    await dbConnect();

    // 1. Fetch organization
    const org = await Organization.findOne({ slug });
    if (!org) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // 2. Fetch events hosted by this organization
    const events = await Event.find({ organizationId: org._id, status: 'published' })
      .sort({ startDate: 1 })
      .populate('organizerId', 'name image');

    // 3. Check if user is following/member
    const user = await getCurrentUser();
    let isFollowing = false;
    let isMember = false;

    if (user) {
      isFollowing = org.followers.includes(user._id as any);
      isMember = org.members.includes(user._id as any);
    }

    return NextResponse.json(
      {
        org,
        events,
        isFollowing,
        isMember,
        stats: {
          eventCount: events.length,
          followerCount: org.followers.length,
          memberCount: org.members.length,
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Fetch organization profile error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch organization profile' },
      { status: 500 }
    );
  }
}
