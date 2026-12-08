export function navigationGroups(groups, { query = '', active = '', expanded = {} } = {}) {
  const term = query.trim().toLowerCase();

  return groups
    .map((group, index) => {
      const groupMatches = group.name.toLowerCase().includes(term);
      const matches = group.items.filter(([id, name]) => {
        return groupMatches || id.toLowerCase().includes(term) || name.toLowerCase().includes(term);
      });
      if (!matches.length) return null;

      const open = Boolean(term || expanded[group.id]);
      let items = open ? matches : matches.slice(0, 4);
      const activeItem = matches.find(([id]) => id === active);
      if (!open && activeItem && !items.some(([id]) => id === active)) {
        items = [...items.slice(0, 3), activeItem];
      }

      return {
        ...group,
        index,
        items,
        hiddenCount: matches.length - items.length,
        matchCount: matches.length,
        canToggle: !term && matches.length > 4,
        expanded: open,
      };
    })
    .filter(Boolean);
}
