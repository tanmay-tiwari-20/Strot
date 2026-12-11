# Strot

Strot brings hackathons, workshops, meetups, and tech communities together. Attendees can follow calendars and manage their registrations, teams, submissions, entry passes, and certificates in **My Programs**.

## Run locally

Install the locked dependencies with `npm ci`, copy `.env.example` to `.env.local`, and set `MONGODB_URI` and `JWT_SECRET`. Then run `npm run dev` and open [localhost:3000](http://localhost:3000).

To use MongoDB on this machine for development, put `MONGODB_URI=mongodb://127.0.0.1:27017/strot_local` in `.env.development.local` and restart the dev server. The development file takes precedence over `.env.local` during `npm run dev`.

To populate an empty local development database, start the dev server with `STROT_ENABLE_DEMO_SEED=true`, send `POST /api/seed` once, and restart without the flag. The demo accounts are `user@strot.build` and `organizer@strot.build`, both with the password `password123`.

## Host and publish an event

1. Sign in and choose **Host → Start hosting**. Hosts can create a standalone event or use a community calendar they manage.
2. Save a draft, preview it, and select **Submit for review** in the organizer console.
3. A Strot reviewer opens **For organizers → Review queue** to publish the event or return the draft with a note.
4. After the event, hosts can publish winning submissions and issue participation certificates from **Results**.

Grant review access to an existing trusted Strot account from the deployment environment:

```sh
node --env-file=.env.local scripts/grant-event-review.mjs reviewer@example.com
```

Calendar owners can assign admin and member roles to existing Strot accounts in the organizer console. Admins can manage the calendar’s events after enabling hosting.

Announcements always appear in Strot. Set `RESEND_API_KEY` and verify the configured sender domain in Resend to deliver them by email.
