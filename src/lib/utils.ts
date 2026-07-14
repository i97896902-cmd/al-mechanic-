export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatHours(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)} دقيقة`;
  return `${hours.toFixed(1)} ساعة`;
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDate(dateStr: string): string {
  const days = daysUntil(dateStr);
  if (days === 0) return 'اليوم';
  if (days === 1) return 'غداً';
  if (days < 0) return 'منتهي';
  if (days < 7) return `بعد ${days} أيام`;
  if (days < 30) return `بعد ${Math.ceil(days / 7)} أسابيع`;
  return `بعد ${Math.ceil(days / 30)} أشهر`;
}

export function xpForLevel(level: number): number {
  return level * 500;
}

export function levelFromXp(xp: number): { level: number; current: number; needed: number; progress: number } {
  let level = 1;
  let remaining = xp;
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level++;
  }
  const needed = xpForLevel(level);
  const progress = (remaining / needed) * 100;
  return { level, current: remaining, needed, progress };
}
