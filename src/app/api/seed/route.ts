import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/db';
import {
  User,
  Organization,
  Event,
  Registration,
  Team,
  Submission,
  Announcement,
  Notification
} from '@/lib/models';
import { hashPassword } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(req.url);
    const force = searchParams.get('force') === 'true';

    // Check if we already have data
    const userCount = await User.countDocuments();
    if (userCount > 0 && !force) {
      return NextResponse.json({
        message: 'Database is already seeded. Access /api/seed?force=true to reset and re-seed.',
        seeded: false,
      });
    }

    // 1. Clear existing database
    await User.deleteMany({});
    await Organization.deleteMany({});
    await Event.deleteMany({});
    await Registration.deleteMany({});
    await Team.deleteMany({});
    await Submission.deleteMany({});
    await Announcement.deleteMany({});
    await Notification.deleteMany({});

    // 2. Create Users
    const hashedPassword = await hashPassword('password123');
    
    const organizerUser = await User.create({
      name: 'Alex Rivers',
      email: 'organizer@strot.build',
      password: hashedPassword,
      role: 'organizer',
      bio: 'Tech community builder & Senior Developer relations manager at Vercel. Organizing tech events since 2020.',
      socialLinks: { twitter: 'alex_builds', github: 'alexrivers', website: 'https://strot.build' },
      createdAt: new Date(),
    });

    const attendeeUser = await User.create({
      name: 'Devin Coder',
      email: 'user@strot.build',
      password: hashedPassword,
      role: 'user',
      bio: 'Computer Science undergrad. Passionate about Next.js, Rust, and building cool micro-SaaS products.',
      socialLinks: { twitter: 'devin_codes', github: 'devincoder', website: '' },
      createdAt: new Date(),
    });

    const demoUser2 = await User.create({
      name: 'Sarah Chen',
      email: 'sarah@strot.build',
      password: hashedPassword,
      role: 'user',
      bio: 'Full stack engineer. Enjoys participating in hackathons and building UI components.',
      socialLinks: { twitter: 'sarah_codes', github: 'schen' },
      createdAt: new Date(),
    });

    // 3. Create Organizations
    const apexOrg = await Organization.create({
      name: 'Apex Devs',
      slug: 'apex-devs',
      logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80',
      description: 'A premium developer community focusing on advanced web frameworks, systems programming, and production-ready applications.',
      website: 'https://apexdevs.org',
      socialLinks: { twitter: 'apex_devs', github: 'apexdevs' },
      members: [organizerUser._id],
      followers: [attendeeUser._id, demoUser2._id],
      createdAt: new Date(),
    });

    const securityOrg = await Organization.create({
      name: 'Cyber Security Guild',
      slug: 'sec-guild',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=150&h=150&fit=crop&q=80',
      description: 'A collegiate cybersecurity collective organizing CTFs, workshops on penetration testing, and secure development standards.',
      website: 'https://secguild.edu',
      socialLinks: { twitter: 'sec_guild', github: 'secguild' },
      members: [organizerUser._id],
      followers: [attendeeUser._id],
      createdAt: new Date(),
    });

    // 4. Create Events
    const now = new Date();
    
    // Event 1: Meetup/Workshop
    const workshopEvent = await Event.create({
      title: 'Next.js 15 & React 19 Deep Dive',
      slug: 'nextjs-deep-dive',
      description: `Join us for an intensive technical workshop on **Next.js 15** and **React 19 Server Components**.
      
### What we will cover:
- Server Components vs Client Components.
- Advanced routing patterns with Parallel & Intercepting routes.
- React Server Actions & state optimistic updates.
- Performance optimization, partial pre-rendering (PPR), and static exports.
      
### Agenda:
- **6:00 PM**: Networking & Refreshments
- **6:30 PM**: Deep Dive Presentation
- **7:30 PM**: Live Coding Session (building a real app)
- **8:30 PM**: QA & Social Hour`,
      banner: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&h=450&fit=crop&q=80',
      type: 'workshop',
      organizerId: organizerUser._id,
      organizationId: apexOrg._id,
      startDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2), // 2 days in future
      endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2 + 1000 * 60 * 60 * 3), // +3 hours
      location: 'Vercel HQ, San Francisco, CA',
      isOnline: false,
      capacity: 50,
      registrationForm: [
        { label: 'GitHub Profile', type: 'url', required: true },
        { label: 'Dietary Restrictions', type: 'text', required: false },
      ],
      rounds: [],
      status: 'published',
      createdAt: new Date(),
    });

    // Event 2: Hackathon
    const hackathonEvent = await Event.create({
      title: 'Apex Hackathon 2026: Build the Future',
      slug: 'apex-hackathon-2026',
      description: `A 48-hour virtual hackathon challenges you to build high-performance, developer-focused tooling or SaaS platforms.
      
### Themes:
- **Developer Experience**: Tooling, CLI, library wrappers, or dashboard systems.
- **AI-Native Applications**: Multi-agent systems, local LLM integrations, or code refactor tools.
- **Open Source Dev**: Essential utilities for modern web or mobile builders.

### Evaluation Criteria:
1. Technical Complexity & Engineering Quality
2. Design & User Experience (highly valued!)
3. Usefulness and Novelty

### Hackathon Rules:
- Teams of 1 to 4 members.
- Fresh code only (no pre-existing projects).
- Must submit a GitHub repository and a 2-minute demo video.`,
      banner: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&h=450&fit=crop&q=80',
      type: 'hackathon',
      organizerId: organizerUser._id,
      organizationId: apexOrg._id,
      startDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 5), // 5 days in future
      endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7), // 7 days in future
      location: 'Virtual / Discord Server',
      isOnline: true,
      capacity: 200,
      registrationForm: [
        { label: 'GitHub Profile', type: 'url', required: true },
        { label: 'Experience Level', type: 'text', required: true },
        { label: 'Looking for a Team?', type: 'checkbox', required: false },
      ],
      rounds: [
        { id: 'r1', name: 'Ideation & Team Formation', description: 'Submit project abstract and team list.', deadline: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 5 + 1000 * 60 * 60 * 12) },
        { id: 'r2', name: 'Final Submission', description: 'Submit working GitHub repo & video demo.', deadline: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 7) }
      ],
      status: 'published',
      createdAt: new Date(),
    });

    // Event 3: CTF
    const ctfEvent = await Event.create({
      title: 'ByteSized Jeopardy CTF',
      slug: 'bytesized-ctf',
      description: `A fast-paced, beginner-friendly Jeopardy-style CTF focusing on web exploitation, cryptography, reverse engineering, and forensics.
      
Hosted by the Cyber Security Guild. Teams can participate globally.
Top 3 teams will receive security certifications and credits.`,
      banner: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&h=450&fit=crop&q=80',
      type: 'ctf',
      organizerId: organizerUser._id,
      organizationId: securityOrg._id,
      startDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 1), // 1 day in future
      endDate: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 2), // 2 days in future
      location: 'Online Platform',
      isOnline: true,
      capacity: 300,
      registrationForm: [
        { label: 'CTFTime Nickname', type: 'text', required: false },
      ],
      rounds: [],
      status: 'published',
      createdAt: new Date(),
    });

    // 5. Create Registrations
    // Devin registers for workshop
    await Registration.create({
      eventId: workshopEvent._id,
      userId: attendeeUser._id,
      status: 'approved',
      responses: new Map([
        ['GitHub Profile', 'https://github.com/devincoder'],
        ['Dietary Restrictions', 'Vegan']
      ]),
      createdAt: new Date(),
    });

    // Devin registers for Hackathon
    const regDevinHack = await Registration.create({
      eventId: hackathonEvent._id,
      userId: attendeeUser._id,
      status: 'approved',
      responses: new Map([
        ['GitHub Profile', 'https://github.com/devincoder'],
        ['Experience Level', 'Intermediate (2 years Next.js)'],
        ['Looking for a Team?', 'true']
      ]),
      createdAt: new Date(),
    });

    // Sarah registers for Hackathon
    const regSarahHack = await Registration.create({
      eventId: hackathonEvent._id,
      userId: demoUser2._id,
      status: 'approved',
      responses: new Map([
        ['GitHub Profile', 'https://github.com/schen'],
        ['Experience Level', 'Advanced (Fullstack Lead)'],
        ['Looking for a Team?', 'true']
      ]),
      createdAt: new Date(),
    });

    // 6. Create Team for Hackathon
    const apexTeam = await Team.create({
      name: 'Apex Coders',
      eventId: hackathonEvent._id,
      leaderId: attendeeUser._id,
      members: [attendeeUser._id, demoUser2._id],
      createdAt: new Date(),
    });

    // Link team back to registrations
    regDevinHack.teamId = apexTeam._id;
    await regDevinHack.save();
    regSarahHack.teamId = apexTeam._id;
    await regSarahHack.save();

    // 7. Create Submission for team
    await Submission.create({
      eventId: hackathonEvent._id,
      teamId: apexTeam._id,
      roundId: 'r2',
      githubUrl: 'https://github.com/devincoder/strot-saas',
      demoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      files: ['https://strot-bucket.s3.amazonaws.com/submissions/apex_coders_design.pdf'],
      score: 95,
      feedback: 'Excellent clean layout and extremely solid database architecture. Well done!',
      createdAt: new Date(),
    });

    // 8. Create Announcements
    await Announcement.create({
      eventId: workshopEvent._id,
      title: 'Location Detail Update & Parking Instructions',
      content: `Hey everyone! Excited for the Next.js 15 workshop in two days.
      
Please note that check-in starts at **5:45 PM** in the main lobby of Vercel HQ.
If you are driving, parking is validated at the 5th St Garage. Look forward to seeing you all there!`,
      createdBy: organizerUser._id,
      createdAt: new Date(),
    });

    await Announcement.create({
      eventId: hackathonEvent._id,
      title: 'Discord Server Released & Team Formation Active!',
      content: `Welcome to the hackathon! We have launched the official Discord workspace.
      
Join here: **https://discord.gg/strot-hackathon**
      
Head over to the \`#team-finder\` channel if you are still looking for partners, or use Strot's built-in Team page to create and share your invite codes.`,
      createdBy: organizerUser._id,
      createdAt: new Date(),
    });

    // 9. Create Notifications
    await Notification.create({
      userId: attendeeUser._id,
      title: 'Registration Approved',
      message: 'Your RSVP for Next.js 15 & React 19 Deep Dive has been approved!',
      read: false,
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: 'Database seeded successfully.',
      seeded: true,
      credentials: {
        organizer: { email: 'organizer@strot.build', password: 'password123' },
        user: { email: 'user@strot.build', password: 'password123' },
      },
    });
  } catch (error: any) {
    console.error('Seeding error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred during seeding' },
      { status: 500 }
    );
  }
}
