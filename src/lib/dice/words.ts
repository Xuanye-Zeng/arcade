import type { Bid, Face, Member } from '@xuanye-zeng/arcade-core';

const PLURALS: Record<Face, [string, string]> = {
  1: ['one', 'ones'],
  2: ['two', 'twos'],
  3: ['three', 'threes'],
  4: ['four', 'fours'],
  5: ['five', 'fives'],
  6: ['six', 'sixes']
};

export function faceWord(face: Face, count = 2): string {
  return PLURALS[face][count === 1 ? 0 : 1];
}

// "3 fives", "1 two"
export function bidText(bid: Bid): string {
  return `${bid.quantity} ${faceWord(bid.face, bid.quantity)}`;
}

export function nameOf(members: Member[], id: number | null, you: number): string {
  if (id === you) return 'You';
  return members.find((member) => member.id === id)?.name ?? 'Someone';
}

export function possessive(name: string): string {
  return name === 'You' ? 'your' : `${name}’s`;
}

export function listNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

export function placeText(place: number): string {
  const suffix = place === 1 ? 'st' : place === 2 ? 'nd' : place === 3 ? 'rd' : 'th';
  return `${place}${suffix}`;
}
