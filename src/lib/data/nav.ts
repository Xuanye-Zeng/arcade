// The primary navigation, in order. `exact` decides when a link is the
// current page: the home link only matches exactly, the rest match their
// section so a nested page keeps its tab lit. `short` is the label on the
// phone tab bar, where "Battleship" doesn't fit.
export interface NavLink {
  href: string;
  label: string;
  icon: string;
  exact?: boolean;
  short?: string;
}

export const navLinks: NavLink[] = [
  { href: '/', label: 'Home', icon: 'icon-home', exact: true },
  { href: '/crossword', label: 'Mini', icon: 'icon-puzzle' },
  { href: '/2048', label: '2048', icon: 'icon-grid' },
  { href: '/games/liars-dice', label: 'Liar’s Dice', short: 'Dice', icon: 'icon-dice' },
  { href: '/games/battleship', label: 'Battleship', short: 'Ships', icon: 'icon-ship' },
  { href: '/about', label: 'About', icon: 'icon-person' },
  { href: '/contact', label: 'Contact', short: 'Email', icon: 'icon-mail' }
];
