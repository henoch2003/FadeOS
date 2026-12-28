export interface LoyaltyRewardTier {
  stamps: number;
  title: string;
}

export function normalizeRewardTiers(
  raw: unknown,
  fallbackStamps = 10,
  fallbackTitle = '1 Corte Clásico Gratis'
): LoyaltyRewardTier[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }

  const byStamps: Record<number, LoyaltyRewardTier> = {};
  for (let i = 0; i < list.length; i++) {
    const item = list[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const stamps = Math.max(1, Math.min(30, Math.trunc(Number(item.stamps) || 0)));
    const title = String(item.title || '').trim().slice(0, 100);
    if (!stamps || !title) continue;
    byStamps[stamps] = { stamps, title };
  }

  const result = Object.keys(byStamps)
    .map((k) => byStamps[Number(k)])
    .sort((a, b) => a.stamps - b.stamps)
    .slice(0, 6);

  if (result.length > 0) return result;

  const safeStamps = Math.max(1, Math.min(30, Math.trunc(Number(fallbackStamps) || 10)));
  const safeTitle = String(fallbackTitle || '1 Corte Clásico Gratis').trim().slice(0, 100) || '1 Corte Clásico Gratis';
  return [{ stamps: safeStamps, title: safeTitle }];
}

export function normalizeClaimedMilestones(raw: unknown): number[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  const seen: Record<number, boolean> = {};
  const out: number[] = [];
  for (let i = 0; i < list.length; i++) {
    const n = Math.trunc(Number(list[i]) || 0);
    if (n > 0 && !seen[n]) {
      seen[n] = true;
      out.push(n);
    }
  }
  return out.sort((a, b) => a - b);
}

export function getAvailableRewards(
  tiers: LoyaltyRewardTier[],
  stampsCurrent: number,
  claimed: number[]
): LoyaltyRewardTier[] {
  return tiers.filter((t) => stampsCurrent >= t.stamps && claimed.indexOf(t.stamps) === -1);
}

export function getNextReward(
  tiers: LoyaltyRewardTier[],
  stampsCurrent: number,
  claimed: number[]
): LoyaltyRewardTier | null {
  for (let i = 0; i < tiers.length; i++) {
    const t = tiers[i];
    if (claimed.indexOf(t.stamps) === -1 && stampsCurrent < t.stamps) {
      return t;
    }
  }
  return null;
}
