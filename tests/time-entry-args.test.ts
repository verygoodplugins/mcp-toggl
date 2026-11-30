import { describe, expect, it } from 'vitest';
import { parseCreateArgs, parseDeleteArgs, parseUpdateArgs } from '../src/time-entry-args.js';

describe('parseCreateArgs', () => {
  it('builds a finished entry with UTC start, stop and duration', () => {
    const entry = parseCreateArgs({
      start: '2026-11-30T09:00:00+01:00',
      duration: 5400,
      description: 'Review PR',
      tags: ['assistant', 'attention'],
      project_id: 12,
      billable: true,
    });
    expect(entry).toEqual({
      start: '2026-11-30T08:00:00.000Z',
      stop: '2026-11-30T09:30:00.000Z',
      duration: 5400,
      description: 'Review PR',
      tags: ['assistant', 'attention'],
      project_id: 12,
      billable: true,
    });
  });

  it.each([
    [{ duration: 60 }, 'start must be an ISO 8601 date-time'],
    [{ start: '2026-11-30', duration: 60 }, 'start must be an ISO 8601 date-time'],
    [{ start: 'yesterday', duration: 60 }, 'start must be an ISO 8601 date-time'],
    [{ start: '2026-11-30T09:00:00Z' }, 'duration must be a positive whole number'],
    [{ start: '2026-11-30T09:00:00Z', duration: -1 }, 'duration must be a positive whole number'],
    [{ start: '2026-11-30T09:00:00Z', duration: 1.5 }, 'duration must be a positive whole number'],
    [
      { start: '2026-11-30T09:00:00Z', duration: 60, tags: 'x' },
      'tags must be an array of strings',
    ],
    [
      { start: '2026-11-30T09:00:00Z', duration: 60, project_id: 0 },
      'project_id must be a positive',
    ],
  ])('rejects %j', (args, message) => {
    expect(() => parseCreateArgs(args)).toThrow(message);
  });
});

describe('parseUpdateArgs', () => {
  it('keeps only the fields given and recomputes stop when start and duration change', () => {
    expect(
      parseUpdateArgs({ time_entry_id: 7, start: '2026-11-30T10:00:00Z', duration: 600 })
    ).toEqual({
      timeEntryId: 7,
      updates: {
        start: '2026-11-30T10:00:00.000Z',
        duration: 600,
        stop: '2026-11-30T10:10:00.000Z',
      },
    });
    expect(parseUpdateArgs({ time_entry_id: 7, description: 'x' })).toEqual({
      timeEntryId: 7,
      updates: { description: 'x' },
    });
  });

  it('requires an id and at least one field', () => {
    expect(() => parseUpdateArgs({ description: 'x' })).toThrow('time_entry_id');
    expect(() => parseUpdateArgs({ time_entry_id: 7 })).toThrow('nothing to update');
  });
});

describe('parseDeleteArgs', () => {
  it('requires a positive id', () => {
    expect(parseDeleteArgs({ time_entry_id: 9 })).toBe(9);
    expect(() => parseDeleteArgs({})).toThrow('time_entry_id');
  });
});
