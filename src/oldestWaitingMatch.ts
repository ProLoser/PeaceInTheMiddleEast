import type { Match } from './Types';

type WaitingCandidate = Pick<Match, 'sort' | 'turn'> & { friendId: string };

export function oldestWaitingMatch(matches: WaitingCandidate[], userId: string): string | null {
  let oldest: WaitingCandidate | undefined;
  for (const match of matches) {
    if (match.turn === userId && (!oldest || match.sort < oldest.sort)) oldest = match;
  }
  return oldest?.friendId ?? null;
}
