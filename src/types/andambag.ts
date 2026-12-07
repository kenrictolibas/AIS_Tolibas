export type HouseholdProfile = 'Solo / Boarding House' | 'Family / Household';

export type ItemTier = 'tier_1' | 'tier_2' | 'extra';

export type ItemStatus = 'verified' | 'needs_confirmation' | 'not_detected';

export type ImageQuality = 'clear' | 'partly_unclear' | 'unusable';

export type ReadinessStatus = 'critical_gaps' | 'basic_ready' | '72_hour_ready';

export interface ChecklistItem {
  name: string;
  tier: ItemTier;
  status: ItemStatus;
  quantity: string;
  check_note: string;
}

export interface AuditResult {
  in_scope: boolean;
  refusal_message: string;
  image_quality: ImageQuality;
  image_quality_note: string;
  profile_used: string;
  items: ChecklistItem[];
  readiness_score: number;
  readiness_status: ReadinessStatus;
  tier1_missing: string[];
  tier2_missing: string[];
  summary: string;
}

export interface SavedChecklist {
  result: AuditResult;
  confirmedIndices: number[];
  savedAt: string;
  answeredModel?: string;
  profile: HouseholdProfile;
  infant: boolean;
  elderlyMeds: boolean;
  pets: boolean;
  notes: string;
}

export interface AnalyzeRequestPayload {
  imageBase64: string;
  mimeType: string;
  profile: HouseholdProfile;
  infant: boolean;
  elderlyMeds: boolean;
  pets: boolean;
  notes: string;
}

export function getEffectiveStatus(
  item: ChecklistItem,
  index: number,
  confirmedSet: Set<number>
): ItemStatus {
  if (item.status === 'needs_confirmation' && confirmedSet.has(index)) {
    return 'verified';
  }
  return item.status;
}

export function getReadinessStatusFromScore(score: number): ReadinessStatus {
  if (score < 50) return 'critical_gaps';
  if (score < 85) return 'basic_ready';
  return '72_hour_ready';
}

export function calculateReadiness(
  items: ChecklistItem[],
  confirmedIndices: number[]
): { score: number; status: ReadinessStatus; verifiedCount: number; totalCoreCount: number } {
  const confirmedSet = new Set(confirmedIndices);
  let points = 0;
  let coreCount = 0;
  let verifiedCount = 0;

  items.forEach((item, index) => {
    if (item.tier !== 'tier_1' && item.tier !== 'tier_2') {
      return;
    }
    coreCount += 1;
    const effective = getEffectiveStatus(item, index, confirmedSet);
    if (effective === 'verified') {
      points += 1;
      verifiedCount += 1;
    } else if (effective === 'needs_confirmation') {
      points += 0.5;
    }
  });

  if (coreCount === 0) {
    return {
      score: 0,
      status: 'critical_gaps',
      verifiedCount: 0,
      totalCoreCount: 0,
    };
  }

  const score = Math.round((100 * points) / coreCount);
  return {
    score,
    status: getReadinessStatusFromScore(score),
    verifiedCount,
    totalCoreCount: coreCount,
  };
}
