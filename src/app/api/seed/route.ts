import { NextResponse } from 'next/server';
import type { Types } from 'mongoose';
import dbConnect from '@/lib/db';
import {
  User,
  Organization,
  Event,
  Registration,
  Team,
  Submission,
  Announcement,
  Notification,
} from '@/lib/models';
import { hashPassword } from '@/lib/auth';

// Time helpers (relative to "now" so the dataset always has past/future events)
const DAY = 1000 * 60 * 60 * 24;
const HOUR = 1000 * 60 * 60;

export async function POST() {
  const localDatabase = /^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?\/[a-z0-9_-]+(?:\?|$)/i.test(process.env.MONGODB_URI ?? '');
  if (process.env.NODE_ENV !== 'development' || process.env.STROT_ENABLE_DEMO_SEED !== 'true' || !localDatabase) {
    return NextResponse.json({ error: 'Demo data is unavailable.' }, { status: 404 });
  }
  try {
    await dbConnect();

    const counts = await Promise.all([User, Organization, Event, Registration, Team, Submission, Announcement, Notification]
      .map(model => model.estimatedDocumentCount()));
    if (counts.some(count => count > 0)) {
      return NextResponse.json({
        message: 'Demo data can only be added to an empty local database.',
        seeded: false,
      }, { status: 409 });
    }

    const now = new Date();
    const pw = await hashPassword('password123');

    // ========================================================
    // 2. USERS — organizers (admins) + attendees
    // ========================================================
    const [
      alex, // primary organizer
      maya, // organizer
      raj, // organizer
      devin, // attendee
      sarah, // attendee
      leo, // attendee
      nina, // attendee
      omar, // attendee
      priya, // attendee
      tom, // attendee
    ] = await User.create([
      {
        name: 'Alex Rivers', email: 'organizer@strot.build', password: pw, role: 'organizer', canReviewEvents: true,
        image: 'https://i.pravatar.cc/150?img=12',
        bio: 'Tech community builder & DevRel manager. Organizing developer events since 2020.',
        socialLinks: { twitter: 'alex_builds', github: 'alexrivers', website: 'https://strot.build' },
      },
      {
        name: 'Maya Patel', email: 'maya@strot.build', password: pw, role: 'organizer',
        image: 'https://i.pravatar.cc/150?img=45',
        bio: 'Cybersecurity instructor and CTF author. Runs collegiate security programs.',
        socialLinks: { twitter: 'maya_sec', github: 'mayapatel' },
      },
      {
        name: 'Raj Malhotra', email: 'raj@strot.build', password: pw, role: 'organizer',
        image: 'https://i.pravatar.cc/150?img=33',
        bio: 'Founder of a campus AI club. Loves shipping student hackathons.',
        socialLinks: { twitter: 'raj_ai', github: 'rajm' },
      },
      {
        name: 'Devin Coder', email: 'user@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=8',
        bio: 'CS undergrad. Into Next.js, Rust, and micro-SaaS.',
        socialLinks: { twitter: 'devin_codes', github: 'devincoder' },
      },
      {
        name: 'Sarah Chen', email: 'sarah@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=20',
        bio: 'Full-stack engineer. Hackathon regular and UI tinkerer.',
        socialLinks: { twitter: 'sarah_codes', github: 'schen' },
      },
      {
        name: 'Leo Martins', email: 'leo@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=15',
        bio: 'Backend developer focused on distributed systems and Go.',
        socialLinks: { github: 'leomartins' },
      },
      {
        name: 'Nina Alvarez', email: 'nina@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=31',
        bio: 'Security researcher. CTF crypto & forensics specialist.',
        socialLinks: { twitter: 'nina_crypts', github: 'ninaalv' },
      },
      {
        name: 'Omar Said', email: 'omar@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=52',
        bio: 'Mobile engineer (Flutter/Swift). Building accessibility tools.',
        socialLinks: { github: 'omarsaid' },
      },
      {
        name: 'Priya Nair', email: 'priya@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=44',
        bio: 'Data scientist exploring LLM tooling and ML ops.',
        socialLinks: { twitter: 'priya_ml', github: 'priyanair' },
      },
      {
        name: 'Tom Becker', email: 'tom@strot.build', password: pw, role: 'user',
        image: 'https://i.pravatar.cc/150?img=60',
        bio: 'Frontend developer and design-systems enthusiast.',
        socialLinks: { github: 'tombecker' },
      },
    ]);

    // ========================================================
    // 3. ORGANIZATIONS
    // ========================================================
    const [apexOrg, securityOrg, aiOrg] = await Organization.create([
      {
        name: 'Apex Devs', slug: 'apex-devs',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150&h=150&fit=crop&q=80',
        description: 'A premium developer community focused on advanced web frameworks, systems programming, and production-ready apps.',
        website: 'https://apexdevs.org',
        socialLinks: { twitter: 'apex_devs', github: 'apexdevs' },
        members: [alex._id, raj._id],
        followers: [devin._id, sarah._id, leo._id, tom._id, priya._id],
      },
      {
        name: 'Cyber Security Guild', slug: 'sec-guild',
        logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=150&h=150&fit=crop&q=80',
        description: 'A collegiate cybersecurity collective organizing CTFs, pentesting workshops, and secure-development standards.',
        website: 'https://secguild.edu',
        socialLinks: { twitter: 'sec_guild', github: 'secguild' },
        members: [maya._id],
        followers: [devin._id, nina._id, omar._id],
      },
      {
        name: 'AI Builders Collective', slug: 'ai-builders',
        logo: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=150&h=150&fit=crop&q=80',
        description: 'A campus-driven group shipping AI-native applications, agent frameworks, and open ML tooling.',
        website: 'https://aibuilders.dev',
        socialLinks: { twitter: 'ai_builders', github: 'aibuilders' },
        members: [raj._id, alex._id],
        followers: [priya._id, sarah._id, leo._id, nina._id],
      },
    ]);

    // ========================================================
    // 4. EVENTS — one of every supported type
    // ========================================================
    const [
      workshopEvent,
      hackathonEvent,
      ctfEvent,
      meetupEvent,
      webinarEvent,
      conferenceEvent,
      pastHackathon,
    ] = await Event.create([
      {
        title: 'Next.js 16 & React 19 Deep Dive', slug: 'nextjs-deep-dive',
        description: `An intensive technical workshop on **Next.js 16** and **React 19 Server Components**.

### What we will cover:
- Server Components vs Client Components
- Parallel & intercepting routes
- Server Actions & optimistic updates
- Partial pre-rendering (PPR) and performance

### Agenda:
- 6:00 PM Networking & refreshments
- 6:30 PM Deep-dive presentation
- 7:30 PM Live coding session
- 8:30 PM Q&A & social hour`,
        banner: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&h=450&fit=crop&q=80',
        type: 'workshop', organizerId: alex._id, organizationId: apexOrg._id,
        startDate: new Date(now.getTime() + 2 * DAY), endDate: new Date(now.getTime() + 2 * DAY + 3 * HOUR),
        location: 'Vercel HQ, San Francisco, CA', isOnline: false, capacity: 50,
        registrationForm: [
          { label: 'GitHub Profile', type: 'url', required: true },
          { label: 'Dietary Restrictions', type: 'text', required: false },
        ],
        rounds: [], status: 'published',
      },
      {
        title: 'Apex Hackathon 2026: Build the Future', slug: 'apex-hackathon-2026',
        description: `A 48-hour virtual hackathon to build high-performance, developer-focused tooling or SaaS.

### Themes:
- Developer Experience tooling
- AI-native applications
- Open-source utilities

### Judging:
1. Technical complexity
2. Design & UX
3. Usefulness & novelty

### Rules:
- Teams of 1–4
- Fresh code only
- Submit a GitHub repo and a 2-minute demo`,
        banner: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&h=450&fit=crop&q=80',
        type: 'hackathon', organizerId: alex._id, organizationId: apexOrg._id,
        startDate: new Date(now.getTime() + 5 * DAY), endDate: new Date(now.getTime() + 7 * DAY),
        location: 'Virtual / Discord Server', isOnline: true, capacity: 200,
        registrationForm: [
          { label: 'GitHub Profile', type: 'url', required: true },
          { label: 'Experience Level', type: 'text', required: true },
          { label: 'Looking for a Team?', type: 'checkbox', required: false },
        ],
        rounds: [
          { id: 'r1', name: 'Ideation & Team Formation', description: 'Submit project abstract and team list.', deadline: new Date(now.getTime() + 5 * DAY + 12 * HOUR) },
          { id: 'r2', name: 'Final Submission', description: 'Submit working GitHub repo & video demo.', deadline: new Date(now.getTime() + 7 * DAY) },
        ],
        status: 'published',
      },
      {
        title: 'ByteSized Jeopardy CTF', slug: 'bytesized-ctf',
        description: `A fast-paced, beginner-friendly Jeopardy-style CTF: web exploitation, cryptography, reverse engineering, and forensics.

Hosted by the Cyber Security Guild. Teams compete globally. Top 3 receive certifications and credits.`,
        banner: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&h=450&fit=crop&q=80',
        type: 'ctf', organizerId: maya._id, organizationId: securityOrg._id,
        startDate: new Date(now.getTime() + 1 * DAY), endDate: new Date(now.getTime() + 2 * DAY),
        location: 'Online Platform', isOnline: true, capacity: 300,
        registrationForm: [{ label: 'CTFTime Nickname', type: 'text', required: false }],
        rounds: [], status: 'published',
      },
      {
        title: 'Bay Area Dev Meetup: Rust in Production', slug: 'rust-in-production-meetup',
        description: `Monthly meetup for local developers. This edition: **Rust in production** — async runtimes, error handling, and real-world war stories from three speakers.

Pizza and drinks provided. All experience levels welcome.`,
        banner: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=450&fit=crop&q=80',
        type: 'meetup', organizerId: raj._id, organizationId: apexOrg._id,
        startDate: new Date(now.getTime() + 4 * DAY), endDate: new Date(now.getTime() + 4 * DAY + 2 * HOUR),
        location: 'GitHub HQ, San Francisco, CA', isOnline: false, capacity: 80,
        registrationForm: [{ label: 'What do you want to learn?', type: 'textarea', required: false }],
        rounds: [], status: 'published',
      },
      {
        title: 'Webinar: Scaling LLM Apps to Production', slug: 'scaling-llm-apps-webinar',
        description: `A live online webinar on taking LLM-powered apps from prototype to production: evals, caching, cost control, and observability.

Live Q&A at the end. Recording shared with all registrants.`,
        banner: 'https://images.unsplash.com/photo-1591453089816-0fbb971b454c?w=800&h=450&fit=crop&q=80',
        type: 'webinar', organizerId: raj._id, organizationId: aiOrg._id,
        startDate: new Date(now.getTime() + 3 * DAY), endDate: new Date(now.getTime() + 3 * DAY + 90 * 60 * 1000),
        location: 'Zoom (link sent after registration)', isOnline: true, capacity: 500,
        registrationForm: [
          { label: 'GitHub Profile', type: 'url', required: false },
          { label: 'Your biggest LLM challenge', type: 'textarea', required: false },
        ],
        rounds: [], status: 'published',
      },
      {
        title: 'StrotConf 2026: The Developer Community Summit', slug: 'strotconf-2026',
        description: `A full-day conference bringing together community leaders, maintainers, and builders.

### Tracks:
- Open source sustainability
- DevRel & community growth
- AI tooling & the future of developer workflows

Keynotes, breakout sessions, and an evening social.`,
        banner: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&h=450&fit=crop&q=80',
        type: 'conference', organizerId: alex._id, organizationId: aiOrg._id,
        startDate: new Date(now.getTime() + 21 * DAY), endDate: new Date(now.getTime() + 21 * DAY + 9 * HOUR),
        location: 'Moscone Center, San Francisco, CA', isOnline: false, capacity: 1200,
        registrationForm: [
          { label: 'Company / School', type: 'text', required: true },
          { label: 'Role', type: 'text', required: true },
        ],
        rounds: [], status: 'published',
      },
      {
        title: 'Winter Code Sprint 2025 (Completed)', slug: 'winter-code-sprint-2025',
        description: `Our completed winter hackathon. Results are in — browse the project showcase and final scores.`,
        banner: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=800&h=450&fit=crop&q=80',
        type: 'hackathon', organizerId: raj._id, organizationId: aiOrg._id,
        startDate: new Date(now.getTime() - 30 * DAY), endDate: new Date(now.getTime() - 28 * DAY),
        location: 'Virtual / Discord Server', isOnline: true, capacity: 150,
        registrationForm: [{ label: 'GitHub Profile', type: 'url', required: true }],
        rounds: [
          { id: 'r1', name: 'Submission', description: 'Final repo & demo.', deadline: new Date(now.getTime() - 28 * DAY) },
        ],
        status: 'completed',
        resultsPublishedAt: new Date(now.getTime() - 27 * DAY),
        certificatesIssuedAt: new Date(now.getTime() - 27 * DAY),
      },
    ]);

    // ========================================================
    // 5. REGISTRATIONS — every status represented
    // ========================================================
    const reg = (eventId: Types.ObjectId, userId: Types.ObjectId, status: string, responses: Record<string, string>, teamId?: Types.ObjectId) =>
      ({ eventId, userId, status, responses: new Map(Object.entries(responses)), teamId, createdAt: new Date() });

    // Workshop — mostly approved, one pending
    await Registration.create([
      reg(workshopEvent._id, devin._id, 'approved', { 'GitHub Profile': 'https://github.com/devincoder', 'Dietary Restrictions': 'Vegan' }),
      reg(workshopEvent._id, tom._id, 'approved', { 'GitHub Profile': 'https://github.com/tombecker', 'Dietary Restrictions': 'None' }),
      reg(workshopEvent._id, priya._id, 'pending', { 'GitHub Profile': 'https://github.com/priyanair', 'Dietary Restrictions': 'Vegetarian' }),
    ]);

    // Meetup — open RSVPs (approved)
    await Registration.create([
      reg(meetupEvent._id, leo._id, 'approved', { 'What do you want to learn?': 'Async Rust patterns' }),
      reg(meetupEvent._id, sarah._id, 'approved', { 'What do you want to learn?': 'Error handling best practices' }),
      reg(meetupEvent._id, devin._id, 'approved', {}),
    ]);

    // Webinar — large, approved
    await Registration.create([
      reg(webinarEvent._id, priya._id, 'approved', { 'Your biggest LLM challenge': 'Controlling inference cost' }),
      reg(webinarEvent._id, sarah._id, 'approved', {}),
      reg(webinarEvent._id, nina._id, 'approved', {}),
    ]);

    // Conference — mixed approval queue
    await Registration.create([
      reg(conferenceEvent._id, tom._id, 'approved', { 'Company / School': 'Acme Corp', 'Role': 'Frontend Engineer' }),
      reg(conferenceEvent._id, omar._id, 'pending', { 'Company / School': 'State University', 'Role': 'Student' }),
      reg(conferenceEvent._id, leo._id, 'rejected', { 'Company / School': 'N/A', 'Role': 'Unspecified' }),
    ]);

    // CTF — team-based registrations
    const ctfRegNina = await Registration.create(reg(ctfEvent._id, nina._id, 'approved', { 'CTFTime Nickname': 'nyx' }));
    const ctfRegOmar = await Registration.create(reg(ctfEvent._id, omar._id, 'approved', { 'CTFTime Nickname': 'omar0x' }));
    const ctfRegDevin = await Registration.create(reg(ctfEvent._id, devin._id, 'approved', { 'CTFTime Nickname': 'dev1n' }));

    // Hackathon (upcoming) — approved + pending
    const hackRegDevin = await Registration.create(reg(hackathonEvent._id, devin._id, 'approved', { 'GitHub Profile': 'https://github.com/devincoder', 'Experience Level': 'Intermediate', 'Looking for a Team?': 'true' }));
    const hackRegSarah = await Registration.create(reg(hackathonEvent._id, sarah._id, 'approved', { 'GitHub Profile': 'https://github.com/schen', 'Experience Level': 'Advanced', 'Looking for a Team?': 'true' }));
    const hackRegLeo = await Registration.create(reg(hackathonEvent._id, leo._id, 'approved', { 'GitHub Profile': 'https://github.com/leomartins', 'Experience Level': 'Advanced', 'Looking for a Team?': 'false' }));
    await Registration.create(reg(hackathonEvent._id, priya._id, 'pending', { 'GitHub Profile': 'https://github.com/priyanair', 'Experience Level': 'Intermediate', 'Looking for a Team?': 'true' }));

    // Past hackathon — approved (completed event)
    await Registration.create(reg(pastHackathon._id, devin._id, 'approved', { 'GitHub Profile': 'https://github.com/devincoder' }));
    const pastRegSarah = await Registration.create(reg(pastHackathon._id, sarah._id, 'approved', { 'GitHub Profile': 'https://github.com/schen' }));
    const pastRegPriya = await Registration.create(reg(pastHackathon._id, priya._id, 'approved', { 'GitHub Profile': 'https://github.com/priyanair' }));
    const pastRegTom = await Registration.create(reg(pastHackathon._id, tom._id, 'approved', { 'GitHub Profile': 'https://github.com/tombecker' }));

    // ========================================================
    // 6. TEAMS
    // ========================================================
    const apexTeam = await Team.create({
      name: 'Apex Coders', eventId: hackathonEvent._id, leaderId: devin._id,
      members: [devin._id, sarah._id, leo._id], createdAt: new Date(),
    });
    hackRegDevin.teamId = apexTeam._id; await hackRegDevin.save();
    hackRegSarah.teamId = apexTeam._id; await hackRegSarah.save();
    hackRegLeo.teamId = apexTeam._id; await hackRegLeo.save();

    const ctfTeam = await Team.create({
      name: 'Null Pointers', eventId: ctfEvent._id, leaderId: nina._id,
      members: [nina._id, omar._id, devin._id], createdAt: new Date(),
    });
    ctfRegNina.teamId = ctfTeam._id; await ctfRegNina.save();
    ctfRegOmar.teamId = ctfTeam._id; await ctfRegOmar.save();
    ctfRegDevin.teamId = ctfTeam._id; await ctfRegDevin.save();

    const pastTeam = await Team.create({
      name: 'Frostbyte', eventId: pastHackathon._id, leaderId: sarah._id,
      members: [sarah._id, priya._id, tom._id], createdAt: new Date(),
    });
    pastRegSarah.teamId = pastTeam._id; await pastRegSarah.save();
    pastRegPriya.teamId = pastTeam._id; await pastRegPriya.save();
    pastRegTom.teamId = pastTeam._id; await pastRegTom.save();

    // ========================================================
    // 7. SUBMISSIONS — graded + ungraded
    // ========================================================
    await Submission.create([
      {
        // Upcoming hackathon: submitted but not yet graded
        eventId: hackathonEvent._id, teamId: apexTeam._id, roundId: 'r1',
        githubUrl: 'https://github.com/devincoder/strot-saas',
        demoUrl: '', files: [], score: 0, feedback: '', createdAt: new Date(),
      },
      {
        // Past hackathon: fully graded
        eventId: pastHackathon._id, teamId: pastTeam._id, roundId: 'r1',
        githubUrl: 'https://github.com/schen/frostbyte',
        demoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
        files: ['https://strot-bucket.s3.amazonaws.com/submissions/frostbyte_deck.pdf'],
        score: 95, feedback: 'Excellent clean layout and solid database architecture. Winner!', createdAt: new Date(now.getTime() - 28 * DAY),
      },
    ]);

    // ========================================================
    // 8. ANNOUNCEMENTS
    // ========================================================
    await Announcement.create([
      {
        eventId: workshopEvent._id, title: 'Check-in & parking instructions', createdBy: alex._id,
        content: 'Check-in starts at 5:45 PM in the main lobby of Vercel HQ. Parking is validated at the 5th St Garage. See you there!',
        createdAt: new Date(),
      },
      {
        eventId: hackathonEvent._id, title: 'Discord launched & team formation open', createdBy: alex._id,
        content: 'Welcome! Join the official Discord at https://discord.gg/strot-hackathon. Use the #team-finder channel or Strot\'s built-in Team page to form teams.',
        createdAt: new Date(),
      },
      {
        eventId: ctfEvent._id, title: 'Scoreboard & rules briefing', createdBy: maya._id,
        content: 'The scoreboard goes live 15 minutes before kickoff. Flag format is strot{...}. No brute-forcing the platform — only the challenges!',
        createdAt: new Date(),
      },
      {
        eventId: pastHackathon._id, title: 'Results are in — congrats Frostbyte!', createdBy: raj._id,
        content: 'Thank you to everyone who participated in the Winter Code Sprint. Final scores are posted on each project in the showcase. Congratulations to team Frostbyte!',
        createdAt: new Date(now.getTime() - 27 * DAY),
      },
    ]);

    // ========================================================
    // 9. NOTIFICATIONS — read + unread across users
    // ========================================================
    await Notification.create([
      { userId: devin._id, title: 'Registration approved', message: 'Your RSVP for Next.js 16 & React 19 Deep Dive has been approved!', read: false, createdAt: new Date() },
      { userId: devin._id, title: 'Team joined', message: 'You joined team "Apex Coders" for Apex Hackathon 2026.', read: true, createdAt: new Date(now.getTime() - 1 * HOUR) },
      { userId: sarah._id, title: 'New announcement', message: 'Discord launched & team formation open for Apex Hackathon 2026.', read: false, createdAt: new Date() },
      { userId: nina._id, title: 'Registration approved', message: 'Your registration for ByteSized Jeopardy CTF has been approved!', read: false, createdAt: new Date() },
      { userId: omar._id, title: 'Registration pending', message: 'Your registration for StrotConf 2026 is awaiting organizer approval.', read: false, createdAt: new Date() },
      { userId: leo._id, title: 'Registration declined', message: 'Unfortunately your registration for StrotConf 2026 was not approved.', read: true, createdAt: new Date(now.getTime() - 2 * HOUR) },
      { userId: priya._id, title: 'Score posted', message: 'Team Frostbyte scored 95/100 in Winter Code Sprint 2025. Congrats!', read: true, createdAt: new Date(now.getTime() - 27 * DAY) },
    ]);

    // ========================================================
    // Summary counts
    // ========================================================
    const [users, orgs, events, registrations, teams, submissions, announcements, notifications] = await Promise.all([
      User.countDocuments(), Organization.countDocuments(), Event.countDocuments(),
      Registration.countDocuments(), Team.countDocuments(), Submission.countDocuments(),
      Announcement.countDocuments(), Notification.countDocuments(),
    ]);

    return NextResponse.json({
      message: 'Database seeded successfully.',
      seeded: true,
      counts: { users, organizations: orgs, events, registrations, teams, submissions, announcements, notifications },
      credentials: {
        organizers: [
          { email: 'organizer@strot.build', password: 'password123' },
          { email: 'maya@strot.build', password: 'password123' },
          { email: 'raj@strot.build', password: 'password123' },
        ],
        attendee: { email: 'user@strot.build', password: 'password123' },
      },
    });
  } catch (error) {
    console.error('Seeding error:', error);
    return NextResponse.json(
      { error: 'An error occurred during seeding' },
      { status: 500 }
    );
  }
}
