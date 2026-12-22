import { describe, expect, it } from '@jest/globals';
import { openOldestWaitingMatch } from './oldestWaitingMatch';

describe('openOldestWaitingMatch', () => {
  it('selects the oldest match waiting for this user, regardless of input order', async () => {
    const opened: string[] = [];
    expect(await openOldestWaitingMatch([
      { friendId: 'newer', sort: '2025-02-01T00:00:00.000Z', turn: 'me' },
      { friendId: 'other', sort: '2024-01-01T00:00:00.000Z', turn: 'other' },
      { friendId: 'finished', sort: '2023-01-01T00:00:00.000Z', turn: true },
      { friendId: 'oldest', sort: '2025-01-01T00:00:00.000Z', turn: 'me' },
    ], 'me', async friendId => { opened.push(friendId); return 'opened'; })).toBe(true);
    expect(opened).toEqual(['oldest']);
  });

  it('tries the next waiting match if the oldest is stale', async () => {
    const attempted: string[] = [];
    const opened = await openOldestWaitingMatch([
      { friendId: 'newer', sort: '2025-02-01', turn: 'me' },
      { friendId: 'oldest', sort: '2025-01-01', turn: 'me' },
    ], 'me', async friendId => {
      attempted.push(friendId);
      return friendId === 'oldest' ? 'stale' : 'opened';
    });
    expect(opened).toBe(true);
    expect(attempted).toEqual(['oldest', 'newer']);
  });

  it('stops when navigation is cancelled or no match is waiting', async () => {
    const attempted: string[] = [];
    const open = async (friendId: string) => { attempted.push(friendId); return 'cancelled' as const; };
    expect(await openOldestWaitingMatch([
      { friendId: 'oldest', sort: '2025-01-01', turn: 'me' },
      { friendId: 'newer', sort: '2025-02-01', turn: 'me' },
    ], 'me', open)).toBe(false);
    expect(attempted).toEqual(['oldest']);
    expect(await openOldestWaitingMatch([{ friendId: 'friend', sort: '2025-01-01', turn: 'friend' }], 'me', open)).toBe(false);
    expect(await openOldestWaitingMatch([], 'me', open)).toBe(false);
    expect(attempted).toEqual(['oldest']);
  });
});
