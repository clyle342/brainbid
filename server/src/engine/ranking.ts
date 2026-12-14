import type { Player, RankedPlayer } from './types';

export function rankPlayers(players: Player[]): RankedPlayer[] {
  // [...players] makes a copy, because sort() changes the array it is called on.
  const sorted = [...players].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points; // more points first
    return a.totalCorrectTimeMs - b.totalCorrectTimeMs; // then less time first
  });

  let currentRank = 0;
  return sorted.map((player, index) => {
    const previous = sorted[index - 1]; // undefined for the first player
    const tiedWithPrevious =
      previous !== undefined &&
      previous.points === player.points &&
      previous.totalCorrectTimeMs === player.totalCorrectTimeMs;

    if (!tiedWithPrevious) currentRank = index + 1; // ties keep the same rank
    return { ...player, rank: currentRank };
  });
}