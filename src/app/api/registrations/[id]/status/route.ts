import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Registration, Event, Notification } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'organizer') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const { id: registrationId } = await context.params;
    const { status } = await req.json();

    if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
    }

    await dbConnect();

    // Check registration exists
    const reg = await Registration.findById(registrationId).populate('eventId');
    if (!reg) {
      return NextResponse.json({ error: 'Registration not found' }, { status: 404 });
    }

    const event = reg.eventId as any;
    // Check if current user is organizer of the event
    if (event.organizerId.toString() !== user._id.toString()) {
      return NextResponse.json({ error: 'Forbidden. You do not own this event.' }, { status: 403 });
    }

    reg.status = status;
    await reg.save();

    // Create Notification for the attendee
    await Notification.create({
      userId: reg.userId,
      title: `Registration ${status === 'approved' ? 'Approved' : 'Updated'}`,
      message: `Your registration for "${event.title}" has been ${status}.`,
      read: false,
      createdAt: new Date(),
    });

    return NextResponse.json({ message: 'Registration status updated successfully', reg }, { status: 200 });
  } catch (error: any) {
    console.error('Update registration status error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update status' }, { status: 500 });
  }
}
