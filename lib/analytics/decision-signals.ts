export const decisionPurposeV2 = "model_decision_v2";
export const decisionFlagsV2 = [
  "task_coding_interaction", "task_context_interaction", "task_extraction_interaction",
  "task_agents_interaction", "task_decisions_interaction", "task_private_interaction",
  "candidate_selected", "comparison_rendered", "replacement_advice_viewed",
  "source_specification", "source_pricing", "source_evaluation", "source_availability",
] as const;
export type DecisionFlagV2 = typeof decisionFlagsV2[number];
