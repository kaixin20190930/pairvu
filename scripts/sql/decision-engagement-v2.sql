-- Read-only v2 aggregates, separate from the unchanged v1 observation window.
-- Add the verified production enablement lower bound for the first observation.
-- Counts are finalized navigation summaries; lost transports can undercount.
-- The same document ID groups parameter navigations. A new document has a new ID.
with views as (
  select page_path, anonymous_session_id, properties_json
  from product_events
  where event_name = 'landing_view'
    and json_extract(properties_json, '$.purpose') = 'model_decision_v2'
    and occurred_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-28 days')
    and occurred_at < strftime('%Y-%m-%dT%H:%M:%fZ','now')
)
select page_path,
  count(*) as finalized_navigation_summaries,
  count(distinct anonymous_session_id) as document_sessions,
  sum(json_extract(properties_json, '$.task_coding_interaction')) as with_coding_interaction,
  sum(json_extract(properties_json, '$.task_context_interaction')) as with_context_interaction,
  sum(json_extract(properties_json, '$.task_extraction_interaction')) as with_extraction_interaction,
  sum(json_extract(properties_json, '$.task_agents_interaction')) as with_agents_interaction,
  sum(json_extract(properties_json, '$.task_decisions_interaction')) as with_decisions_interaction,
  sum(json_extract(properties_json, '$.task_private_interaction')) as with_private_interaction,
  sum(json_extract(properties_json, '$.candidate_selected')) as with_candidate_selection,
  sum(json_extract(properties_json, '$.comparison_rendered')) as with_valid_dynamic_comparison,
  sum(json_extract(properties_json, '$.replacement_advice_viewed')) as with_replacement_advice,
  sum(json_extract(properties_json, '$.source_pricing')) as with_pricing_source_click,
  sum(json_extract(properties_json, '$.source_specification')) as with_specification_source_click,
  sum(json_extract(properties_json, '$.source_evaluation')) as with_evaluation_source_click,
  sum(json_extract(properties_json, '$.source_availability')) as with_availability_source_click
from views group by page_path order by finalized_navigation_summaries desc;
