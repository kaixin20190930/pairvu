export const maintenanceWeights = {
  demand: 20, adoption: 15, credibility: 10, technicalValue: 15,
  completeness: 15, replacementValue: 15, timeliness: 10,
} as const;
export type Dimension = keyof typeof maintenanceWeights;
export type SignalLevel = "none" | "limited" | "sufficient" | "unknown" | "not_applicable";
export type Signal = { level: SignalLevel; evidence?: string };
export type Grade = "S" | "A" | "B" | "C" | "D";
export type Priority = "major_or_flagship" | "routine_priority" | "niche" | "other";
export type UrgentReason = "retirement" | "forced_routing" | "access_restriction" | "major_price" | "license";
export type ScoreInput = {
  signals?: Partial<Record<Dimension, Signal>>;
  priority?: Priority;
  urgency?: { reason: UrgentReason; evidence: string };
};

const factors = { none: 0, limited: 0.5, sufficient: 1 } as const;
const priorities = ["major_or_flagship", "routine_priority", "niche", "other"] as const;
const emergencies = ["retirement", "forced_routing", "access_restriction", "major_price", "license"] as const;
const dayMs = 86400000;

function boundedText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 500 && !/[\u0000-\u001f\u007f]/.test(value);
}
function validDate(value: string) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new Error("Invalid scoring date");
  return ms;
}
function monthAfter(ms: number) {
  const date = new Date(ms);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + 1);
  const end = new Date(date);
  end.setUTCMonth(end.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(day, end.getUTCDate()));
  return date.toISOString();
}

export function gradeForScore(score: number): Grade {
  if (!Number.isFinite(score) || score < 0 || score > 100) throw new Error("Invalid normalized score");
  if (score >= 85) return "S";
  if (score >= 70) return "A";
  if (score >= 50) return "B";
  if (score >= 30) return "C";
  return "D";
}

export function assessMaintenance(input: ScoreInput = {}, firstSeen: string) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      Object.keys(input).some(key => !["signals", "priority", "urgency"].includes(key))) throw new Error("Invalid score input");
  if (input.signals !== undefined && (!input.signals || typeof input.signals !== "object" || Array.isArray(input.signals))) {
    throw new Error("Invalid score signals");
  }
  const supplied = input.signals ?? {};
  if (Object.keys(supplied).some(key => !Object.hasOwn(maintenanceWeights, key))) throw new Error("Invalid score dimension");
  const signals = (Object.keys(maintenanceWeights) as Dimension[]).map(dimension => {
    const signal: Signal | undefined = Object.hasOwn(supplied, dimension) ? supplied[dimension] : { level: "unknown" };
    if (!signal || typeof signal !== "object" || Array.isArray(signal) ||
        Object.keys(signal).some(key => !["level", "evidence"].includes(key))) throw new Error("Invalid score signal");
    const level = signal.level;
    if (typeof level !== "string") throw new Error("Invalid signal level");
    const evaluated = Object.hasOwn(factors, level);
    if (!evaluated && level !== "unknown" && level !== "not_applicable") throw new Error("Invalid signal level");
    if (evaluated && !boundedText(signal.evidence) || signal.evidence !== undefined && !boundedText(signal.evidence)) {
      throw new Error("Scored signals require an evidence reason");
    }
    const weight = maintenanceWeights[dimension];
    const factor = evaluated ? factors[level as keyof typeof factors] : null;
    return { dimension, level, weight, evidence: signal.evidence ?? null,
      evaluatedWeight: evaluated ? weight : 0, points: factor === null ? null : weight * factor };
  });
  const evaluatedWeight = signals.reduce((sum, signal) => sum + signal.evaluatedWeight, 0);
  const points = signals.reduce((sum, signal) => sum + (signal.points ?? 0), 0);
  const score = evaluatedWeight ? points / evaluatedWeight * 100 : null;
  const grade = score === null ? null : gradeForScore(score);
  const priority = input.priority ?? "other";
  if (!priorities.includes(priority)) throw new Error("Invalid intake priority");
  const urgency = input.urgency;
  if (urgency !== undefined && (!urgency || typeof urgency !== "object" || !emergencies.includes(urgency.reason) ||
      !boundedText(urgency.evidence) || Object.keys(urgency).some(key => !["reason", "evidence"].includes(key)))) {
    throw new Error("Invalid urgent override evidence");
  }
  const ms = validDate(firstSeen);
  const reviewDue = urgency || priority === "major_or_flagship" ? new Date(ms + dayMs).toISOString()
    : priority === "routine_priority" ? new Date(ms + 3 * dayMs).toISOString()
    : priority === "niche" ? new Date(ms + 7 * dayMs).toISOString() : monthAfter(ms);
  return {
    signals, evaluatedWeight, points, score, grade,
    status: !evaluatedWeight ? "pending" : evaluatedWeight < 70 ? "provisional" : "graded",
    gradeReason: !evaluatedWeight ? "No evaluable weights; awaiting evidence" :
      evaluatedWeight < 70 ? "Evaluable weight below 70; grade is provisional" : "Grade from full precision normalized score",
    provisionalReviewAt: evaluatedWeight < 70 ? new Date(ms + 7 * dayMs).toISOString() : null,
    priority, urgent: !!urgency, urgentReason: urgency?.reason ?? null, urgentEvidence: urgency?.evidence ?? null,
    firstReviewDue: reviewDue, queuePriority: urgency ? "urgent" : priority,
  };
}
