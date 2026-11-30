import type { CreateTimeEntryRequest, UpdateTimeEntryRequest } from './types.js';

type Args = Record<string, unknown> | undefined;

function isoDate(value: unknown, field: string): string {
  if (
    typeof value !== 'string' ||
    Number.isNaN(Date.parse(value)) ||
    !/[T ]\d{2}:\d{2}/.test(value)
  ) {
    throw new Error(
      `${field} must be an ISO 8601 date-time, for example 2026-11-30T09:00:00+01:00`
    );
  }
  return new Date(value).toISOString();
}

function seconds(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`${field} must be a positive whole number of seconds`);
  }
  return value;
}

function positiveId(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new Error(`${field} must be a positive integer id`);
  }
  return value;
}

function optionalFields(args: Args): Partial<UpdateTimeEntryRequest> {
  const out: Partial<UpdateTimeEntryRequest> = {};
  if (args?.description !== undefined) {
    if (typeof args.description !== 'string') throw new Error('description must be a string');
    out.description = args.description;
  }
  if (args?.project_id !== undefined) out.project_id = positiveId(args.project_id, 'project_id');
  if (args?.task_id !== undefined) out.task_id = positiveId(args.task_id, 'task_id');
  if (args?.tags !== undefined) {
    if (!Array.isArray(args.tags) || !args.tags.every((t) => typeof t === 'string')) {
      throw new Error('tags must be an array of strings');
    }
    out.tags = args.tags as string[];
  }
  if (args?.billable !== undefined) {
    if (typeof args.billable !== 'boolean') throw new Error('billable must be a boolean');
    out.billable = args.billable;
  }
  return out;
}

/** A finished entry: start plus duration, never a running timer (use toggl_start_timer for that). */
export function parseCreateArgs(
  args: Args
): Omit<CreateTimeEntryRequest, 'workspace_id' | 'created_with'> {
  const start = isoDate(args?.start, 'start');
  const duration = seconds(args?.duration, 'duration');
  const stop = new Date(Date.parse(start) + duration * 1000).toISOString();
  return { ...optionalFields(args), start, stop, duration };
}

export function parseUpdateArgs(args: Args): {
  timeEntryId: number;
  updates: UpdateTimeEntryRequest;
} {
  const timeEntryId = positiveId(args?.time_entry_id, 'time_entry_id');
  const updates: UpdateTimeEntryRequest = optionalFields(args);
  if (args?.start !== undefined) updates.start = isoDate(args.start, 'start');
  if (args?.duration !== undefined) updates.duration = seconds(args.duration, 'duration');
  if (updates.start && updates.duration) {
    updates.stop = new Date(Date.parse(updates.start) + updates.duration * 1000).toISOString();
  }
  if (Object.keys(updates).length === 0)
    throw new Error('nothing to update: pass at least one field');
  return { timeEntryId, updates };
}

export function parseDeleteArgs(args: Args): number {
  return positiveId(args?.time_entry_id, 'time_entry_id');
}
