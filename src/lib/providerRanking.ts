export type ServiceProvider = {
  id: string;
  full_name: string;
  phone?: string | null;
  category: string;
  area_name: string;
  city?: string | null;
  has_priority_plan?: boolean | null;
  priority_status?: string | null;
  priority_until?: string | null;
  created_at?: string | null;
};

function normalize(val?: string | null): string {
  return (val || '').trim().toLowerCase();
}

function toTimestampMs(val?: string | null): number | null {
  if (!val) return null;
  const ms = new Date(val).getTime();
  return Number.isNaN(ms) ? null : ms;
}

export function isActivePriority(provider: ServiceProvider, nowMs = Date.now()): boolean {
  if (!provider.has_priority_plan) return false;
  if (normalize(provider.priority_status) !== 'active') return false;

  const expiryMs = toTimestampMs(provider.priority_until);
  if (expiryMs === null) {
    // If priority_until is absent, treat as active; if invalid date string, treat as inactive
    return !provider.priority_until;
  }

  return expiryMs > nowMs;
}

export function rankProvidersByAreaAndCategory(
  providers: ServiceProvider[],
  selectedArea: string,
  selectedCategory: string,
  nowMs = Date.now()
): ServiceProvider[] {
  const area = normalize(selectedArea);
  const category = normalize(selectedCategory);

  const scoreProvider = (p: ServiceProvider): number => {
    const pArea = normalize(p.area_name);
    const pCity = normalize(p.city);
    const pCategory = normalize(p.category);

    const areaMatch = area
      ? pArea === area ||
        pArea.includes(area) ||
        area.includes(pArea) ||
        pCity === area ||
        pCity.includes(area)
      : true;

    const categoryMatch = category
      ? pCategory === category ||
        pCategory.includes(category) ||
        category.includes(pCategory)
      : true;

    const activePriority = isActivePriority(p, nowMs);

    // Tier 1: Matching area/city + matching category + active priority plan (TOP OF SUGGESTIONS)
    if (areaMatch && categoryMatch && activePriority) return 100;

    // Tier 2: Matching area/city + matching category (regular)
    if (areaMatch && categoryMatch) return 80;

    // Tier 3: Matching category in other areas + active priority
    if (categoryMatch && activePriority) return 60;

    // Tier 4: Matching category in other areas (regular)
    if (categoryMatch) return 40;

    // Tier 5: Matching area/city for other categories + active priority
    if (areaMatch && activePriority) return 30;

    // Tier 6: Remaining providers
    return 10;
  };

  return [...providers].sort((a, b) => {
    const diff = scoreProvider(b) - scoreProvider(a);
    if (diff !== 0) return diff;

    // Tie-breaker: newer registration slightly ahead
    const aTime = toTimestampMs(a.created_at) ?? 0;
    const bTime = toTimestampMs(b.created_at) ?? 0;
    return bTime - aTime;
  });
}
