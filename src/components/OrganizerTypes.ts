import type { Calendar, EventSummary, Member, Registration, Submission, Team } from '@/lib/events';

export type ConsoleData = {
  orgs: Calendar[];
  events: EventSummary[];
  registrations: (Registration & { eventId: string; userId?: Member; teamId?: { name: string }; createdAt: string })[];
  teams: (Team & { eventId: string })[];
  submissions: (Submission & { eventId: string })[];
  canReviewEvents: boolean;
};
