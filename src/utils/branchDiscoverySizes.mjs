// Lead with the shop's priority sizes, then fill from the current catalogue.
// Only advertise sizes with a complete offer in this branch, not the other one.
const priority = [
  "215/55R17", "225/40R19", "235/40R19", "215/65R16",
  "245/65R17", "275/60R20", "285/70R17", "295/40R22",
  "275/45R22", "295/35R24", "285/40R23", "325/35R23",
  "275/35R23", "315/30R23", "285/35R23", "325/30R23",
];

export function branchDiscoverySizes(groups, branch) {
  const counts = new Map();
  for (const group of groups) {
    if (!group.indexable) continue;
    const count = group.items.filter(p =>
      !p.kit && p.stock[branch] === "set" &&
      Number.isFinite(p.each) && p.each > 0 &&
      ((Number.isFinite(p.set) && p.set > 0) || (p.pairStock?.[branch] && Number.isFinite(p.pair) && p.pair > 0))
    ).length;
    if (count) counts.set(group.size, count);
  }
  const candidates = [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([size]) => size);
  return [...new Set([...priority.filter(size => counts.has(size)), ...candidates])].slice(0, priority.length);
}
