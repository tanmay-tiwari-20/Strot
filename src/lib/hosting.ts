import type { FilterQuery, Types } from 'mongoose';
import { Organization, type IEvent, type IOrganization } from './models';

export function calendarOwner(calendar: Pick<IOrganization, 'ownerId' | 'members'>) {
  return calendar.ownerId ?? calendar.members[0];
}

export function managedCalendars(userId: Types.ObjectId): FilterQuery<IOrganization> {
  return { $or: [{ ownerId: userId }, { admins: userId }, { ownerId: null, 'members.0': userId }] };
}

export async function canManageEvent(event: Pick<IEvent, 'organizerId' | 'organizationId'>, userId: Types.ObjectId) {
  if (String(event.organizerId?._id ?? event.organizerId) === String(userId)) return true;
  const calendarId = event.organizationId?._id ?? event.organizationId;
  return !!calendarId && !!await Organization.exists({ _id: calendarId, ...managedCalendars(userId) });
}
