import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event, Registration, Team, Submission, Notification } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized. Please login.' }, { status: 401 });
    }

    const { id: eventId } = await context.params;
    await dbConnect();

    // Check if event exists
    const event = await Event.findById(eventId);
    if (!event) {
      return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }

    // Check if registered
    const registration = await Registration.findOne({ eventId, userId: user._id });
    if (!registration || !registration.teamId) {
      return NextResponse.json(
        { error: 'You must be registered and part of a team to make submissions.' },
        { status: 400 }
      );
    }

    // Check team membership
    const team = await Team.findById(registration.teamId);
    if (!team || !team.members.includes(user._id)) {
      return NextResponse.json(
        { error: 'You are not recognized as a member of this team.' },
        { status: 403 }
      );
    }

    const { githubUrl, demoUrl, roundId, files } = await req.json();

    if (!githubUrl && !demoUrl && (!files || files.length === 0)) {
      return NextResponse.json(
        { error: 'You must provide at least a GitHub URL, a Demo Video URL, or project files.' },
        { status: 400 }
      );
    }

    // Upsert submission (allow updating submission for same round)
    const filter = { eventId: event._id, teamId: team._id, roundId: roundId || 'r2' };
    const update = {
      githubUrl: githubUrl || '',
      demoUrl: demoUrl || '',
      files: files || [],
      createdAt: new Date(),
    };

    const submission = await Submission.findOneAndUpdate(
      filter,
      { $set: update },
      { upsert: true, new: true }
    );

    // Notify all members
    for (const memberId of team.members) {
      await Notification.create({
        userId: memberId,
        title: 'Project Submitted',
        message: `Your team "${team.name}" submitted files for round "${roundId || 'r2'}" in "${event.title}".`,
        read: false,
        createdAt: new Date(),
      });
    }

    return NextResponse.json(
      { message: 'Submission uploaded successfully', submission },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Submission API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit project' }, { status: 500 });
  }
}
