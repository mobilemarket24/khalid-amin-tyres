// Nissan Middle East reference grades only. Keep tyre production dates separate from vehicle years.
// The 2023 specification table and Nissan Dubai's new Patrol range differ for LE Platinum City.
export const patrolSources = {
  Y62: "https://www-europe.nissan-cdn.net/content/dam/Nissan/nissan_middle_east/brochures/LIB/NISSAN-PATROL-2023-CATALOGUE.pdf#page=17",
  Y63: "https://en.nissan-dubai.com/vehicles/new/allnewpatrol/specifications.html",
} as const;

export const patrolSizes = ["265/70R18", "275/60R20", "275/50R22"] as const;
type PatrolSize = (typeof patrolSizes)[number];
type Range = {
  generation: keyof typeof patrolSources;
  years: number[];
  grades: Partial<Record<PatrolSize, string[]>>;
};
export const patrolRanges: Range[] = [
  {
    generation: "Y63", years: [2026, 2025],
    grades: {
      "265/70R18": ["XE", "SE T2", "SE Titanium", "LE T1", "LE T2"],
      "275/60R20": ["SE Platinum City", "LE Titanium", "LE Titanium+", "PRO-4X"],
      "275/50R22": ["LE Platinum City", "NISMO"],
    },
  },
  {
    generation: "Y62", years: [2023],
    grades: {
      "265/70R18": ["XE", "SE T2", "SE Titanium", "LE T1", "LE T2"],
      "275/60R20": ["SE Platinum City", "LE Titanium", "LE Platinum City"],
    },
  },
];
