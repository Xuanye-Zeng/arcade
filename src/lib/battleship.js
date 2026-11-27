import { BATTLESHIP_SIZE } from '@xuanye-zeng/arcade-core';

// Rows are lettered and columns numbered, like the board game: the square at
// x = 3, y = 2 is C4.
export const ROW_LABELS = 'ABCDEFGHIJ'.slice(0, BATTLESHIP_SIZE).split('');
export const COLUMN_LABELS = Array.from({ length: BATTLESHIP_SIZE }, (_, i) => String(i + 1));

export function squareName(x, y) {
  return `${ROW_LABELS[y]}${x + 1}`;
}

export function shipName(name) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** An untouched board, for the opponent's side before anyone has joined. */
export function blankBoard() {
  return Array.from({ length: BATTLESHIP_SIZE }, () =>
    Array.from({ length: BATTLESHIP_SIZE }, () => ({ ship: null, shot: null }))
  );
}

/** The viewer's own entry in game.players and the other one, if any. */
export function sides(game, userId) {
  const me = game.players.find((player) => player.id === userId) ?? null;
  const opponent = me ? (game.players.find((player) => player.id !== userId) ?? null) : null;
  return { me, opponent };
}

export function playerName(game, id) {
  return game.players.find((player) => player.id === id)?.username ?? 'Someone';
}
