import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import { Event, Registration, Notification } from '@/lib/models';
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

    // Check if already registered
    const existingRegistration = await Registration.findOne({ eventId, userId: user._id });
    if (existingRegistration) {
      return NextResponse.json(
        { error: 'You are already registered for this event.' },
        { status: 400 }
      );
    }

    // Check capacity
    const currentRegistrationCount = await Registration.countDocuments({ eventId, status: 'approved' });
    if (event.capacity && currentRegistrationCount >= event.capacity) {
      return NextResponse.json(
        { error: 'Event capacity has been reached.' },
        { status: 400 }
      );
    }

    // Extract custom form responses
    const { responses } = await req.json();

    // Validate required questions
    const registrationResponses = new Map<string, string>();
    if (event.registrationForm && event.registrationForm.length > 0) {
      for (const field of event.registrationForm) {
        const userValue = responses?.[field.label];
        if (field.required && (!userValue || userValue.toString().trim() === '')) {
          return NextResponse.json(
            { error: `Registration question "${field.label}" is required.` },
            { status: 400 }
          );
        }
        registrationResponses.set(field.label, userValue ? userValue.toString() : '');
      }
    }

    // Default status: Meetups are approved instantly, others might be pending or approved
    // Let's set standard events as instantly approved, and Hackathons/CTFs as approved as well for better UX
    const regStatus = 'approved';

    // Create Registration
    const registration = await Registration.create({
      eventId: event._id,
      userId: user._id,
      status: regStatus,
      responses: registrationResponses,
      createdAt: new Date(),
    });

    // Create notification
    await Notification.create({
      userId: user._id,
      title: 'Registration Successful',
      message: `Your registration for "${event.title}" has been completed successfully!`,
      read: false,
      createdAt: new Date(),
    });

    return NextResponse.json(
      {
        message: 'Successfully registered for this event',
        registration,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Registration API error:', error);
    return NextResponse.json({ error: error.message || 'Failed to complete registration' }, { status: 500 });
  }
}
