import { describe, expect, it } from '@jest/globals';
import { oldestWaitingMatch } from './oldestWaitingMatch';

describe('oldestWaitingMatch', () => {
  it('selects the oldest match waiting for this user, regardless of input order', () => {
    expect(oldestWaitingMatch([
      { friendId: 'newer', sort: '2025-02-01T00:00:00.000Z', turn: 'me' },
      { friendId: 'other', sort: '2024-01-01T00:00:00.000Z', turn: 'other' },
      { friendId: 'finished', sort: '2023-01-01T00:00:00.000Z', turn: true },
      { friendId: 'oldest', sort: '2025-01-01T00:00:00.000Z', turn: 'me' },
    ], 'me')).toBe('oldest');
  });

  it('returns null when no match is waiting', () => {
    expect(oldestWaitingMatch([{ friendId: 'friend', sort: '2025-01-01', turn: 'friend' }], 'me')).toBeNull();
    expect(oldestWaitingMatch([], 'me')).toBeNull();
  });
});
