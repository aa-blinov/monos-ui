import { describe, expect, test } from 'vitest';
import { navigationGroups } from '../gallery/navigation.js';

const groups = [
  {
    id: 'inputs',
    name: 'Actions and inputs',
    items: [
      ['buttons', 'Buttons'],
      ['fields', 'Fields'],
      ['forms', 'Forms'],
      ['shop', 'Shop'],
      ['landing', 'Landing blocks'],
      ['dates', 'Dates and times'],
    ],
  },
  {
    id: 'display',
    name: 'Content',
    items: [
      ['chat', 'Chat'],
      ['marks', 'Chips'],
      ['surfaces', 'Surfaces'],
      ['data', 'Data'],
      ['charts', 'Charts'],
    ],
  },
];

describe('gallery navigation', () => {
  test('keeps four siblings by default and preserves the active item', () => {
    const result = navigationGroups(groups, { active: 'dates' });
    expect(result[0].items.map(([id]) => id)).toEqual(['buttons', 'fields', 'forms', 'dates']);
    expect(result[0].hiddenCount).toBe(2);
  });

  test('expands a group without changing the others', () => {
    const result = navigationGroups(groups, { expanded: { inputs: true } });
    expect(result[0].items).toHaveLength(6);
    expect(result[0].hiddenCount).toBe(0);
    expect(result[1].items).toHaveLength(4);
  });

  test('search matches section names, ids and group names', () => {
    expect(navigationGroups(groups, { query: 'chart' })[0].items).toEqual([['charts', 'Charts']]);
    expect(navigationGroups(groups, { query: 'inputs' })[0].items).toHaveLength(6);
    expect(navigationGroups(groups, { query: 'landing' })[0].items).toEqual([['landing', 'Landing blocks']]);
  });

  test('drops empty groups and treats blank search as no filter', () => {
    expect(navigationGroups(groups, { query: 'missing' })).toEqual([]);
    expect(navigationGroups(groups, { query: '   ' })).toHaveLength(2);
  });
});
