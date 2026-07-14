import { supabase } from './supabase';

export type PointSource =
  | 'lesson_watch'
  | 'lesson_complete'
  | 'quiz_attempt'
  | 'quiz_high_score'
  | 'admin';

export const POINTS_PER_LEVEL = 200;

export function levelFromPoints(points: number) {
  const level = Math.floor(points / POINTS_PER_LEVEL) + 1;
  const inLevel = points % POINTS_PER_LEVEL;
  const nextAt = level * POINTS_PER_LEVEL;
  const pct = Math.round((inLevel / POINTS_PER_LEVEL) * 100);
  return { level, inLevel, nextAt, pct };
}

/**
 * Awards points to the currently authenticated student.
 * Duplicate calls with the same (source, reference_id) are ignored server-side.
 * Returns the new total (or 0 if not awarded / not logged in).
 */
export async function awardPoints(
  source: PointSource,
  points: number,
  referenceId?: string | null,
  note?: string | null,
): Promise<number> {
  if (!points || points <= 0) return 0;
  try {
    const { data, error } = await supabase.rpc('award_points', {
      _source: source,
      _points: points,
      _reference_id: referenceId ?? null,
      _note: note ?? null,
    });
    if (error) { console.warn('award_points', error.message); return 0; }
    return (data as number) || 0;
  } catch (e) {
    console.warn('award_points threw', e);
    return 0;
  }
}
