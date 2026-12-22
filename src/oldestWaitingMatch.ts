import type { Match } from './Types';

type WaitingCandidate = Pick<Match, 'sort' | 'turn'> & { friendId: string };
type OpenResult = 'opened' | 'stale' | 'cancelled';

export async function openOldestWaitingMatch(
  matches: WaitingCandidate[],
  userId: string,
  open: (friendId: string) => Promise<OpenResult>,
): Promise<boolean> {
  const waiting = matches.filter(match => match.turn === userId)
    .sort((a, b) => a.sort < b.sort ? -1 : a.sort > b.sort ? 1 : 0);
  for (const match of waiting) {
    const result = await open(match.friendId);
    if (result === 'opened') return true;
    if (result === 'cancelled') return false;
  }
  return false;
}
