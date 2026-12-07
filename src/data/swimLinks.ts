// The one list of Swim pages. The sidebar's Swim group and the Swimming page
// both read it, and both add any saved pages filed under Swim through
// attachSavedPages, so the two can't show different pages.
export interface SwimLink {
  id: string;
  label: string;
  path: string;
  description: string;
}

export const SWIM_LINKS: SwimLink[] = [
  { id: 'swim-diving', label: 'Diving', path: '/swim/diving', description: 'Diving competitions and techniques' },
  { id: 'swim-plunge', label: 'Plunge', path: '/swim/plunge', description: 'Plunge diving and water entry videos' },
  { id: 'swim-plummet', label: 'Plummet', path: '/swim/plummet', description: 'High diving and extreme water jumps' },
  { id: 'swim-jump', label: 'Jump', path: '/swim/jump', description: 'Water jumping and cliff diving videos' },
  { id: 'swim-freestyle', label: 'Freestyle Swimming', path: '/swim/freestyle', description: 'Freestyle swimming techniques and races' },
  {
    id: 'swim-women-world-championships',
    label: 'Women World Swimming Championships',
    path: '/c/sports/women-world-swimming-championships',
    description: 'Women’s world championship swimming races and highlights',
  },
];

export const SWIM_GROUP = {
  id: 'swim',
  label: 'Swim',
  path: '/swim',
  subItems: SWIM_LINKS.map(({ id, label, path }) => ({ id, label, path })),
};

export const swimLinkDescription = (link: { id: string; label: string }): string =>
  SWIM_LINKS.find((item) => item.id === link.id)?.description || `${link.label} videos`;
