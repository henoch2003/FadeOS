export function timeToMinutes(hhmm: string | undefined | null): number | null {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm || '').trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

export function minutesToTime(totalMin: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.trunc(totalMin)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isInLunchBreak(
  hhmm: string,
  lunchEnabled: boolean | undefined,
  lunchStart: string | undefined,
  lunchEnd: string | undefined
): boolean {
  if (!lunchEnabled) return false;
  const t = timeToMinutes(hhmm);
  const start = timeToMinutes(lunchStart);
  const end = timeToMinutes(lunchEnd);
  if (t === null || start === null || end === null || end <= start) return false;
  return t >= start && t < end;
}

export function buildTimeSlots(
  openTime?: string | null,
  closeTime?: string | null,
  lunchEnabled?: boolean | null,
  lunchStart?: string | null,
  lunchEnd?: string | null,
  stepMin = 30
): string[] {
  const openM = timeToMinutes(openTime) ?? 9 * 60;
  const closeM = timeToMinutes(closeTime) ?? 20 * 60;
  const safeStep = Math.max(15, Math.min(120, Math.trunc(stepMin || 30)));
  const startMin = openM;
  const endMin = closeM > openM ? closeM : 20 * 60;

  const slots: string[] = [];
  for (let m = startMin; m < endMin; m += safeStep) {
    const label = minutesToTime(m);
    if (isInLunchBreak(label, Boolean(lunchEnabled), lunchStart || '', lunchEnd || '')) {
      continue;
    }
    slots.push(label);
  }
  return slots;
}
