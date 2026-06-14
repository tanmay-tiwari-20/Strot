import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event, Registration, Team, Notification } from '@/lib/models';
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
    if (!registration) {
      return NextResponse.json(
        { error: 'You must register for the event first before forming a team.' },
        { status: 400 }
      );
    }

    if (registration.teamId) {
      return NextResponse.json(
        { error: 'You are already in a team for this event.' },
        { status: 400 }
      );
    }

    const { action, teamName, teamId } = await req.json();

    if (action === 'create') {
      if (!teamName || teamName.trim() === '') {
        return NextResponse.json({ error: 'Team name is required.' }, { status: 400 });
      }

      // Check if team name already taken for this event
      const nameExists = await Team.findOne({ eventId, name: { $regex: new RegExp(`^${teamName.trim()}$`, 'i') } });
      if (nameExists) {
        return NextResponse.json({ error: 'A team with this name already exists for this event.' }, { status: 400 });
      }

      // Create Team
      const team = await Team.create({
        name: teamName.trim(),
        eventId: event._id,
        leaderId: user._id,
        members: [user._id],
        createdAt: new Date(),
      });

      // Update Registration
      registration.teamId = team._id;
      await registration.save();

      // Notify User
      await Notification.create({
        userId: user._id,
        title: 'Team Created',
        message: `You created team "${team.name}" for "${event.title}".`,
        read: false,
        createdAt: new Date(),
      });

      return NextResponse.json(
        { message: 'Team created successfully', team },
        { status: 201 }
      );
    } else if (action === 'join') {
      if (!teamId) {
        return NextResponse.json({ error: 'Team ID is required to join.' }, { status: 400 });
      }

      // Find Team
      const team = await Team.findById(teamId);
      if (!team || team.eventId.toString() !== eventId) {
        return NextResponse.json({ error: 'Team not found or belongs to another event.' }, { status: 404 });
      }

      // Check capacity: e.g. Max 4 members
      if (team.members.length >= 4) {
        return NextResponse.json({ error: 'This team is already full (maximum 4 members).' }, { status: 400 });
      }

      // Add to team members
      team.members.push(user._id);
      await team.save();

      // Update Registration
      registration.teamId = team._id;
      await registration.save();

      // Notify User
      await Notification.create({
        userId: user._id,
        title: 'Joined Team',
        message: `You joined team "${team.name}" for "${event.title}".`,
        read: false,
        createdAt: new Date(),
      });

      // Notify Leader
      await Notification.create({
        userId: team.leaderId,
        title: 'New Team Member',
        message: `${user.name} joined your team "${team.name}".`,
        read: false,
        createdAt: new Date(),
      });

      return NextResponse.json(
        { message: 'Successfully joined team', team },
        { status: 200 }
      );
    } else {
      return NextResponse.json({ error: 'Invalid action. Must be create or join.' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Team API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to perform team action' }, { status: 500 });
  }
}
