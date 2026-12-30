# Source migration register

Source 694f31a75492fe9c042d954e3ae5304915d30d3c, 0195_campaign_creatures. Reviewed 196 ledger entries as source text only. The SQL table set matches the current Drizzle snapshot. This inventory has 455 tables, 1099 foreign keys, 196 account references including unbound candidates, 51 enum types and 1 view. It does not assert the state of a live database.

| Code | Proposed disposition |
| --- | --- |
| T | Transform and migrate through the account adapter. Retain original role and preference history privately. |
| P | Preserve and migrate historical facts when the owning module is ready. |
| B | Reconstruct derived information after comparing retained originals. Keep source evidence. |
| D | Defer until destination functionality exists. Preserve every source version and reference. |
| R | Candidate for retirement pending owner approval. Exclude authentication artifacts from transfer. No source deletion. |

The view public.world_lore_display is a B candidate. Keep its definition with the source release. The Drizzle migration ledger remains source provenance only. No legacy DDL or migration sequence is applied to the destination. Review soft links and payloads before enabling another module. See [the runbook](migration.md) for external roots and ordering.

## Tables

| Source | Future domain | Plan | Source key | Depends on | Preservation |
| --- | --- | --- | --- | --- | --- |
| account | Accounts | T | id | user | retain keys |
| armor_location_reference | Game catalogs | D | location_code | — | retain keys |
| armor_locations | Game catalogs | D | item_id, location_code | items, armor_location_reference | retain keys |
| armor_profiles | Game catalogs | D | id | items | retain keys |
| artwork_collection | Art and licenses | D | id | user | archived, pair files and rights |
| artwork_collection_asset | Art and licenses | D | collection_id, collection_version, asset_id | artwork_collection_version, atlas_asset_version | pair files and rights |
| artwork_collection_version | Art and licenses | P | collection_id, version | artwork_collection, user | retain timeline, review embedded IDs, pair files and rights |
| artwork_grant | Art and licenses | D | collection_id, version, recipient_id | user, artwork_collection_version | pair files and rights |
| artwork_license_review | Art and licenses | D | asset_id, version, review_revision | atlas_asset_version, atlas_source_review | review embedded IDs, pair files and rights |
| artwork_operation | Art and licenses | P | id | user | retain timeline, review embedded IDs, pair files and rights |
| artwork_publication | Art and licenses | D | collection_id, version | artwork_collection_version | pair files and rights |
| atlas_asset | Atlas | D | id | user | archived, pair files and rights |
| atlas_asset_operation | Atlas | P | request_id | user, world | retain timeline, review embedded IDs, pair files and rights |
| atlas_asset_preference | Atlas | D | owner_id | user | review embedded IDs, pair files and rights |
| atlas_asset_usage | Atlas | D | world_id, kind, map_id, revision, asset_id, asset_version | atlas_composition_version, atlas_asset_version | pair files and rights |
| atlas_asset_version | Atlas | P | asset_id, version | atlas_asset | retain timeline, review embedded IDs, pair files and rights |
| atlas_composition | Atlas | D | world_id, kind, map_id | world | review embedded IDs |
| atlas_composition_version | Atlas | P | world_id, kind, map_id, revision | atlas_composition | retain timeline, review embedded IDs |
| atlas_pixel_artwork | Art and licenses | D | asset_id, version | atlas_asset_version | review embedded IDs, pair files and rights |
| atlas_pixel_bundled_artwork | Art and licenses | D | asset_id, version | — | review embedded IDs, pair files and rights |
| atlas_source_parent | Atlas | D | source_id, parent_id | atlas_source_rights | retain keys |
| atlas_source_review | Atlas | D | source_id, revision | atlas_source_rights, user | review embedded IDs |
| atlas_source_rights | Atlas | D | id | user | review embedded IDs |
| atlas_source_use | Atlas | D | world_id, source_id, kind, target_id, version | world, atlas_source_rights | retain keys |
| atlas_template | Atlas | D | id | user, world | archived, review embedded IDs |
| atlas_template_asset_usage | Atlas | D | template_id, template_revision, asset_id, asset_version | atlas_template_version, atlas_asset_version | pair files and rights |
| atlas_template_operation | Atlas | P | request_id | user, world | retain timeline, review embedded IDs |
| atlas_template_version | Atlas | P | template_id, revision | atlas_template, atlas_template_operation | retain timeline, review embedded IDs |
| attribute_score_reference | Game catalogs | D | attribute_key, score | — | retain keys |
| campaign | Campaigns | D | id | user | archived_at |
| campaign_allowed_derived_ability | Campaigns | D | campaign_id, derived_ability_id | campaign, derived_ability | retain keys |
| campaign_allowed_race | Campaigns | D | campaign_id, race_id | campaign, races | retain keys |
| campaign_allowed_system | Campaigns | D | campaign_id, system | campaign | retain keys |
| campaign_character | Characters | D | id | campaign, user, campaign_player, campaign_character | is_npc, archived_at |
| campaign_character_active_condition | Characters | D | id | campaign_character | retain keys |
| campaign_character_active_form | Characters | D | character_id | campaign_character, form_transition_event | review embedded IDs |
| campaign_character_active_health | Characters | D | character_id | campaign_character | retain keys |
| campaign_character_active_health_pool | Characters | D | character_id, pool_key | campaign_character_active_health | retain keys |
| campaign_character_active_mana | Characters | D | character_id, system | campaign_character | retain keys |
| campaign_character_active_modifier | Characters | D | id | campaign_character | retain keys |
| campaign_character_attribute | Characters | D | character_id, attribute_key | campaign_character | retain keys |
| campaign_character_currency_holding | Characters | D | character_id, currency_id | campaign_character, campaign_derived_currency | retain keys |
| campaign_character_firearm_event | Characters | P | id | campaign_character_firearm_state, campaign_character_firearm_preparation, user | retain timeline, review embedded IDs |
| campaign_character_firearm_preparation | Characters | D | id | campaign_character_firearm_state, campaign_session_encounter, campaign_session_encounter_action_declaration, weapon_firing_modes, weapon_profiles, user | review embedded IDs |
| campaign_character_firearm_state | Characters | D | item_instance_id | campaign_character, campaign_character_item_instance, weapon_profiles, weapon_firing_modes, items, user | retain keys |
| campaign_character_injury | Characters | D | id | campaign_character_active_health | retain keys |
| campaign_character_item | Characters | D | character_id, item_id | campaign_character, items | retain keys |
| campaign_character_item_equipment_state | Characters | D | character_id, item_id, state | campaign_character_item | retain keys |
| campaign_character_item_instance | Characters | D | id | campaign_character, items, campaign_character_item_instance | retain keys |
| campaign_character_profile | Characters | D | character_id | campaign_character, races | retain keys |
| campaign_character_skill_allocation | Characters | D | id | campaign_character, skill, campaign_character_skill_allocation | retain keys |
| campaign_character_spell_document | Characters | D | id | campaign_character | retain keys |
| campaign_character_weapon_override | Characters | D | id | campaign, campaign_character, items, user, weapon_profiles, weapon_firing_modes, campaign_character_skill_allocation, campaign_character_attribute | retain keys |
| campaign_creature | Campaigns | D | campaign_id, creature_id | campaign_creature_selection, creatures | retain keys |
| campaign_creature_npc_profile | Campaigns | D | character_id | campaign_character, creatures | retain keys |
| campaign_creature_selection | Campaigns | D | campaign_id | campaign | retain keys |
| campaign_derived_currency | Campaigns | D | id | campaign | retain keys |
| campaign_inventory_item | Campaigns | D | campaign_id, item_id | campaign, items | retain keys |
| campaign_inventory_tag | Campaigns | D | campaign_id, tag_id | campaign, item_tags_catalog | retain keys |
| campaign_invitation | Campaigns | D | id | campaign, user | retain keys |
| campaign_player | Campaigns | D | campaign_id, user_id | campaign, user | retain keys |
| campaign_race | Campaigns | D | campaign_id, race_id | campaign, races | retain keys |
| campaign_session | Tabletop | D | id | campaign | retain keys |
| campaign_session_called_check_batch | Tabletop | D | id | skill, campaign_session, campaign_session_scene, campaign_session_encounter, user | review embedded IDs |
| campaign_session_called_check_event | Tabletop | P | id | campaign_session_called_check_request, user | retain timeline, review embedded IDs |
| campaign_session_called_check_request | Tabletop | D | id | campaign_session_called_check_batch, campaign_session_scene, campaign_session_encounter, campaign_session_roster, campaign_session_roll, campaign_session_called_check_request, user | review embedded IDs |
| campaign_session_effect_duration_binding | Tabletop | D | id | campaign_session_scene, campaign_session_encounter, campaign_character, campaign_character_active_condition, campaign_character_active_modifier | retain keys |
| campaign_session_encounter | Tabletop | D | id | campaign_session_scene | retain keys |
| campaign_session_encounter_action_declaration | Tabletop | D | id | campaign_session_encounter_declaration_checkpoint, campaign_session_encounter_initiative_participant, campaign_session_encounter_pending_action, campaign_session_encounter_action_declaration, user | review embedded IDs |
| campaign_session_encounter_action_declaration_event | Tabletop | P | id | campaign_session_encounter_action_declaration, user | retain timeline, review embedded IDs |
| campaign_session_encounter_declaration_checkpoint | Tabletop | D | id | campaign_session_encounter | review embedded IDs |
| campaign_session_encounter_effect | Tabletop | D | id | campaign_session_encounter_effect_plan, campaign_session_encounter_participant, user | review embedded IDs |
| campaign_session_encounter_effect_plan | Tabletop | D | id | campaign_session_encounter_action_declaration, campaign_session_encounter_participant, user | review embedded IDs |
| campaign_session_encounter_effect_plan_event | Tabletop | P | id | campaign_session_encounter_effect_plan, user | retain timeline, review embedded IDs |
| campaign_session_encounter_firearm_attack | Tabletop | D | id | campaign_session_encounter, campaign_session_encounter_participant, campaign_character_firearm_state, weapon_firing_modes, weapon_profiles, campaign_session_encounter_action_declaration, campaign_session_encounter_pending_action, campaign_session_roll, campaign_session_encounter_effect_plan, user | review embedded IDs |
| campaign_session_encounter_firearm_attack_event | Tabletop | P | id | campaign_session_encounter_firearm_attack, user | retain timeline, review embedded IDs |
| campaign_session_encounter_firearm_bullet | Tabletop | D | id | campaign_session_encounter_firearm_attack, campaign_session_encounter_reaction | review embedded IDs |
| campaign_session_encounter_initiative | Tabletop | D | encounter_id | campaign_session_encounter | retain keys |
| campaign_session_encounter_initiative_participant | Tabletop | D | encounter_id, character_id | campaign_session_encounter_initiative, campaign_session_encounter_participant | retain keys |
| campaign_session_encounter_participant | Tabletop | D | encounter_id, character_id | creatures, campaign_session_encounter | review embedded IDs |
| campaign_session_encounter_pending_action | Tabletop | D | id | campaign_session_encounter_initiative_participant | retain keys |
| campaign_session_encounter_pending_action_source | Tabletop | D | id | campaign_session_encounter_pending_action, campaign_session_encounter_participant | retain keys |
| campaign_session_encounter_reaction | Tabletop | D | id | campaign_session_encounter_reaction, campaign_session_encounter_pending_action, campaign_session_encounter_declaration_checkpoint, campaign_session_encounter_participant, user, campaign_session_encounter_initiative_participant | review embedded IDs |
| campaign_session_encounter_reaction_event | Tabletop | P | id | campaign_session_encounter_reaction, user | retain timeline, review embedded IDs |
| campaign_session_encounter_responder_opportunity | Tabletop | D | id | campaign_session_encounter_action_declaration, campaign_session_encounter_initiative_participant, campaign_session_encounter_reaction, user | retain keys |
| campaign_session_encounter_reward | Tabletop | D | id | campaign_session_encounter, campaign_session_encounter_participant, campaign_character_profile, campaign_session_encounter_reward_decision | retain keys |
| campaign_session_encounter_reward_decision | Tabletop | P | id | campaign_session_encounter, campaign_session_encounter_participant, user | retain timeline, review embedded IDs |
| campaign_session_high_low_event | Tabletop | P | id | campaign_session_high_low_request, user | retain timeline, review embedded IDs |
| campaign_session_high_low_request | Tabletop | D | id | campaign_session, campaign_session_scene, campaign_session_encounter, campaign_session_roster, campaign_session_roll, campaign_session_high_low_request, user | review embedded IDs |
| campaign_session_periodic_health_effect | Tabletop | D | id | campaign_session_encounter_participant | retain keys |
| campaign_session_player_ruling_request | Tabletop | D | id | campaign_session_encounter, campaign_session_encounter_initiative_participant, campaign_session_encounter_participant, campaign_session_encounter_action_declaration, campaign_session_encounter_reaction, campaign_session_encounter_firearm_attack, user | review embedded IDs |
| campaign_session_player_ruling_request_event | Tabletop | P | id | campaign_session_player_ruling_request, user | retain timeline, review embedded IDs |
| campaign_session_prepared_shop | Tabletop | D | session_id, shop_id | campaign_session, shop | retain keys |
| campaign_session_prepared_town | Tabletop | D | session_id, town_id | campaign_session, town | retain keys |
| campaign_session_roll | Tabletop | D | id | campaign_session, campaign_session_scene, campaign_session_encounter, campaign_session_encounter_participant, campaign_session_encounter_pending_action, campaign_session_encounter_reaction, user | review embedded IDs |
| campaign_session_roll_amendment | Tabletop | D | id | campaign_session_roll, campaign_session_roll_amendment, user | review embedded IDs |
| campaign_session_roster | Tabletop | D | session_id, character_id | campaign_session, campaign_character | retain keys |
| campaign_session_scene | Tabletop | D | id | campaign_session | retain keys |
| campaign_session_scene_member | Tabletop | D | scene_id, character_id | campaign_session_scene, campaign_session_roster | retain keys |
| campaign_session_scene_shop | Tabletop | D | scene_id, shop_id | campaign_session_scene, campaign_session_prepared_shop, shop | retain keys |
| campaign_session_scene_shop_visit | Tabletop | D | id | campaign_session_scene, shop, town, user | retain keys |
| campaign_session_scene_shop_visit_member | Tabletop | D | id | campaign_session_scene_shop_visit, campaign_character, user | retain keys |
| campaign_session_scene_town | Tabletop | D | scene_id, town_id | campaign_session_scene, campaign_session_prepared_town, town | retain keys |
| campaign_session_scene_town_npc | Tabletop | D | scene_id, town_id, npc_character_id | campaign_session_scene_town, campaign_character | retain keys |
| campaign_session_scene_town_place | Tabletop | D | scene_id, town_id, place_id | campaign_session_scene_town, town_place | retain keys |
| campaign_session_scene_town_shop | Tabletop | D | scene_id, town_id, shop_id | campaign_session_scene_town, shop | retain keys |
| campaign_skill_exclusion | Campaigns | D | campaign_id, path_key | campaign, skill | retain keys |
| catalog_visibility_activation | Site configuration | P | manifest_hash | — | retain timeline |
| catalog_visibility_scope_activation | Site configuration | P | catalog_key | user | retain timeline |
| challenge_rating_reference | Game catalogs | D | challenge_rating | — | retain keys |
| character_derived_ability | Characters | D | id | campaign_character, derived_ability, user | retain keys |
| character_derived_ability_recharge | Characters | D | id | campaign_character, derived_ability, user, campaign_session, campaign_session_scene, campaign_session_encounter | retain keys |
| character_derived_ability_use | Characters | D | id | campaign_character, derived_ability, character_derived_ability, user, campaign_session, campaign_session_scene, campaign_session_encounter | retain keys |
| chat_message | Chat | D | id | chat_room, user | deleted_at |
| chat_room | Chat | D | id | campaign | retain keys |
| chat_room_member | Chat | D | room_id, user_id | chat_room, user | retain keys |
| companion_disposition_event | Characters | P | id | campaign, campaign_character, user | retain timeline, review embedded IDs |
| companion_profile | Characters | D | character_id | campaign_creature_npc_profile, campaign, user, campaign_character | retain keys |
| companion_profile_event | Characters | P | id | campaign, campaign_character, user | retain timeline, review embedded IDs |
| companion_profile_role | Characters | D | character_id, role | companion_profile | retain keys |
| container_profiles | Inventory | D | item_id | items | review embedded IDs |
| creature_abilities | Game catalogs | D | id | creatures, creature_variants | review embedded IDs |
| creature_ability_effects | Game catalogs | D | id | creature_abilities | review embedded IDs |
| creature_attacks | Game catalogs | D | id | creatures, creature_variants | review embedded IDs |
| creature_attributes | Game catalogs | D | id | creatures, creature_variants | retain keys |
| creature_defenses | Game catalogs | D | id | creatures, creature_variants | retain keys |
| creature_evolution_events | Game catalogs | P | id | campaign, campaign_character, user, creature_evolution_events, creature_evolution_paths, creatures | retain timeline, review embedded IDs |
| creature_evolution_paths | Game catalogs | D | id | creatures | retain keys |
| creature_evolution_requirements | Game catalogs | D | id | creature_evolution_paths, skill, items | retain keys |
| creature_form_access_requirements | Characters | D | id | creature_forms, skill, derived_ability | retain keys |
| creature_form_skill_links | Characters | D | id | creature_forms, skill | retain keys |
| creature_forms | Game catalogs | D | id | creatures | review embedded IDs |
| creature_hit_locations | Game catalogs | D | id | creatures, creature_variants, creature_hp_pools | retain keys |
| creature_hp_pools | Game catalogs | D | id | creatures, creature_variants | retain keys |
| creature_movement | Game catalogs | D | id | creatures, creature_variants | retain keys |
| creature_skill_links | Game catalogs | D | id | creatures, skill, creature_variants | retain keys |
| creature_uses | Game catalogs | D | id | creatures, creature_variants | retain keys |
| creature_variants | Game catalogs | D | id | creatures, challenge_rating_reference | retain keys |
| creature_vessel_profile | Game catalogs | D | item_id | items | retain keys |
| creatures | Game catalogs | D | id | challenge_rating_reference, user, creatures | archived_at, review embedded IDs |
| defense_skill_path_mapping | Atlas | D | id | skill, user | retain keys |
| derived_ability | Game catalogs | D | id | user | archived_at |
| derived_ability_cost | Game catalogs | D | id | derived_ability | retain keys |
| derived_ability_effect | Game catalogs | D | id | derived_ability | review embedded IDs |
| derived_ability_requirement | Game catalogs | D | id | derived_ability, skill | retain keys |
| derived_ability_trigger | Game catalogs | D | id | derived_ability | retain keys |
| derived_ability_use_condition | Game catalogs | D | id | derived_ability | retain keys |
| derived_ability_use_limit | Game catalogs | D | id | derived_ability | retain keys |
| evolution_destination_creation | Game catalogs | D | request_key | — | review embedded IDs |
| firearm_magazine_attachment | Inventory | D | weapon_instance_id | campaign_character_firearm_state, campaign_character_item_instance, weapon_magazines | retain keys |
| form_transition_event | Characters | P | id | form_transition_request, campaign_character, campaign, form_transition_event, races, creatures | retain timeline, review embedded IDs |
| form_transition_request | Characters | D | id | campaign_character, campaign, user, campaign_session_encounter, campaign_session_encounter_pending_action | review embedded IDs |
| form_use_reset_event | Characters | P | id | campaign_character, campaign, user, form_transition_event | retain timeline, review embedded IDs |
| inventory_container_access | Inventory | D | instance_id | container_profiles, campaign_character_item_instance | retain keys |
| inventory_container_substance | Inventory | D | instance_id | container_profiles, campaign_character_item_instance | review embedded IDs |
| inventory_custody_event | Inventory | P | id | campaign_character, campaign_session, campaign_session_scene | retain timeline, review embedded IDs |
| inventory_instance_custody | Inventory | D | instance_id | campaign_session, campaign_session_scene, campaign_character_item_instance | retain keys |
| inventory_instance_location | Inventory | D | instance_id | container_profiles, campaign_character_item_instance | retain keys |
| inventory_stack_custody | Inventory | D | id | campaign_session, campaign_session_scene, campaign_character_item | retain keys |
| inventory_stack_location | Inventory | D | character_id, item_id, container_instance_id | container_profiles, campaign_character_item, campaign_character_item_instance | retain keys |
| item_armor_damage_modifiers | Game catalogs | D | id | items | retain keys |
| item_creature_grant | Game catalogs | D | item_id | items, creatures | retain keys |
| item_effects | Game catalogs | D | id | items | review embedded IDs |
| item_passive_effects | Game catalogs | D | id | items | review embedded IDs |
| item_power_constructions | Game catalogs | D | item_power_id | item_powers | retain keys |
| item_power_effects | Game catalogs | D | id | item_powers | review embedded IDs |
| item_power_resources | Game catalogs | D | item_id | items | retain keys |
| item_power_sources | Game catalogs | D | item_power_id | item_powers, skill | retain keys |
| item_powers | Game catalogs | D | id | items | retain keys |
| item_properties | Game catalogs | D | id | items, creatures | retain keys |
| item_rules | Game catalogs | D | id | — | retain keys |
| item_runtime_profiles | Game catalogs | D | item_id | items | retain keys |
| item_tag_links | Game catalogs | D | item_id, tag_id | items, item_tags_catalog | retain keys |
| item_tags_catalog | Game catalogs | P | id | — | retain timeline |
| items | Game catalogs | D | id | items, user | archived_at |
| lifecycle_audit_event | History | P | id | user | retain timeline, review embedded IDs |
| magazine_ammunition | Inventory | D | magazine_item_id, ammunition_item_id | magazine_profiles, items | retain keys |
| magazine_inventory_operation | Inventory | P | id | campaign_character, user | retain timeline, review embedded IDs |
| magazine_profiles | Inventory | D | item_id | items | retain keys |
| owned_creature_disposition | Game catalogs | D | character_id | campaign_creature_npc_profile, campaign, creature_vessel_profile, user, campaign_character, campaign_character_item_instance | retain keys |
| race_attribute_caps | Game catalogs | D | id | races | retain keys |
| race_evolution_events | Game catalogs | P | id | campaign, campaign_character, user, race_evolution_events, race_evolution_paths, races | retain timeline, review embedded IDs |
| race_evolution_paths | Game catalogs | D | id | races | review embedded IDs |
| race_evolution_requirements | Game catalogs | D | id | race_evolution_paths, skill, items, derived_ability | retain keys |
| race_form_access_requirements | Characters | D | id | race_forms, skill, derived_ability | retain keys |
| race_form_movement_modes | Characters | D | id | race_forms | retain keys |
| race_form_natural_attacks | Characters | D | id | race_forms, skill | review embedded IDs |
| race_form_natural_protection_locations | Characters | D | protection_id, location_key | race_form_natural_protections | retain keys |
| race_form_natural_protections | Characters | D | id | race_forms | retain keys |
| race_form_skill_links | Characters | D | id | race_forms, skill | retain keys |
| race_forms | Game catalogs | D | id | races | review embedded IDs |
| race_movement_modes | Game catalogs | D | id | races | retain keys |
| race_natural_attacks | Game catalogs | D | id | races, skill | review embedded IDs |
| race_natural_protection_locations | Game catalogs | D | protection_id, location_key | race_natural_protections | retain keys |
| race_natural_protections | Game catalogs | D | id | races | retain keys |
| race_skill_links | Game catalogs | D | id | races, skill | retain keys |
| races | Game catalogs | D | id | races, user | archived_at, review embedded IDs |
| session | Accounts | R | id | user | retain keys |
| session_chat_message | Chat | D | id | campaign, user, campaign_character, campaign_session_scene | review embedded IDs |
| shop | Town and commerce | D | id | campaign, user | archived_at |
| shop_commerce_operation | Town and commerce | P | id | campaign, user | retain timeline |
| shop_money_event | Town and commerce | P | id | shop_commerce_operation, shop_transaction, campaign, campaign_character, shop, user | retain timeline, review embedded IDs |
| shop_offering | Town and commerce | D | id | items, shop | retain keys |
| shop_resale_creature | Town and commerce | D | id | items, shop_transaction, shop, campaign_character | retain keys |
| shop_resale_item_instance | Town and commerce | D | id | items, campaign_character_item_instance, shop_transaction, shop, campaign_character | review embedded IDs |
| shop_staff_assignment | Town and commerce | D | id | shop, campaign_character | retain keys |
| shop_transaction | Town and commerce | D | id | shop_transaction_request, shop_commerce_operation, user | review embedded IDs |
| shop_transaction_creature | Town and commerce | D | id | campaign, shop_transaction_line, creatures, campaign_character | retain keys |
| shop_transaction_line | Town and commerce | D | id | shop_transaction, shop_transaction_request_line, shop_offering, items, campaign_character_item_instance | review embedded IDs |
| shop_transaction_request | Town and commerce | D | id | campaign_session_scene_shop_visit, campaign_session_scene_shop_visit_member, shop_commerce_operation, user, shop, campaign_character | retain keys |
| shop_transaction_request_line | Town and commerce | D | id | shop_transaction_request, shop_offering, items, campaign_character_item_instance, creatures, campaign_character, shop_resale_creature | retain keys |
| site_appearance_setting | Art and licenses | D | key | user | pair files and rights |
| skill | Game catalogs | D | id | user | archived_at |
| skill_extension | Game catalogs | D | id | skill | retain keys |
| skill_relationship | Game catalogs | D | id | skill | retain keys |
| sprite_appearance_pin | Art and licenses | D | target_id, revision, collection_id, collection_version, asset_id, asset_version | sprite_appearance_version, artwork_collection_asset, atlas_asset_version, sprite_bundled_asset | pair files and rights |
| sprite_appearance_target | Art and licenses | D | id | races, campaign_character, creatures, items | pair files and rights |
| sprite_appearance_version | Art and licenses | P | target_id, revision | sprite_appearance_target, user | retain timeline, review embedded IDs, pair files and rights |
| sprite_bundled_asset | Art and licenses | D | asset_id, version | — | pair files and rights |
| tabletop_award_supplement | Tabletop | D | id | campaign, user, campaign_character, campaign_session | retain keys |
| tabletop_closeout_award | Tabletop | D | id | tabletop_closeout_award_decision, campaign_character | retain keys |
| tabletop_closeout_award_decision | Tabletop | P | id | user, campaign_session, campaign_session_scene | retain timeline |
| tabletop_live_decision | Tabletop | P | id | campaign, user, campaign_session | retain timeline, review embedded IDs |
| tabletop_map_state | Atlas | D | id | campaign, user, campaign_session | review embedded IDs |
| tabletop_moment | Tabletop | D | id | campaign, user, campaign_session | retain keys |
| tabletop_preparation | Tabletop | D | id | campaign, user, campaign_session, campaign_session_scene | review embedded IDs |
| tabletop_receipt | Tabletop | P | id | campaign, user | retain timeline, review embedded IDs |
| tabletop_source_use_event | Tabletop | P | id | tabletop_source_use_request, user | retain timeline |
| tabletop_source_use_request | Tabletop | D | id | user, campaign_session, campaign_session_scene, campaign_character, campaign_session_roster | review embedded IDs |
| town | Town and commerce | D | id | campaign, user | archived_at |
| town_npc_association | Town and commerce | D | id | town, campaign_character | retain keys |
| town_place | Town and commerce | D | id | user, town | archived_at |
| town_shop_membership | Town and commerce | D | id | town, shop, town_place | retain keys |
| user | Accounts | T | id | — | pair files and rights |
| user_catalog_preferences | Accounts | T | user_id | user | retain timeline |
| user_password_recovery_code | Accounts | R | code_hash | user | retain keys |
| user_role | Accounts | T | user_id, role | user | retain keys |
| verification | Accounts | R | id | — | retain keys |
| weapon_firing_modes | Game catalogs | D | id | weapon_profiles | retain keys |
| weapon_magazines | Inventory | D | weapon_profile_id, magazine_item_id | weapon_profiles, magazine_profiles | retain keys |
| weapon_profiles | Game catalogs | D | id | items | retain keys |
| weapon_skill_path_mappings | Atlas | D | id | skill, user, weapon_profiles, weapon_firing_modes | retain keys |
| world | Worlds | D | id | user | archived_at |
| world_access_audit | Worlds | P | id | world, user | retain timeline, review embedded IDs |
| world_access_invitation | Worlds | D | id | world, user | review embedded IDs |
| world_access_participant | Worlds | D | world_id, user_id | world, user, world_access_invitation | review embedded IDs |
| world_agreement_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_appointment_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_artwork | Art and licenses | D | map_id | world_map_canvas, user | review embedded IDs, pair files and rights |
| world_artwork_version | Art and licenses | P | map_id, revision | world_artwork, user, world_artwork_version | retain timeline, review embedded IDs, pair files and rights |
| world_assignment_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_atlas_connection | Atlas | D | id | world, world_geography, world_atlas_map | archived_at |
| world_atlas_drawing | Atlas | D | id | world, world_atlas_map, world_geography | archived_at, review embedded IDs |
| world_atlas_dungeon_shape | Atlas | D | id | world_atlas_map, world_dungeon_entity | review embedded IDs |
| world_atlas_feature | Atlas | D | id | world, world_atlas_map, world_geography | archived_at, review embedded IDs |
| world_atlas_interior_shape | Atlas | D | id | world_atlas_map, world_interior_entity | review embedded IDs |
| world_atlas_map | Atlas | D | id | world, world_geography, world_atlas_map | archived_at, review embedded IDs |
| world_atlas_milestone_receipt | Atlas | P | world_id, timeline_id, request_id | world_timeline, world_geography, world_historical_entry | retain timeline |
| world_atlas_settlement_shape | Atlas | D | id | world_atlas_map, world_settlement_entity | review embedded IDs |
| world_authoring_selection | Worlds | D | user_id | user, world_campaign_context | retain keys |
| world_belief_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_building_floor | Worlds | D | id | world_map_state_version, world_building_interior | archived, review embedded IDs |
| world_building_floor_operation | Worlds | P | request_id | user, world_building_interior | retain timeline, review embedded IDs |
| world_building_floor_version | Worlds | P | id | world_building_floor_operation, world_building_floor | retain timeline, archived, review embedded IDs |
| world_building_interior | Worlds | D | id | world_settlement_profile, world_town_place | review embedded IDs |
| world_building_interior_source | Worlds | D | id | world_building_interior, world_town_map | retain keys |
| world_calendar | Worlds | D | id | world | archived_at |
| world_calendar_adoption | Worlds | D | id | world_calendar_version | archived_at, review embedded IDs |
| world_calendar_anchor | Worlds | D | version_id | world_day_reference, world_calendar_version | review embedded IDs |
| world_calendar_entry_date | Worlds | D | entry_id | world_historical_entry, world_calendar_anchor | review embedded IDs |
| world_calendar_history | Worlds | P | version_id | world_calendar_version | retain timeline, review embedded IDs |
| world_calendar_preference | Worlds | D | world_id | world, world_calendar_version | retain keys |
| world_calendar_reform | Worlds | D | id | world_calendar_version, world_historical_entry | archived_at, review embedded IDs |
| world_calendar_version | Worlds | P | id | world_calendar | retain timeline, archived_at, review embedded IDs |
| world_campaign_context | Worlds | D | id | campaign, world, user, world_timeline | retain keys |
| world_campaign_context_change | Worlds | D | id | world_campaign_context, user | review embedded IDs |
| world_campaign_continuity | Worlds | D | context_id | world_campaign_context, world, world_source_release | retain keys |
| world_campaign_home | Worlds | D | campaign_id | campaign, world_campaign_context | retain keys |
| world_canon_copy | Worlds | D | request_id | world, user | retain keys |
| world_canon_copy_identity | Worlds | D | request_id, source_id | world_canon_copy | retain keys |
| world_canon_copy_row | Worlds | D | request_id, family, record_key | world_canon_copy | review embedded IDs |
| world_categorical_raster_view | Atlas | D | map_id | world_geo_view, world_raster_source | review embedded IDs, pair files and rights |
| world_celestial_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_chronology_preference | Worlds | P | world_id | world, world_dating_system | retain timeline |
| world_civilization_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_claim_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_classification_tag | Worlds | D | world_id, tag_id | world, item_tags_catalog | retain keys |
| world_conflict_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_continuity_operation | Worlds | P | id | user, campaign, world_campaign_context | retain timeline, review embedded IDs |
| world_continuity_preview | Worlds | D | id | user, campaign, world_source_release | review embedded IDs |
| world_continuity_record | Worlds | D | context_id, source_key | world_campaign_continuity, world_source_release, world_source_blob | review embedded IDs |
| world_continuity_unit | Worlds | D | context_id, unit_key | world_campaign_continuity, world_source_release, world_source_blob | retain keys |
| world_cosmic_connection_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_cosmic_framework_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_cosmic_principle_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_craft | Worlds | D | id | world, world_map_state_version | archived, review embedded IDs |
| world_craft_connection | Worlds | D | id | world_craft_operation, world_craft | archived, review embedded IDs |
| world_craft_connection_version | Worlds | P | connection_id, revision | world_craft_connection, world_craft_operation | retain timeline, review embedded IDs |
| world_craft_deck | Worlds | D | id | world_map_state_version, world_craft | archived, review embedded IDs |
| world_craft_deck_version | Worlds | P | deck_id, revision | world_craft_operation, world_craft_deck | retain timeline, archived, review embedded IDs |
| world_craft_operation | Worlds | P | request_id | world, user | retain timeline, review embedded IDs |
| world_craft_placement | Worlds | D | craft_id | world_craft_operation, world_craft, world_atlas_map, world_terrain | retain keys |
| world_craft_version | Worlds | P | craft_id, revision | world_craft_operation, world_craft | retain timeline, archived, review embedded IDs |
| world_creation_operation | Worlds | P | request_id | world, user | retain timeline, review embedded IDs |
| world_culture_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_dating_system | Worlds | D | id | world | archived_at |
| world_day_reference | Worlds | D | world_id | world | retain keys |
| world_dungeon_entity | Worlds | D | id | world_dungeon_level, world_geography | retain keys |
| world_dungeon_level | Worlds | D | geography_id | world_geography, world_dungeon_site | archived_at |
| world_dungeon_site | Worlds | D | geography_id | world_geography | archived_at |
| world_editor_lease | Worlds | D | world_id | world, user | retain keys |
| world_entry_era | Worlds | D | entry_id, era_id | world_historical_entry, world_historical_era | retain keys |
| world_environment | Worlds | D | map_id | world_map_canvas, user | review embedded IDs |
| world_environment_version | Worlds | P | map_id, revision | world_environment, user, world_environment_version | retain timeline, review embedded IDs |
| world_gameplay_mapping | Atlas | D | context_id, family, definition_id | world_campaign_continuity, world, user, town_place, shop_offering, world_campaign_context, town, shop, campaign_character | retain keys |
| world_geo_dataset | Worlds | D | id | user, world_geo_surface | review embedded IDs, pair files and rights |
| world_geo_feature | Worlds | D | id | world_geo_surface, world_geography | retain keys |
| world_geo_head | Worlds | D | feature_id | world_geo_version | retain keys |
| world_geo_part | Worlds | D | version_id, part, box, algorithm_version | world_geo_version | review embedded IDs |
| world_geo_surface | Worlds | D | id | world, user, world_lore_identity | review embedded IDs |
| world_geo_version | Worlds | P | id | user, world_geo_feature, world_geo_dataset, world_geo_version | retain timeline, archived, review embedded IDs |
| world_geo_view | Worlds | D | map_id | world_geo_surface, world_atlas_map | retain keys |
| world_geography | Atlas | D | id | world, world_geography | archived_at |
| world_government_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_historical_entry | Worlds | D | id | world_timeline, world, world_dating_system | archived_at, review embedded IDs |
| world_historical_era | Worlds | D | id | world_timeline, world, world_dating_system | archived_at, review embedded IDs |
| world_history_head | Worlds | P | timeline_id, entity_id | world_timeline, world_history_version | retain timeline |
| world_history_version | Worlds | P | id | world_timeline, world_historical_entry, world_historical_era, world_dating_system, world_calendar_anchor | retain timeline, review embedded IDs |
| world_history_version_entity | Worlds | P | version_id, target_id | world_history_version, world_lore_identity, world_geography | retain timeline |
| world_history_version_era | Worlds | P | version_id, era_id | world_history_version, world_historical_era | retain timeline |
| world_hydrology | Atlas | P | map_id | world_map_canvas, user | retain timeline, review embedded IDs |
| world_hydrology_version | Atlas | P | map_id, revision | world_hydrology, user, world_hydrology_version | retain timeline, review embedded IDs |
| world_individual_name | Worlds | D | version_id, id | world_lore_version | review embedded IDs |
| world_individual_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_institution_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_interior_entity | Worlds | D | id | world_interior_floor, world_geography | retain keys |
| world_interior_floor | Worlds | D | geography_id | world_geography, world_settlement_entity | archived_at |
| world_labels | Worlds | D | map_id | world_map_canvas, user | review embedded IDs |
| world_labels_version | Worlds | P | map_id, revision | world_labels, user, world_labels_version | retain timeline, review embedded IDs |
| world_language_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_link_head | Worlds | D | timeline_id, link_id | world_timeline, world_link_version | retain keys |
| world_link_identity | Worlds | D | id | world, user, world_timeline | retain keys |
| world_link_version | Worlds | P | id | user, world_link_identity, world_timeline, world_lore_identity, world_lore_version, world_atlas_map, world_calendar, world_calendar_version, world_dating_system, world_calendar_adoption | retain timeline, archived, review embedded IDs |
| world_lore_change | Worlds | D | id | user, world_lore_head, world_lore_version | retain keys |
| world_lore_geography | Atlas | D | version_id, id | world_lore_version, world_geography | review embedded IDs |
| world_lore_head | Worlds | D | timeline_id, entity_id | world_timeline, world_lore_version | retain keys |
| world_lore_history | Worlds | P | version_id, entity_id | world_lore_version, world_history_version | retain timeline |
| world_lore_identity | Worlds | D | id | world, user, world_timeline | retain keys |
| world_lore_participant | Worlds | D | version_id, position | world_lore_version, world_lore_identity | retain keys |
| world_lore_period | Worlds | D | version_id, id | world_lore_version | review embedded IDs |
| world_lore_section | Worlds | D | version_id, id | world_lore_version | retain keys |
| world_lore_version | Worlds | P | id | user, world_lore_identity, world_timeline, world_dating_system, world_calendar_anchor | retain timeline, archived, review embedded IDs |
| world_map_appearance | Art and licenses | D | map_id | world_map_canvas, user | review embedded IDs, pair files and rights |
| world_map_canvas | Atlas | D | map_id | world_atlas_map, world_terrain | review embedded IDs |
| world_map_connection_head | Atlas | D | timeline_id, connection_id | world_timeline, world_map_connection_version | retain keys |
| world_map_connection_history | Atlas | P | id | world_atlas_map, world_geography, world_timeline | retain timeline |
| world_map_connection_version | Atlas | P | id | world_map_connection_history, world_timeline, world_map_connection_version, world_atlas_map, world_geography | retain timeline, archived, review embedded IDs |
| world_map_place | Atlas | D | id | world_map_canvas, world_settlement_profile | retain keys |
| world_map_region | Atlas | D | map_id | world_map_canvas, world_terrain_version, user | retain keys |
| world_map_region_footprint | Atlas | D | map_id | world_map_region, user | review embedded IDs |
| world_map_state | Atlas | D | id | world_atlas_map, world_timeline | retain keys |
| world_map_state_asset_pin | Atlas | D | component_id, asset_id, asset_version | world_map_state_component, atlas_asset_version | pair files and rights |
| world_map_state_component | Atlas | D | id | world, user | review embedded IDs |
| world_map_state_component_ref | Atlas | D | version_id, key | world_map_state_version, world_map_state_component | retain keys |
| world_map_state_geography | Atlas | D | version_id, geography_id | world_map_state_version, world_geography | retain keys |
| world_map_state_head | Atlas | D | timeline_id, state_id | world_timeline, world_map_state_version | retain keys |
| world_map_state_native_dependency | Atlas | D | version_id, source_version_id | world_map_state_version | retain keys |
| world_map_state_native_request | Atlas | D | request_id | world, user, world_timeline | review embedded IDs |
| world_map_state_object | Atlas | D | id | world_atlas_map, world_geography | retain keys |
| world_map_state_version | Atlas | P | id | world_atlas_map, world_map_state, world_timeline, world_map_state_version | retain timeline, archived, review embedded IDs |
| world_map_style | Atlas | D | id | world_map_canvas, user | review embedded IDs |
| world_map_territory | Atlas | D | id | world_atlas_map, world_timeline | retain keys |
| world_map_territory_boundary | Atlas | D | id | world_map_territory | retain keys |
| world_map_territory_history | Atlas | P | version_id, territory_id, entity_id | world_map_state_version, world_map_territory, world_history_version | retain timeline |
| world_map_territory_lore | Atlas | D | version_id, id | world_map_state_version, world_map_territory, world_lore_version | retain keys |
| world_membership_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_network_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_office_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_organization_role_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_organization_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs, pair files and rights |
| world_origin_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_people_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_pixel_appearance | Art and licenses | D | map_id | world_pixel_map, world_timeline, world_historical_era, world_historical_entry | pair files and rights |
| world_pixel_appearance_choice | Art and licenses | D | location_id, world_id, timeline_id | world_pixel_appearance | pair files and rights |
| world_pixel_asset_use | Art and licenses | D | map_id, revision, asset_id, asset_version | world_pixel_map_version, atlas_asset_version | pair files and rights |
| world_pixel_chunk | Atlas | D | hash | — | review embedded IDs |
| world_pixel_chunk_overview | Atlas | B | hash | world_pixel_chunk | review embedded IDs |
| world_pixel_construction_use | Atlas | D | map_id, revision, instance_id | world_pixel_map_version, artwork_collection_version | retain keys |
| world_pixel_map | Atlas | D | id | world, user, world_geography | archived_at, review embedded IDs |
| world_pixel_map_checkpoint | Atlas | D | id | user, world_pixel_map_version | retain keys |
| world_pixel_map_version | Atlas | P | map_id, revision | world_pixel_map, user | retain timeline, review embedded IDs |
| world_pixel_parent_use | Atlas | D | map_id, revision | world_pixel_map_version, world_pixel_map | retain keys |
| world_pixel_structure_use | Atlas | D | map_id, revision, object_id | world_pixel_map_version, world_pixel_map, world_settlement_profile, world_town_place, world_shop, world_shop_location, world_geography | retain keys |
| world_pixel_transition | Atlas | D | id | world, user, world_pixel_map | archived_at |
| world_pixel_transition_version | Atlas | P | transition_id, revision | world_pixel_transition | retain timeline, review embedded IDs |
| world_place_operation | Worlds | P | request_id | user, world_settlement_profile, world_map_canvas | retain timeline, review embedded IDs |
| world_place_person | Worlds | D | id | world_lore_identity, world_geography, world_town_resident | retain keys |
| world_polity_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_population_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_raster_asset | Atlas | D | version_id, key | world_raster_version | pair files and rights |
| world_raster_head | Atlas | D | source_id | world_raster_version | pair files and rights |
| world_raster_source | Atlas | D | id | world_geo_surface | pair files and rights |
| world_raster_version | Atlas | P | id | user, world_raster_source, world_raster_version | retain timeline, archived, review embedded IDs, pair files and rights |
| world_raster_view | Atlas | D | map_id | world_geo_view, world_raster_source | review embedded IDs, pair files and rights |
| world_realm_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_region_hierarchy | Worlds | D | map_id | world_map_region, world_map_canvas, user | retain keys |
| world_region_hierarchy_change | Worlds | D | request_id | world_map_region, user | retain keys |
| world_regional_edit | Worlds | D | request_id | world_map_region, user | review embedded IDs |
| world_relationship_period | Worlds | D | version_id, id | world_lore_version | review embedded IDs |
| world_relationship_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_settlement_entity | Worlds | D | geography_id | world_geography | retain keys |
| world_settlement_history | Worlds | P | geography_id, entry_id | world_settlement_profile, world_historical_entry | retain timeline |
| world_settlement_membership | Worlds | D | composite review | world_settlement_entity | retain keys |
| world_settlement_profile | Worlds | D | geography_id | world_geography, world_lore_identity | retain keys |
| world_shop | Worlds | D | geography_id | world_geography | review embedded IDs |
| world_shop_location | Worlds | D | id | world_shop, world_settlement_profile, world_town_place | retain keys |
| world_shop_offering | Worlds | D | id | items, world_shop | review embedded IDs |
| world_sky_calendar_binding | Worlds | D | version_id, id | world_lore_version, world_calendar_version | retain keys |
| world_sky_calendar_link_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_sky_cycle_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_sky_observation_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_sky_phase | Worlds | D | version_id, id | world_sky_rule, world_lore_version | retain keys |
| world_sky_rule | Worlds | D | version_id | world_lore_version, world_calendar_anchor, world_day_reference | review embedded IDs |
| world_source_blob | Worlds | D | hash | — | review embedded IDs |
| world_source_record | Worlds | D | release_id, key | world_source_release, world_source_blob | review embedded IDs |
| world_source_release | Worlds | D | id | world, user, world_timeline | review embedded IDs |
| world_species_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_story_context | Worlds | D | version_id | world_lore_version, world_dating_system, world_calendar_version | review embedded IDs |
| world_story_source | Worlds | D | version_id, id | world_lore_version | retain keys |
| world_story_version | Worlds | P | version_id | world_lore_version | retain timeline, review embedded IDs |
| world_terrain | Atlas | D | id | world | pair files and rights |
| world_terrain_material | Atlas | D | map_id | world_map_canvas, user | review embedded IDs, pair files and rights |
| world_terrain_material_version | Atlas | P | map_id, revision | world_terrain_material, user | retain timeline, review embedded IDs, pair files and rights |
| world_terrain_refinement | Atlas | D | id | world_terrain, world_terrain_refinement | pair files and rights |
| world_terrain_refinement_geometry | Atlas | D | refinement_id, from_revision | world_terrain_refinement_version | pair files and rights |
| world_terrain_refinement_tile | Atlas | D | refinement_id, lod, tile_x, tile_y, revision | world_terrain_refinement_version | pair files and rights |
| world_terrain_refinement_version | Atlas | P | refinement_id, revision | user, world_terrain_version, world_terrain_refinement, world_terrain_refinement_version | retain timeline, review embedded IDs, pair files and rights |
| world_terrain_relief_group | Atlas | D | id | user, world_terrain, world_map_canvas, world_terrain_relief_group | review embedded IDs, pair files and rights |
| world_terrain_tile | Atlas | D | terrain_id, detail_level, tile_x, tile_y, revision | world_terrain_version | pair files and rights |
| world_terrain_transfer | Atlas | D | request_id | world, user | review embedded IDs, pair files and rights |
| world_terrain_transfer_tile | Atlas | D | request_id, tile_x, tile_y | world_terrain_transfer | pair files and rights |
| world_terrain_version | Atlas | P | terrain_id, revision | user, world_terrain, world_terrain_version | retain timeline, review embedded IDs, pair files and rights |
| world_timeline | Worlds | D | id | world, world_timeline | archived_at |
| world_town_map | Atlas | D | id | world_map_state_version, world_settlement_profile, world_map_canvas, world_map_place | archived, review embedded IDs |
| world_town_map_version | Atlas | P | request_id | user, world_town_map | retain timeline, archived, review embedded IDs |
| world_town_place | Worlds | D | geography_id | world_geography, world_settlement_profile | retain keys |
| world_town_resident | Worlds | D | id | world, world_lore_identity | archived_at |
| world_tradition_version | Worlds | P | version_id | world_lore_version | retain timeline |
| world_underground_connection | Worlds | D | id | world | archived, review embedded IDs |
| world_underground_level | Worlds | D | id | world_map_state_version, world_underground_site | archived, review embedded IDs |
| world_underground_operation | Worlds | P | request_id | world, user | retain timeline, review embedded IDs |
| world_underground_site | Worlds | D | id | world, world_geography | archived, review embedded IDs |
| world_underground_version | Worlds | P | id | world, world_underground_operation | retain timeline, review embedded IDs |
| world_usage_change | Worlds | D | id | world, user, world_usage_grant | review embedded IDs |
| world_usage_grant | Worlds | D | id | world, user | review embedded IDs |

## Account dependencies

Resolve all retained references through the account crosswalk and retain the original row key. Unresolved or deleted actors stay unresolved. Historical authority never grants new access. Session and recovery rows are listed only for scope review.

| Table | Account field | Purpose | Destination domain | Mapping | Risk or requirement |
| --- | --- | --- | --- | --- | --- |
| account | user_id | Provider identity | Accounts | user → stable ID | Keep provenance |
| artwork_collection | owner_id | Owner or participant | Art and licenses | user → stable ID | Keep provenance |
| artwork_collection_version | author_id | Creator or author | Art and licenses | user → stable ID | Keep provenance |
| artwork_grant | recipient_id | Scoped grant or invitation | Art and licenses | user → stable ID | Recheck scope |
| artwork_grant | issuer_id | Scoped grant or invitation | Art and licenses | user → stable ID | Recheck scope |
| artwork_operation | actor_id | Recorded historical actor | Art and licenses | user → stable ID | Keep provenance |
| atlas_asset | owner_id | Owner or participant | Atlas | user → stable ID | Keep provenance |
| atlas_asset_operation | owner_id | Owner or participant | Atlas | user → stable ID | Keep provenance |
| atlas_asset_preference | owner_id | Owner or participant | Atlas | user → stable ID | Keep provenance |
| atlas_source_review | reviewer_id | Account association | Atlas | user → stable ID | Keep provenance |
| atlas_source_rights | owner_id | Owner or participant | Atlas | user → stable ID | Keep provenance |
| atlas_template | owner_id | Owner or participant | Atlas | user → stable ID | Keep provenance |
| atlas_template_operation | owner_id | Owner or participant | Atlas | user → stable ID | Keep provenance |
| campaign | created_by_user_id | Creator or author | Campaigns | user → stable ID | Keep provenance |
| campaign | archived_by_user_id | Archive or deletion actor | Campaigns | user → stable ID | Keep provenance |
| campaign_character | player_user_id | Owner or participant | Characters | user → stable ID | Keep provenance |
| campaign_character | archived_by_user_id | Archive or deletion actor | Characters | user → stable ID | Keep provenance |
| campaign_character_firearm_event | actor_user_id | Recorded historical actor | Characters | user → stable ID | Keep provenance |
| campaign_character_firearm_preparation | created_by_user_id | Creator or author | Characters | user → stable ID | Keep provenance |
| campaign_character_firearm_preparation | resolved_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| campaign_character_firearm_state | initialized_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| campaign_character_firearm_state | updated_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| campaign_character_weapon_override | updated_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| campaign_invitation | actor | Scoped grant or invitation | Campaigns | user → stable ID | Keep provenance |
| campaign_invitation | recipient | Scoped grant or invitation | Campaigns | user → stable ID | Keep provenance |
| campaign_player | user_id | Account association | Campaigns | user → stable ID | Keep provenance |
| campaign_session_called_check_batch | issued_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_called_check_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_called_check_request | revealed_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_action_declaration | created_by_user_id | Creator or author | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_action_declaration | locked_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_action_declaration | committed_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_action_declaration | ended_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_action_declaration | defense_resolved_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_action_declaration_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_effect | amended_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_effect_plan | created_by_user_id | Creator or author | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_effect_plan | reviewed_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_effect_plan | applied_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_effect_plan_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_firearm_attack | created_by_user_id | Creator or author | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_firearm_attack | fired_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_firearm_attack | cancelled_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_firearm_attack_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_reaction | declared_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_reaction | god_approved_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_reaction | ruled_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_reaction_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_responder_opportunity | created_by_user_id | Creator or author | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_responder_opportunity | reconciled_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_encounter_reward_decision | awarded_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_high_low_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_high_low_request | caller_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_high_low_request | created_by_user_id | Creator or author | Tabletop | user → stable ID | Keep provenance |
| campaign_session_player_ruling_request | requested_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_player_ruling_request | resolved_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_player_ruling_request_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| campaign_session_roll | recorded_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_roll | voided_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_roll_amendment | created_by_user_id | Creator or author | Tabletop | user → stable ID | Keep provenance |
| campaign_session_scene_shop_visit | started_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_scene_shop_visit | ended_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_scene_shop_visit_member | entered_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| campaign_session_scene_shop_visit_member | exited_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| catalog_visibility_scope_activation | activated_by_user_id | Account association | Site configuration | user → stable ID | Keep provenance |
| character_derived_ability | acquired_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| character_derived_ability | revoked_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| character_derived_ability_recharge | actor_user_id | Account association | Characters | user → stable ID | Keep provenance |
| character_derived_ability_use | actor_user_id | Account association | Characters | user → stable ID | Keep provenance |
| chat_message | author_user_id | Creator or author | Chat | user → stable ID | Keep provenance |
| chat_message | deleted_by_user_id | Archive or deletion actor | Chat | user → stable ID | Keep provenance |
| chat_room_member | user_id | Account association | Chat | user → stable ID | Keep provenance |
| companion_disposition_event | actor_user_id | Recorded historical actor | Characters | user → stable ID | Keep provenance |
| companion_profile | updated_by_user_id | Account association | Characters | user → stable ID | Keep provenance |
| companion_profile_event | actor_user_id | Recorded historical actor | Characters | user → stable ID | Keep provenance |
| creature_evolution_events | executed_by_user_id | Recorded historical actor | Game catalogs | user → stable ID | Keep provenance |
| creatures | canon_marked_by_user_id | Account association | Game catalogs | user → stable ID | Keep provenance |
| creatures | created_by_user_id | Creator or author | Game catalogs | user → stable ID | Keep provenance |
| creatures | archived_by_user_id | Archive or deletion actor | Game catalogs | user → stable ID | Keep provenance |
| defense_skill_path_mapping | updated_by_user_id | Account association | Atlas | user → stable ID | Keep provenance |
| derived_ability | canon_marked_by_user_id | Account association | Game catalogs | user → stable ID | Keep provenance |
| derived_ability | created_by_user_id | Creator or author | Game catalogs | user → stable ID | Keep provenance |
| derived_ability | archived_by_user_id | Archive or deletion actor | Game catalogs | user → stable ID | Keep provenance |
| evolution_destination_creation | actor_user_id | Account association | Game catalogs | Review unbound ID | Confirm actor semantics |
| form_transition_request | actor_user_id | Account association | Characters | user → stable ID | Keep provenance |
| form_use_reset_event | actor_user_id | Recorded historical actor | Characters | user → stable ID | Keep provenance |
| inventory_container_access | actor_user_id | Scoped grant or invitation | Inventory | Review unbound ID | Confirm actor semantics |
| inventory_custody_event | actor_user_id | Recorded historical actor | Inventory | Review unbound ID | Confirm actor semantics |
| inventory_instance_custody | actor_user_id | Account association | Inventory | Review unbound ID | Confirm actor semantics |
| inventory_stack_custody | actor_user_id | Account association | Inventory | Review unbound ID | Confirm actor semantics |
| items | canon_marked_by_user_id | Account association | Game catalogs | user → stable ID | Keep provenance |
| items | created_by_user_id | Creator or author | Game catalogs | user → stable ID | Keep provenance |
| items | archived_by_user_id | Archive or deletion actor | Game catalogs | user → stable ID | Keep provenance |
| lifecycle_audit_event | actor_user_id | Recorded historical actor | History | user → stable ID | Keep provenance |
| lifecycle_audit_event | owner_user_id_snapshot | Owner or participant | History | Review unbound ID | Confirm actor semantics |
| magazine_inventory_operation | actor_user_id | Recorded historical actor | Inventory | user → stable ID | Keep provenance |
| owned_creature_disposition | updated_by_user_id | Account association | Game catalogs | user → stable ID | Keep provenance |
| race_evolution_events | executed_by_user_id | Recorded historical actor | Game catalogs | user → stable ID | Keep provenance |
| races | canon_marked_by_user_id | Account association | Game catalogs | user → stable ID | Keep provenance |
| races | created_by_user_id | Creator or author | Game catalogs | user → stable ID | Keep provenance |
| races | archived_by_user_id | Archive or deletion actor | Game catalogs | user → stable ID | Keep provenance |
| session | user_id | Exclude sensitive authentication artifacts | Accounts | Exclude values | Keep provenance |
| session_chat_message | actor | Account association | Chat | user → stable ID | Keep provenance |
| shop | archived_by_user_id | Archive or deletion actor | Town and commerce | user → stable ID | Keep provenance |
| shop_commerce_operation | actor_user_id | Recorded historical actor | Town and commerce | user → stable ID | Keep provenance |
| shop_money_event | actor_user_id | Recorded historical actor | Town and commerce | user → stable ID | Keep provenance |
| shop_transaction | completed_by_user_id | Account association | Town and commerce | user → stable ID | Keep provenance |
| shop_transaction_request | requested_by_user_id | Account association | Town and commerce | user → stable ID | Keep provenance |
| shop_transaction_request | resolved_by_user_id | Account association | Town and commerce | user → stable ID | Keep provenance |
| site_appearance_setting | updated_by_user_id | Account association | Art and licenses | user → stable ID | Keep provenance |
| skill | canon_marked_by_user_id | Account association | Game catalogs | user → stable ID | Keep provenance |
| skill | created_by_user_id | Creator or author | Game catalogs | user → stable ID | Keep provenance |
| skill | archived_by_user_id | Archive or deletion actor | Game catalogs | user → stable ID | Keep provenance |
| sprite_appearance_version | author_id | Creator or author | Art and licenses | user → stable ID | Keep provenance |
| tabletop_award_supplement | actor | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_closeout_award_decision | awarded_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_live_decision | actor | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_map_state | actor | Account association | Atlas | user → stable ID | Keep provenance |
| tabletop_moment | actor | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_preparation | actor | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_receipt | actor | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_source_use_event | actor_user_id | Recorded historical actor | Tabletop | user → stable ID | Keep provenance |
| tabletop_source_use_request | requested_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| tabletop_source_use_request | ruled_by_user_id | Account association | Tabletop | user → stable ID | Keep provenance |
| town | archived_by_user_id | Archive or deletion actor | Town and commerce | user → stable ID | Keep provenance |
| town_place | archived_by_user_id | Archive or deletion actor | Town and commerce | user → stable ID | Keep provenance |
| user_catalog_preferences | user_id | Personal visibility choices | Accounts | user → stable ID | Keep provenance |
| user_password_recovery_code | user_id | Exclude sensitive authentication artifacts | Accounts | Exclude values | Keep provenance |
| user_role | user_id | Historical role only | Accounts | user → stable ID | Keep provenance |
| weapon_skill_path_mappings | updated_by_user_id | Account association | Atlas | user → stable ID | Keep provenance |
| world | owner_id | Owner or participant | Worlds | user → stable ID | Keep provenance |
| world_access_audit | actor_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_access_audit | target_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_access_invitation | inviter_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_access_invitation | invitee_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_access_participant | user_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_access_participant | granted_by | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_artwork | updated_by_user_id | Account association | Art and licenses | user → stable ID | Keep provenance |
| world_artwork_version | created_by_user_id | Creator or author | Art and licenses | user → stable ID | Keep provenance |
| world_authoring_selection | user_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_building_floor_operation | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_campaign_context | creator_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_campaign_context_change | actor_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_canon_copy | actor_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_continuity_operation | actor_id | Recorded historical actor | Worlds | user → stable ID | Keep provenance |
| world_continuity_preview | actor_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_craft_operation | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_creation_operation | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_editor_lease | holder_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_environment | updated_by_user_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_environment_version | created_by_user_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_gameplay_mapping | actor_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_geo_dataset | importer_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_geo_surface | creator_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_geo_version | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_hydrology | updated_by_user_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_hydrology_version | created_by_user_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_labels | updated_by_user_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_labels_version | created_by_user_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_link_identity | creator_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_link_version | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_lore_change | actor_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_lore_identity | creator_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_lore_version | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_map_appearance | updated_by_user_id | Account association | Art and licenses | user → stable ID | Keep provenance |
| world_map_connection_version | author_id | Creator or author | Atlas | Review unbound ID | Confirm actor semantics |
| world_map_region | created_by_user_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_map_region_footprint | created_by_user_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_map_state_component | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_map_state_native_request | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_map_state_version | author_id | Creator or author | Atlas | Review unbound ID | Confirm actor semantics |
| world_map_style | created_by_user_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_pixel_map | creator_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_pixel_map | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_pixel_map_checkpoint | creator_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_pixel_map_version | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_pixel_transition | creator_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_pixel_transition | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_place_operation | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_raster_version | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_region_hierarchy | updated_by_user_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_region_hierarchy_change | created_by_user_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_regional_edit | created_by_user_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_source_release | owner_id | Owner or participant | Worlds | user → stable ID | Keep provenance |
| world_source_release | actor_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_terrain_material | updated_by_user_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_terrain_material_version | created_by_user_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_terrain_refinement_version | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_terrain_relief_group | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_terrain_transfer | actor_id | Account association | Atlas | user → stable ID | Keep provenance |
| world_terrain_version | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_town_map_version | author_id | Creator or author | Atlas | user → stable ID | Keep provenance |
| world_underground_operation | author_id | Creator or author | Worlds | user → stable ID | Keep provenance |
| world_usage_change | actor_id | Account association | Worlds | user → stable ID | Keep provenance |
| world_usage_grant | recipient_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |
| world_usage_grant | issuer_id | Scoped grant or invitation | Worlds | user → stable ID | Recheck scope |

## Foreign key register

Source deletion rules are recorded for dependency analysis only. Do not propagate deletes.

| From | Fields | To | Referenced fields | Source delete rule |
| --- | --- | --- | --- | --- |
| account | user_id | user | id | cascade |
| armor_locations | item_id | items | id | cascade |
| armor_locations | location_code | armor_location_reference | location_code | restrict |
| armor_profiles | item_id | items | id | cascade |
| artwork_collection | owner_id | user | id | restrict |
| artwork_collection_asset | collection_id, collection_version | artwork_collection_version | collection_id, version | restrict |
| artwork_collection_asset | asset_id, asset_version | atlas_asset_version | asset_id, version | restrict |
| artwork_collection_version | collection_id | artwork_collection | id | restrict |
| artwork_collection_version | author_id | user | id | restrict |
| artwork_grant | recipient_id | user | id | restrict |
| artwork_grant | issuer_id | user | id | restrict |
| artwork_grant | collection_id, version | artwork_collection_version | collection_id, version | restrict |
| artwork_license_review | asset_id, version | atlas_asset_version | asset_id, version | restrict |
| artwork_license_review | source_id, review_revision | atlas_source_review | source_id, revision | restrict |
| artwork_operation | actor_id | user | id | restrict |
| artwork_publication | collection_id, version | artwork_collection_version | collection_id, version | restrict |
| atlas_asset | owner_id | user | id | restrict |
| atlas_asset_operation | owner_id | user | id | restrict |
| atlas_asset_operation | world_id | world | id | restrict |
| atlas_asset_preference | owner_id | user | id | restrict |
| atlas_asset_usage | world_id, kind, map_id, revision | atlas_composition_version | world_id, kind, map_id, revision | restrict |
| atlas_asset_usage | asset_id, asset_version | atlas_asset_version | asset_id, version | restrict |
| atlas_asset_version | asset_id | atlas_asset | id | restrict |
| atlas_composition | world_id | world | id | restrict |
| atlas_composition_version | world_id, kind, map_id | atlas_composition | world_id, kind, map_id | restrict |
| atlas_pixel_artwork | asset_id, version | atlas_asset_version | asset_id, version | restrict |
| atlas_source_parent | source_id | atlas_source_rights | id | restrict |
| atlas_source_parent | parent_id | atlas_source_rights | id | restrict |
| atlas_source_review | source_id | atlas_source_rights | id | restrict |
| atlas_source_review | reviewer_id | user | id | restrict |
| atlas_source_rights | owner_id | user | id | restrict |
| atlas_source_use | world_id | world | id | restrict |
| atlas_source_use | source_id | atlas_source_rights | id | restrict |
| atlas_template | owner_id | user | id | restrict |
| atlas_template | world_id | world | id | restrict |
| atlas_template_asset_usage | template_id, template_revision | atlas_template_version | template_id, revision | restrict |
| atlas_template_asset_usage | asset_id, asset_version | atlas_asset_version | asset_id, version | restrict |
| atlas_template_operation | owner_id | user | id | restrict |
| atlas_template_operation | world_id | world | id | restrict |
| atlas_template_version | template_id | atlas_template | id | restrict |
| atlas_template_version | request_id | atlas_template_operation | request_id | restrict |
| campaign | created_by_user_id | user | id | no action |
| campaign | archived_by_user_id | user | id | set null |
| campaign_allowed_derived_ability | campaign_id | campaign | id | cascade |
| campaign_allowed_derived_ability | derived_ability_id | derived_ability | id | restrict |
| campaign_allowed_race | campaign_id | campaign | id | cascade |
| campaign_allowed_race | race_id | races | id | restrict |
| campaign_allowed_system | campaign_id | campaign | id | cascade |
| campaign_character | campaign_id | campaign | id | cascade |
| campaign_character | player_user_id | user | id | cascade |
| campaign_character | archived_by_user_id | user | id | set null |
| campaign_character | campaign_id, player_user_id | campaign_player | campaign_id, user_id | cascade |
| campaign_character | owner_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| campaign_character_active_condition | character_id | campaign_character | id | cascade |
| campaign_character_active_form | character_id | campaign_character | id | restrict |
| campaign_character_active_form | entry_event_id, character_id | form_transition_event | id, character_id | restrict |
| campaign_character_active_health | character_id | campaign_character | id | cascade |
| campaign_character_active_health_pool | character_id | campaign_character_active_health | character_id | cascade |
| campaign_character_active_mana | character_id | campaign_character | id | cascade |
| campaign_character_active_modifier | character_id | campaign_character | id | cascade |
| campaign_character_attribute | character_id | campaign_character | id | cascade |
| campaign_character_currency_holding | character_id | campaign_character | id | cascade |
| campaign_character_currency_holding | currency_id | campaign_derived_currency | id | restrict |
| campaign_character_firearm_event | item_instance_id, campaign_id, character_id | campaign_character_firearm_state | item_instance_id, campaign_id, character_id | restrict |
| campaign_character_firearm_event | preparation_id, item_instance_id, campaign_id, character_id | campaign_character_firearm_preparation | id, item_instance_id, campaign_id, character_id | restrict |
| campaign_character_firearm_event | actor_user_id | user | id | restrict |
| campaign_character_firearm_preparation | item_instance_id, campaign_id, character_id, item_id, weapon_profile_id | campaign_character_firearm_state | item_instance_id, campaign_id, character_id, item_id, weapon_profile_id | restrict |
| campaign_character_firearm_preparation | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_character_firearm_preparation | action_declaration_id, pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, pending_action_id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_character_firearm_preparation | target_firing_mode_id, weapon_profile_id | weapon_firing_modes | id, weapon_profile_id | restrict |
| campaign_character_firearm_preparation | ammunition_profile_id, ammunition_item_id | weapon_profiles | id, item_id | restrict |
| campaign_character_firearm_preparation | created_by_user_id | user | id | restrict |
| campaign_character_firearm_preparation | resolved_by_user_id | user | id | restrict |
| campaign_character_firearm_state | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| campaign_character_firearm_state | item_instance_id, character_id, item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| campaign_character_firearm_state | weapon_profile_id, item_id | weapon_profiles | id, item_id | restrict |
| campaign_character_firearm_state | selected_firing_mode_id, weapon_profile_id | weapon_firing_modes | id, weapon_profile_id | restrict |
| campaign_character_firearm_state | loaded_ammunition_profile_id, loaded_ammunition_item_id | weapon_profiles | id, item_id | restrict |
| campaign_character_firearm_state | loaded_ammunition_item_id | items | id | restrict |
| campaign_character_firearm_state | initialized_by_user_id | user | id | restrict |
| campaign_character_firearm_state | updated_by_user_id | user | id | restrict |
| campaign_character_injury | character_id | campaign_character_active_health | character_id | cascade |
| campaign_character_item | character_id | campaign_character | id | cascade |
| campaign_character_item | item_id | items | id | restrict |
| campaign_character_item_equipment_state | character_id, item_id | campaign_character_item | character_id, item_id | cascade |
| campaign_character_item_instance | character_id | campaign_character | id | cascade |
| campaign_character_item_instance | item_id | items | id | restrict |
| campaign_character_item_instance | loaded_ammunition_item_id | items | id | restrict |
| campaign_character_item_instance | provenance_source_instance_id | campaign_character_item_instance | id | set null |
| campaign_character_profile | character_id | campaign_character | id | cascade |
| campaign_character_profile | race_id | races | id | restrict |
| campaign_character_skill_allocation | character_id | campaign_character | id | cascade |
| campaign_character_skill_allocation | skill_id | skill | id | restrict |
| campaign_character_skill_allocation | parent_allocation_id, character_id | campaign_character_skill_allocation | id, character_id | cascade |
| campaign_character_spell_document | character_id | campaign_character | id | cascade |
| campaign_character_weapon_override | campaign_id | campaign | id | cascade |
| campaign_character_weapon_override | character_id | campaign_character | id | cascade |
| campaign_character_weapon_override | item_id | items | id | restrict |
| campaign_character_weapon_override | updated_by_user_id | user | id | restrict |
| campaign_character_weapon_override | character_id, campaign_id | campaign_character | id, campaign_id | cascade |
| campaign_character_weapon_override | weapon_profile_id, item_id | weapon_profiles | id, item_id | restrict |
| campaign_character_weapon_override | firing_mode_id, weapon_profile_id | weapon_firing_modes | id, weapon_profile_id | restrict |
| campaign_character_weapon_override | skill_allocation_id, character_id | campaign_character_skill_allocation | id, character_id | restrict |
| campaign_character_weapon_override | character_id, attribute_key | campaign_character_attribute | character_id, attribute_key | restrict |
| campaign_creature | campaign_id | campaign_creature_selection | campaign_id | cascade |
| campaign_creature | creature_id | creatures | id | restrict |
| campaign_creature_npc_profile | character_id | campaign_character | id | cascade |
| campaign_creature_npc_profile | creature_id | creatures | id | restrict |
| campaign_creature_selection | campaign_id | campaign | id | cascade |
| campaign_derived_currency | campaign_id | campaign | id | cascade |
| campaign_inventory_item | campaign_id | campaign | id | cascade |
| campaign_inventory_item | item_id | items | id | restrict |
| campaign_inventory_tag | campaign_id | campaign | id | cascade |
| campaign_inventory_tag | tag_id | item_tags_catalog | id | restrict |
| campaign_invitation | campaign_id | campaign | id | cascade |
| campaign_invitation | actor | user | id | restrict |
| campaign_invitation | recipient | user | id | cascade |
| campaign_player | campaign_id | campaign | id | cascade |
| campaign_player | user_id | user | id | cascade |
| campaign_race | campaign_id | campaign | id | cascade |
| campaign_race | race_id | races | id | restrict |
| campaign_session | campaign_id | campaign | id | cascade |
| campaign_session_called_check_batch | endpoint_skill_id | skill | id | restrict |
| campaign_session_called_check_batch | session_id, campaign_id | campaign_session | id, campaign_id | restrict |
| campaign_session_called_check_batch | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| campaign_session_called_check_batch | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_called_check_batch | issued_by_user_id | user | id | restrict |
| campaign_session_called_check_event | request_id, campaign_id, session_id | campaign_session_called_check_request | id, campaign_id, session_id | restrict |
| campaign_session_called_check_event | actor_user_id | user | id | restrict |
| campaign_session_called_check_request | batch_id, campaign_id, session_id | campaign_session_called_check_batch | id, campaign_id, session_id | restrict |
| campaign_session_called_check_request | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| campaign_session_called_check_request | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_called_check_request | session_id, recipient_character_id | campaign_session_roster | session_id, character_id | restrict |
| campaign_session_called_check_request | roll_id, campaign_id, session_id | campaign_session_roll | id, campaign_id, session_id | restrict |
| campaign_session_called_check_request | parent_request_id, campaign_id, session_id | campaign_session_called_check_request | id, campaign_id, session_id | restrict |
| campaign_session_called_check_request | revealed_by_user_id | user | id | restrict |
| campaign_session_effect_duration_binding | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| campaign_session_effect_duration_binding | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_effect_duration_binding | character_id, campaign_id | campaign_character | id, campaign_id | cascade |
| campaign_session_effect_duration_binding | condition_id, character_id | campaign_character_active_condition | id, character_id | cascade |
| campaign_session_effect_duration_binding | modifier_id, character_id | campaign_character_active_modifier | id, character_id | cascade |
| campaign_session_encounter | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | cascade |
| campaign_session_encounter_action_declaration | checkpoint_id, encounter_id | campaign_session_encounter_declaration_checkpoint | id, encounter_id | restrict |
| campaign_session_encounter_action_declaration | encounter_id, scene_id, session_id, campaign_id, actor_character_id | campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_action_declaration | pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_pending_action | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_action_declaration | supersedes_declaration_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_action_declaration | created_by_user_id | user | id | restrict |
| campaign_session_encounter_action_declaration | locked_by_user_id | user | id | restrict |
| campaign_session_encounter_action_declaration | committed_by_user_id | user | id | restrict |
| campaign_session_encounter_action_declaration | ended_by_user_id | user | id | restrict |
| campaign_session_encounter_action_declaration | defense_resolved_by_user_id | user | id | restrict |
| campaign_session_encounter_action_declaration_event | declaration_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_action_declaration_event | actor_user_id | user | id | restrict |
| campaign_session_encounter_declaration_checkpoint | encounter_id | campaign_session_encounter | id | restrict |
| campaign_session_encounter_effect | plan_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_effect_plan | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_effect | encounter_id, scene_id, session_id, campaign_id, target_participant_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_effect | amended_by_user_id | user | id | restrict |
| campaign_session_encounter_effect_plan | declaration_id, pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, pending_action_id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_effect_plan | encounter_id, scene_id, session_id, campaign_id, actor_participant_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_effect_plan | created_by_user_id | user | id | restrict |
| campaign_session_encounter_effect_plan | reviewed_by_user_id | user | id | restrict |
| campaign_session_encounter_effect_plan | applied_by_user_id | user | id | restrict |
| campaign_session_encounter_effect_plan_event | plan_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_effect_plan | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_effect_plan_event | actor_user_id | user | id | restrict |
| campaign_session_encounter_firearm_attack | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_attack | encounter_id, scene_id, session_id, campaign_id, actor_participant_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_firearm_attack | encounter_id, scene_id, session_id, campaign_id, target_participant_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_firearm_attack | item_instance_id, campaign_id, actor_participant_id, item_id, weapon_profile_id | campaign_character_firearm_state | item_instance_id, campaign_id, character_id, item_id, weapon_profile_id | restrict |
| campaign_session_encounter_firearm_attack | firing_mode_id, weapon_profile_id | weapon_firing_modes | id, weapon_profile_id | restrict |
| campaign_session_encounter_firearm_attack | ammunition_profile_id, ammunition_item_id | weapon_profiles | id, item_id | restrict |
| campaign_session_encounter_firearm_attack | aim_declaration_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_attack | aim_pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_pending_action | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_attack | trigger_declaration_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_attack | trigger_pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_pending_action | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_attack | attack_roll_id | campaign_session_roll | id | restrict |
| campaign_session_encounter_firearm_attack | effect_plan_id | campaign_session_encounter_effect_plan | id | restrict |
| campaign_session_encounter_firearm_attack | created_by_user_id | user | id | restrict |
| campaign_session_encounter_firearm_attack | fired_by_user_id | user | id | restrict |
| campaign_session_encounter_firearm_attack | cancelled_by_user_id | user | id | restrict |
| campaign_session_encounter_firearm_attack_event | attack_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_firearm_attack | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_attack_event | actor_user_id | user | id | restrict |
| campaign_session_encounter_firearm_bullet | attack_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_firearm_attack | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_firearm_bullet | cancelled_by_reaction_id | campaign_session_encounter_reaction | id | restrict |
| campaign_session_encounter_initiative | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | cascade |
| campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_initiative | encounter_id, scene_id, session_id, campaign_id | cascade |
| campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id, character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_participant | creature_id | creatures | id | restrict |
| campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | cascade |
| campaign_session_encounter_pending_action | encounter_id, scene_id, session_id, campaign_id, actor_character_id | campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id, character_id | cascade |
| campaign_session_encounter_pending_action_source | pending_action_id, encounter_id, scene_id, session_id, campaign_id, source_character_id | campaign_session_encounter_pending_action | id, encounter_id, scene_id, session_id, campaign_id, actor_character_id | cascade |
| campaign_session_encounter_pending_action_source | encounter_id, scene_id, session_id, campaign_id, source_character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_reaction | opposes_reaction_id | campaign_session_encounter_reaction | id | restrict |
| campaign_session_encounter_reaction | pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_pending_action | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_reaction | checkpoint_id, encounter_id | campaign_session_encounter_declaration_checkpoint | id, encounter_id | restrict |
| campaign_session_encounter_reaction | encounter_id, scene_id, session_id, campaign_id, protected_target_character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_reaction | encounter_id, scene_id, session_id, campaign_id, target_character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_reaction | declared_by_user_id | user | id | restrict |
| campaign_session_encounter_reaction | god_approved_by_user_id | user | id | restrict |
| campaign_session_encounter_reaction | ruled_by_user_id | user | id | restrict |
| campaign_session_encounter_reaction | encounter_id, scene_id, session_id, campaign_id, reactor_character_id | campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_reaction_event | reaction_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_reaction | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_reaction_event | actor_user_id | user | id | restrict |
| campaign_session_encounter_responder_opportunity | declaration_id, pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, pending_action_id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_responder_opportunity | encounter_id, scene_id, session_id, campaign_id, responder_character_id | campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_responder_opportunity | reaction_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_reaction | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_responder_opportunity | created_by_user_id | user | id | restrict |
| campaign_session_encounter_responder_opportunity | reconciled_by_user_id | user | id | restrict |
| campaign_session_encounter_reward | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_reward | encounter_id, scene_id, session_id, campaign_id, character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_reward | character_id | campaign_character_profile | character_id | restrict |
| campaign_session_encounter_reward | decision_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_reward_decision | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_reward_decision | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_encounter_reward_decision | encounter_id, scene_id, session_id, campaign_id, defeated_participant_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_encounter_reward_decision | awarded_by_user_id | user | id | restrict |
| campaign_session_high_low_event | request_id, campaign_id, session_id | campaign_session_high_low_request | id, campaign_id, session_id | restrict |
| campaign_session_high_low_event | actor_user_id | user | id | restrict |
| campaign_session_high_low_request | session_id, campaign_id | campaign_session | id, campaign_id | restrict |
| campaign_session_high_low_request | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| campaign_session_high_low_request | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_high_low_request | session_id, participant_character_id | campaign_session_roster | session_id, character_id | restrict |
| campaign_session_high_low_request | roll_id, campaign_id, session_id | campaign_session_roll | id, campaign_id, session_id | restrict |
| campaign_session_high_low_request | parent_request_id, campaign_id, session_id | campaign_session_high_low_request | id, campaign_id, session_id | restrict |
| campaign_session_high_low_request | caller_user_id | user | id | restrict |
| campaign_session_high_low_request | created_by_user_id | user | id | restrict |
| campaign_session_periodic_health_effect | encounter_id, scene_id, session_id, campaign_id, character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | cascade |
| campaign_session_player_ruling_request | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_player_ruling_request | encounter_id, scene_id, session_id, campaign_id, character_id | campaign_session_encounter_initiative_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_player_ruling_request | encounter_id, scene_id, session_id, campaign_id, target_participant_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_player_ruling_request | linked_declaration_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_action_declaration | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_player_ruling_request | linked_reaction_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_reaction | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_player_ruling_request | linked_firearm_attack_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_firearm_attack | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_player_ruling_request | requested_by_user_id | user | id | restrict |
| campaign_session_player_ruling_request | resolved_by_user_id | user | id | restrict |
| campaign_session_player_ruling_request_event | request_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_player_ruling_request | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_player_ruling_request_event | actor_user_id | user | id | restrict |
| campaign_session_prepared_shop | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| campaign_session_prepared_shop | shop_id, campaign_id | shop | id, campaign_id | restrict |
| campaign_session_prepared_town | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| campaign_session_prepared_town | town_id, campaign_id | town | id, campaign_id | restrict |
| campaign_session_roll | session_id, campaign_id | campaign_session | id, campaign_id | restrict |
| campaign_session_roll | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| campaign_session_roll | encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter | id, scene_id, session_id, campaign_id | restrict |
| campaign_session_roll | encounter_id, scene_id, session_id, campaign_id, roller_character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_roll | encounter_id, scene_id, session_id, campaign_id, target_character_id | campaign_session_encounter_participant | encounter_id, scene_id, session_id, campaign_id, character_id | restrict |
| campaign_session_roll | pending_action_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_pending_action | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_roll | reaction_id, encounter_id, scene_id, session_id, campaign_id | campaign_session_encounter_reaction | id, encounter_id, scene_id, session_id, campaign_id | restrict |
| campaign_session_roll | recorded_by_user_id | user | id | restrict |
| campaign_session_roll | voided_by_user_id | user | id | restrict |
| campaign_session_roll_amendment | roll_id, campaign_id, session_id | campaign_session_roll | id, campaign_id, session_id | restrict |
| campaign_session_roll_amendment | previous_amendment_id, roll_id, campaign_id, session_id | campaign_session_roll_amendment | id, roll_id, campaign_id, session_id | restrict |
| campaign_session_roll_amendment | created_by_user_id | user | id | restrict |
| campaign_session_roster | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| campaign_session_roster | character_id, campaign_id | campaign_character | id, campaign_id | cascade |
| campaign_session_scene | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| campaign_session_scene_member | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | cascade |
| campaign_session_scene_member | session_id, character_id | campaign_session_roster | session_id, character_id | restrict |
| campaign_session_scene_shop | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | cascade |
| campaign_session_scene_shop | session_id, campaign_id, shop_id | campaign_session_prepared_shop | session_id, campaign_id, shop_id | restrict |
| campaign_session_scene_shop | shop_id, campaign_id | shop | id, campaign_id | restrict |
| campaign_session_scene_shop_visit | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | cascade |
| campaign_session_scene_shop_visit | shop_id, campaign_id | shop | id, campaign_id | restrict |
| campaign_session_scene_shop_visit | town_id, campaign_id | town | id, campaign_id | restrict |
| campaign_session_scene_shop_visit | started_by_user_id | user | id | restrict |
| campaign_session_scene_shop_visit | ended_by_user_id | user | id | restrict |
| campaign_session_scene_shop_visit_member | visit_id, scene_id, session_id, campaign_id | campaign_session_scene_shop_visit | id, scene_id, session_id, campaign_id | cascade |
| campaign_session_scene_shop_visit_member | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| campaign_session_scene_shop_visit_member | entered_by_user_id | user | id | restrict |
| campaign_session_scene_shop_visit_member | exited_by_user_id | user | id | restrict |
| campaign_session_scene_town | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | cascade |
| campaign_session_scene_town | session_id, campaign_id, town_id | campaign_session_prepared_town | session_id, campaign_id, town_id | restrict |
| campaign_session_scene_town | town_id, campaign_id | town | id, campaign_id | restrict |
| campaign_session_scene_town_npc | scene_id, session_id, campaign_id, town_id | campaign_session_scene_town | scene_id, session_id, campaign_id, town_id | cascade |
| campaign_session_scene_town_npc | npc_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| campaign_session_scene_town_place | scene_id, session_id, campaign_id, town_id | campaign_session_scene_town | scene_id, session_id, campaign_id, town_id | cascade |
| campaign_session_scene_town_place | place_id, town_id, campaign_id | town_place | id, town_id, campaign_id | restrict |
| campaign_session_scene_town_shop | scene_id, session_id, campaign_id, town_id | campaign_session_scene_town | scene_id, session_id, campaign_id, town_id | cascade |
| campaign_session_scene_town_shop | shop_id, campaign_id | shop | id, campaign_id | restrict |
| campaign_skill_exclusion | campaign_id | campaign | id | cascade |
| campaign_skill_exclusion | skill_id | skill | id | restrict |
| catalog_visibility_scope_activation | activated_by_user_id | user | id | restrict |
| character_derived_ability | character_id | campaign_character | id | cascade |
| character_derived_ability | derived_ability_id | derived_ability | id | restrict |
| character_derived_ability | acquired_by_user_id | user | id | set null |
| character_derived_ability | revoked_by_user_id | user | id | set null |
| character_derived_ability_recharge | character_id | campaign_character | id | cascade |
| character_derived_ability_recharge | derived_ability_id | derived_ability | id | restrict |
| character_derived_ability_recharge | actor_user_id | user | id | set null |
| character_derived_ability_recharge | session_id | campaign_session | id | restrict |
| character_derived_ability_recharge | scene_id | campaign_session_scene | id | restrict |
| character_derived_ability_recharge | encounter_id | campaign_session_encounter | id | restrict |
| character_derived_ability_use | character_id | campaign_character | id | cascade |
| character_derived_ability_use | derived_ability_id | derived_ability | id | restrict |
| character_derived_ability_use | ownership_id | character_derived_ability | id | restrict |
| character_derived_ability_use | actor_user_id | user | id | set null |
| character_derived_ability_use | session_id | campaign_session | id | restrict |
| character_derived_ability_use | scene_id | campaign_session_scene | id | restrict |
| character_derived_ability_use | encounter_id | campaign_session_encounter | id | restrict |
| chat_message | room_id | chat_room | id | cascade |
| chat_message | author_user_id | user | id | restrict |
| chat_message | deleted_by_user_id | user | id | restrict |
| chat_room | campaign_id | campaign | id | cascade |
| chat_room_member | room_id | chat_room | id | cascade |
| chat_room_member | user_id | user | id | cascade |
| companion_disposition_event | campaign_id | campaign | id | restrict |
| companion_disposition_event | character_id | campaign_character | id | restrict |
| companion_disposition_event | actor_user_id | user | id | restrict |
| companion_profile | character_id | campaign_creature_npc_profile | character_id | restrict |
| companion_profile | campaign_id | campaign | id | restrict |
| companion_profile | updated_by_user_id | user | id | restrict |
| companion_profile | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| companion_profile_event | campaign_id | campaign | id | restrict |
| companion_profile_event | character_id | campaign_character | id | restrict |
| companion_profile_event | actor_user_id | user | id | restrict |
| companion_profile_role | character_id | companion_profile | character_id | cascade |
| container_profiles | item_id | items | id | cascade |
| creature_abilities | creature_id | creatures | id | cascade |
| creature_abilities | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_ability_effects | ability_id | creature_abilities | id | cascade |
| creature_attacks | creature_id | creatures | id | cascade |
| creature_attacks | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_attributes | creature_id | creatures | id | cascade |
| creature_attributes | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_defenses | creature_id | creatures | id | cascade |
| creature_defenses | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_evolution_events | campaign_id | campaign | id | restrict |
| creature_evolution_events | character_id | campaign_character | id | restrict |
| creature_evolution_events | executed_by_user_id | user | id | restrict |
| creature_evolution_events | reverses_event_id | creature_evolution_events | id | no action |
| creature_evolution_events | path_id | creature_evolution_paths | id | restrict |
| creature_evolution_events | source_creature_id | creatures | id | restrict |
| creature_evolution_events | destination_creature_id | creatures | id | restrict |
| creature_evolution_paths | source_creature_id | creatures | id | cascade |
| creature_evolution_paths | destination_creature_id | creatures | id | restrict |
| creature_evolution_requirements | path_id | creature_evolution_paths | id | cascade |
| creature_evolution_requirements | skill_id | skill | id | restrict |
| creature_evolution_requirements | item_id | items | id | restrict |
| creature_form_access_requirements | form_id | creature_forms | id | cascade |
| creature_form_access_requirements | skill_id | skill | id | restrict |
| creature_form_access_requirements | required_derived_ability_id | derived_ability | id | restrict |
| creature_form_skill_links | form_id | creature_forms | id | cascade |
| creature_form_skill_links | skill_id | skill | id | restrict |
| creature_forms | creature_id | creatures | id | cascade |
| creature_hit_locations | creature_id | creatures | id | cascade |
| creature_hit_locations | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_hit_locations | hp_pool_id, creature_id | creature_hp_pools | id, creature_id | restrict |
| creature_hit_locations | hp_pool_id, variant_id | creature_hp_pools | id, variant_id | restrict |
| creature_hp_pools | creature_id | creatures | id | cascade |
| creature_hp_pools | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_movement | creature_id | creatures | id | cascade |
| creature_movement | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_skill_links | creature_id | creatures | id | cascade |
| creature_skill_links | skill_id | skill | id | restrict |
| creature_skill_links | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_uses | creature_id | creatures | id | cascade |
| creature_uses | variant_id, creature_id | creature_variants | id, creature_id | cascade |
| creature_variants | creature_id | creatures | id | cascade |
| creature_variants | challenge_rating_override | challenge_rating_reference | challenge_rating | no action |
| creature_vessel_profile | item_id | items | id | cascade |
| creatures | challenge_rating | challenge_rating_reference | challenge_rating | no action |
| creatures | canon_marked_by_user_id | user | id | restrict |
| creatures | created_by_user_id | user | id | set null |
| creatures | archived_by_user_id | user | id | set null |
| creatures | parent_creature_id | creatures | id | restrict |
| defense_skill_path_mapping | endpoint_skill_id | skill | id | restrict |
| defense_skill_path_mapping | updated_by_user_id | user | id | restrict |
| derived_ability | canon_marked_by_user_id | user | id | restrict |
| derived_ability | created_by_user_id | user | id | set null |
| derived_ability | archived_by_user_id | user | id | set null |
| derived_ability_cost | derived_ability_id | derived_ability | id | cascade |
| derived_ability_effect | derived_ability_id | derived_ability | id | cascade |
| derived_ability_requirement | derived_ability_id | derived_ability | id | cascade |
| derived_ability_requirement | skill_id | skill | id | restrict |
| derived_ability_requirement | required_derived_ability_id | derived_ability | id | restrict |
| derived_ability_trigger | derived_ability_id | derived_ability | id | cascade |
| derived_ability_use_condition | derived_ability_id | derived_ability | id | cascade |
| derived_ability_use_limit | derived_ability_id | derived_ability | id | cascade |
| firearm_magazine_attachment | weapon_instance_id, campaign_id, character_id, weapon_item_id, weapon_profile_id | campaign_character_firearm_state | item_instance_id, campaign_id, character_id, item_id, weapon_profile_id | restrict |
| firearm_magazine_attachment | magazine_instance_id, character_id, magazine_item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| firearm_magazine_attachment | weapon_profile_id, magazine_item_id | weapon_magazines | weapon_profile_id, magazine_item_id | restrict |
| form_transition_event | request_id | form_transition_request | id | restrict |
| form_transition_event | character_id | campaign_character | id | restrict |
| form_transition_event | campaign_id | campaign | id | restrict |
| form_transition_event | entered_event_id | form_transition_event | id | no action |
| form_transition_event | source_race_id | races | id | restrict |
| form_transition_event | source_creature_id | creatures | id | restrict |
| form_transition_request | character_id | campaign_character | id | restrict |
| form_transition_request | campaign_id | campaign | id | restrict |
| form_transition_request | actor_user_id | user | id | restrict |
| form_transition_request | encounter_id | campaign_session_encounter | id | restrict |
| form_transition_request | pending_action_id | campaign_session_encounter_pending_action | id | restrict |
| form_use_reset_event | character_id | campaign_character | id | restrict |
| form_use_reset_event | campaign_id | campaign | id | restrict |
| form_use_reset_event | actor_user_id | user | id | restrict |
| form_use_reset_event | after_entry_event_id | form_transition_event | id | restrict |
| inventory_container_access | item_id | container_profiles | item_id | restrict |
| inventory_container_access | instance_id, character_id, item_id | campaign_character_item_instance | id, character_id, item_id | cascade |
| inventory_container_substance | item_id | container_profiles | item_id | restrict |
| inventory_container_substance | instance_id, character_id, item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| inventory_custody_event | character_id | campaign_character | id | cascade |
| inventory_custody_event | session_id | campaign_session | id | set null |
| inventory_custody_event | scene_id | campaign_session_scene | id | set null |
| inventory_instance_custody | session_id | campaign_session | id | set null |
| inventory_instance_custody | scene_id | campaign_session_scene | id | set null |
| inventory_instance_custody | instance_id, character_id, item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| inventory_instance_location | container_item_id | container_profiles | item_id | restrict |
| inventory_instance_location | instance_id, character_id, item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| inventory_instance_location | container_instance_id, character_id, container_item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| inventory_stack_custody | session_id | campaign_session | id | set null |
| inventory_stack_custody | scene_id | campaign_session_scene | id | set null |
| inventory_stack_custody | character_id, item_id | campaign_character_item | character_id, item_id | restrict |
| inventory_stack_location | container_item_id | container_profiles | item_id | restrict |
| inventory_stack_location | character_id, item_id | campaign_character_item | character_id, item_id | restrict |
| inventory_stack_location | container_instance_id, character_id, container_item_id | campaign_character_item_instance | id, character_id, item_id | restrict |
| item_armor_damage_modifiers | item_id | items | id | cascade |
| item_creature_grant | item_id | items | id | cascade |
| item_creature_grant | creature_id | creatures | id | restrict |
| item_effects | item_id | items | id | cascade |
| item_passive_effects | item_id | items | id | cascade |
| item_power_constructions | item_power_id | item_powers | id | cascade |
| item_power_effects | item_power_id | item_powers | id | cascade |
| item_power_resources | item_id | items | id | cascade |
| item_power_sources | item_power_id | item_powers | id | cascade |
| item_power_sources | source_skill_id | skill | id | restrict |
| item_powers | item_id | items | id | cascade |
| item_properties | item_id | items | id | cascade |
| item_properties | related_item_id | items | id | restrict |
| item_properties | related_creature_canonical_id | creatures | canonical_id | restrict |
| item_runtime_profiles | item_id | items | id | cascade |
| item_tag_links | item_id | items | id | cascade |
| item_tag_links | tag_id | item_tags_catalog | id | restrict |
| items | parent_item_id | items | id | restrict |
| items | canon_marked_by_user_id | user | id | restrict |
| items | created_by_user_id | user | id | set null |
| items | archived_by_user_id | user | id | set null |
| lifecycle_audit_event | actor_user_id | user | id | restrict |
| magazine_ammunition | magazine_item_id | magazine_profiles | item_id | cascade |
| magazine_ammunition | ammunition_item_id | items | id | restrict |
| magazine_inventory_operation | character_id | campaign_character | id | cascade |
| magazine_inventory_operation | actor_user_id | user | id | set null |
| magazine_profiles | item_id | items | id | cascade |
| owned_creature_disposition | character_id | campaign_creature_npc_profile | character_id | restrict |
| owned_creature_disposition | campaign_id | campaign | id | restrict |
| owned_creature_disposition | vessel_item_id | creature_vessel_profile | item_id | restrict |
| owned_creature_disposition | updated_by_user_id | user | id | restrict |
| owned_creature_disposition | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| owned_creature_disposition | vessel_instance_id, vessel_item_id | campaign_character_item_instance | id, item_id | restrict |
| race_attribute_caps | race_id | races | id | cascade |
| race_evolution_events | campaign_id | campaign | id | restrict |
| race_evolution_events | character_id | campaign_character | id | restrict |
| race_evolution_events | executed_by_user_id | user | id | restrict |
| race_evolution_events | reverses_event_id | race_evolution_events | id | no action |
| race_evolution_events | path_id | race_evolution_paths | id | restrict |
| race_evolution_events | source_race_id | races | id | restrict |
| race_evolution_events | destination_race_id | races | id | restrict |
| race_evolution_paths | source_race_id | races | id | cascade |
| race_evolution_paths | destination_race_id | races | id | restrict |
| race_evolution_requirements | path_id | race_evolution_paths | id | cascade |
| race_evolution_requirements | skill_id | skill | id | restrict |
| race_evolution_requirements | item_id | items | id | restrict |
| race_evolution_requirements | derived_ability_id | derived_ability | id | restrict |
| race_form_access_requirements | form_id | race_forms | id | cascade |
| race_form_access_requirements | skill_id | skill | id | restrict |
| race_form_access_requirements | required_derived_ability_id | derived_ability | id | restrict |
| race_form_movement_modes | form_id | race_forms | id | cascade |
| race_form_natural_attacks | form_id | race_forms | id | cascade |
| race_form_natural_attacks | skill_id | skill | id | restrict |
| race_form_natural_protection_locations | protection_id | race_form_natural_protections | id | cascade |
| race_form_natural_protections | form_id | race_forms | id | cascade |
| race_form_skill_links | form_id | race_forms | id | cascade |
| race_form_skill_links | skill_id | skill | id | restrict |
| race_forms | race_id | races | id | cascade |
| race_movement_modes | race_id | races | id | cascade |
| race_natural_attacks | race_id | races | id | cascade |
| race_natural_attacks | skill_id | skill | id | restrict |
| race_natural_protection_locations | protection_id | race_natural_protections | id | cascade |
| race_natural_protections | race_id | races | id | cascade |
| race_skill_links | race_id | races | id | cascade |
| race_skill_links | skill_id | skill | id | restrict |
| races | parent_race_id | races | id | restrict |
| races | canon_marked_by_user_id | user | id | restrict |
| races | created_by_user_id | user | id | set null |
| races | archived_by_user_id | user | id | set null |
| session | user_id | user | id | cascade |
| session_chat_message | campaign_id | campaign | id | cascade |
| session_chat_message | actor | user | id | restrict |
| session_chat_message | character_id | campaign_character | id | no action |
| session_chat_message | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| shop | campaign_id | campaign | id | cascade |
| shop | archived_by_user_id | user | id | set null |
| shop_commerce_operation | campaign_id | campaign | id | cascade |
| shop_commerce_operation | actor_user_id | user | id | restrict |
| shop_money_event | operation_id | shop_commerce_operation | id | restrict |
| shop_money_event | transaction_id | shop_transaction | id | restrict |
| shop_money_event | campaign_id | campaign | id | cascade |
| shop_money_event | character_id | campaign_character | id | restrict |
| shop_money_event | shop_id | shop | id | restrict |
| shop_money_event | actor_user_id | user | id | restrict |
| shop_offering | item_id | items | id | restrict |
| shop_offering | shop_id, campaign_id | shop | id, campaign_id | cascade |
| shop_resale_creature | item_id | items | id | restrict |
| shop_resale_creature | acquired_transaction_id | shop_transaction | id | restrict |
| shop_resale_creature | sold_transaction_id | shop_transaction | id | restrict |
| shop_resale_creature | shop_id, campaign_id | shop | id, campaign_id | restrict |
| shop_resale_creature | creature_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| shop_resale_creature | source_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| shop_resale_item_instance | item_id | items | id | restrict |
| shop_resale_item_instance | source_item_instance_id | campaign_character_item_instance | id | restrict |
| shop_resale_item_instance | acquired_transaction_id | shop_transaction | id | restrict |
| shop_resale_item_instance | sold_transaction_id | shop_transaction | id | restrict |
| shop_resale_item_instance | shop_id, campaign_id | shop | id, campaign_id | restrict |
| shop_resale_item_instance | source_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| shop_staff_assignment | shop_id, campaign_id | shop | id, campaign_id | cascade |
| shop_staff_assignment | npc_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| shop_transaction | request_id | shop_transaction_request | id | restrict |
| shop_transaction | execution_operation_id | shop_commerce_operation | id | restrict |
| shop_transaction | completed_by_user_id | user | id | restrict |
| shop_transaction | request_id, campaign_id, shop_id, character_id | shop_transaction_request | id, campaign_id, shop_id, character_id | restrict |
| shop_transaction_creature | campaign_id | campaign | id | cascade |
| shop_transaction_creature | transaction_line_id | shop_transaction_line | id | cascade |
| shop_transaction_creature | creature_id | creatures | id | restrict |
| shop_transaction_creature | creature_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| shop_transaction_line | transaction_id | shop_transaction | id | cascade |
| shop_transaction_line | request_line_id | shop_transaction_request_line | id | restrict |
| shop_transaction_line | offering_id | shop_offering | id | set null |
| shop_transaction_line | item_id | items | id | restrict |
| shop_transaction_line | source_item_instance_id | campaign_character_item_instance | id | restrict |
| shop_transaction_line | acquired_item_instance_id | campaign_character_item_instance | id | restrict |
| shop_transaction_request | visit_id | campaign_session_scene_shop_visit | id | restrict |
| shop_transaction_request | visit_member_id | campaign_session_scene_shop_visit_member | id | restrict |
| shop_transaction_request | origin_operation_id | shop_commerce_operation | id | restrict |
| shop_transaction_request | requested_by_user_id | user | id | restrict |
| shop_transaction_request | resolved_by_user_id | user | id | restrict |
| shop_transaction_request | shop_id, campaign_id | shop | id, campaign_id | restrict |
| shop_transaction_request | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| shop_transaction_request_line | request_id | shop_transaction_request | id | cascade |
| shop_transaction_request_line | offering_id | shop_offering | id | set null |
| shop_transaction_request_line | item_id | items | id | restrict |
| shop_transaction_request_line | item_instance_id | campaign_character_item_instance | id | restrict |
| shop_transaction_request_line | granted_creature_id | creatures | id | restrict |
| shop_transaction_request_line | creature_character_id | campaign_character | id | restrict |
| shop_transaction_request_line | resale_creature_id | shop_resale_creature | id | restrict |
| site_appearance_setting | updated_by_user_id | user | id | set null |
| skill | canon_marked_by_user_id | user | id | restrict |
| skill | created_by_user_id | user | id | set null |
| skill | archived_by_user_id | user | id | set null |
| skill_extension | skill_id | skill | id | cascade |
| skill_relationship | skill_id | skill | id | restrict |
| skill_relationship | related_skill_id | skill | id | restrict |
| sprite_appearance_pin | target_id, revision | sprite_appearance_version | target_id, revision | cascade |
| sprite_appearance_pin | collection_id, collection_version, library_asset_id | artwork_collection_asset | collection_id, collection_version, asset_id | restrict |
| sprite_appearance_pin | library_asset_id, asset_version | atlas_asset_version | asset_id, version | restrict |
| sprite_appearance_pin | bundled_asset_id, asset_version | sprite_bundled_asset | asset_id, version | restrict |
| sprite_appearance_target | race_id | races | id | cascade |
| sprite_appearance_target | character_id | campaign_character | id | cascade |
| sprite_appearance_target | creature_id | creatures | id | cascade |
| sprite_appearance_target | item_id | items | id | cascade |
| sprite_appearance_version | target_id | sprite_appearance_target | id | cascade |
| sprite_appearance_version | author_id | user | id | set null |
| tabletop_award_supplement | campaign_id | campaign | id | cascade |
| tabletop_award_supplement | actor | user | id | restrict |
| tabletop_award_supplement | character_id | campaign_character | id | no action |
| tabletop_award_supplement | session_id, campaign_id | campaign_session | id, campaign_id | restrict |
| tabletop_closeout_award | decision_id, campaign_id | tabletop_closeout_award_decision | id, campaign_id | restrict |
| tabletop_closeout_award | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| tabletop_closeout_award_decision | awarded_by_user_id | user | id | restrict |
| tabletop_closeout_award_decision | session_id, campaign_id | campaign_session | id, campaign_id | restrict |
| tabletop_closeout_award_decision | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| tabletop_live_decision | campaign_id | campaign | id | cascade |
| tabletop_live_decision | actor | user | id | restrict |
| tabletop_live_decision | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| tabletop_map_state | campaign_id | campaign | id | cascade |
| tabletop_map_state | actor | user | id | restrict |
| tabletop_map_state | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| tabletop_moment | campaign_id | campaign | id | cascade |
| tabletop_moment | actor | user | id | restrict |
| tabletop_moment | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| tabletop_preparation | campaign_id | campaign | id | cascade |
| tabletop_preparation | actor | user | id | restrict |
| tabletop_preparation | session_id, campaign_id | campaign_session | id, campaign_id | cascade |
| tabletop_preparation | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| tabletop_receipt | campaign_id | campaign | id | cascade |
| tabletop_receipt | actor | user | id | restrict |
| tabletop_source_use_event | request_id | tabletop_source_use_request | id | restrict |
| tabletop_source_use_event | actor_user_id | user | id | restrict |
| tabletop_source_use_request | requested_by_user_id | user | id | restrict |
| tabletop_source_use_request | ruled_by_user_id | user | id | restrict |
| tabletop_source_use_request | session_id, campaign_id | campaign_session | id, campaign_id | restrict |
| tabletop_source_use_request | scene_id, session_id, campaign_id | campaign_session_scene | id, session_id, campaign_id | restrict |
| tabletop_source_use_request | character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| tabletop_source_use_request | session_id, character_id | campaign_session_roster | session_id, character_id | restrict |
| town | campaign_id | campaign | id | cascade |
| town | archived_by_user_id | user | id | set null |
| town_npc_association | town_id, campaign_id | town | id, campaign_id | cascade |
| town_npc_association | npc_character_id, campaign_id | campaign_character | id, campaign_id | restrict |
| town_place | archived_by_user_id | user | id | set null |
| town_place | town_id, campaign_id | town | id, campaign_id | cascade |
| town_shop_membership | town_id, campaign_id | town | id, campaign_id | cascade |
| town_shop_membership | shop_id, campaign_id | shop | id, campaign_id | restrict |
| town_shop_membership | place_id, town_id, campaign_id | town_place | id, town_id, campaign_id | restrict |
| user_catalog_preferences | user_id | user | id | cascade |
| user_password_recovery_code | user_id | user | id | cascade |
| user_role | user_id | user | id | cascade |
| weapon_firing_modes | weapon_profile_id | weapon_profiles | id | cascade |
| weapon_magazines | weapon_profile_id | weapon_profiles | id | cascade |
| weapon_magazines | magazine_item_id | magazine_profiles | item_id | restrict |
| weapon_profiles | item_id | items | id | cascade |
| weapon_profiles | ammunition_item_id | items | id | restrict |
| weapon_skill_path_mappings | endpoint_skill_id | skill | id | restrict |
| weapon_skill_path_mappings | updated_by_user_id | user | id | restrict |
| weapon_skill_path_mappings | weapon_profile_id | weapon_profiles | id | restrict |
| weapon_skill_path_mappings | firing_mode_id, weapon_profile_id | weapon_firing_modes | id, weapon_profile_id | restrict |
| world | owner_id | user | id | restrict |
| world_access_audit | world_id | world | id | restrict |
| world_access_audit | actor_id | user | id | restrict |
| world_access_audit | target_id | user | id | restrict |
| world_access_invitation | world_id | world | id | restrict |
| world_access_invitation | inviter_id | user | id | restrict |
| world_access_invitation | invitee_id | user | id | restrict |
| world_access_invitation | world_id, inviter_id | world | id, owner_id | restrict |
| world_access_participant | world_id | world | id | restrict |
| world_access_participant | user_id | user | id | restrict |
| world_access_participant | granted_by | user | id | restrict |
| world_access_participant | world_id, invitation_id, user_id | world_access_invitation | world_id, id, invitee_id | restrict |
| world_access_participant | world_id, granted_by | world | id, owner_id | restrict |
| world_agreement_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_appointment_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_artwork | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_artwork | updated_by_user_id | user | id | restrict |
| world_artwork_version | map_id, world_id | world_artwork | map_id, world_id | restrict |
| world_artwork_version | created_by_user_id | user | id | restrict |
| world_artwork_version | map_id, previous_revision | world_artwork_version | map_id, revision | restrict |
| world_artwork_version | map_id, restored_from_revision | world_artwork_version | map_id, revision | restrict |
| world_assignment_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_atlas_connection | world_id | world | id | restrict |
| world_atlas_connection | destination_geography_id, world_id | world_geography | id, world_id | restrict |
| world_atlas_connection | source_map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_atlas_connection | destination_map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_atlas_connection | geography_id, world_id | world_geography | id, world_id | restrict |
| world_atlas_drawing | world_id | world | id | restrict |
| world_atlas_drawing | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_atlas_drawing | geography_id, world_id | world_geography | id, world_id | restrict |
| world_atlas_dungeon_shape | map_id, world_id, level_id | world_atlas_map | id, world_id, geography_id | restrict |
| world_atlas_dungeon_shape | entity_id, world_id, level_id | world_dungeon_entity | id, world_id, level_id | restrict |
| world_atlas_feature | world_id | world | id | restrict |
| world_atlas_feature | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_atlas_feature | geography_id, world_id | world_geography | id, world_id | restrict |
| world_atlas_interior_shape | map_id, world_id, floor_id | world_atlas_map | id, world_id, geography_id | restrict |
| world_atlas_interior_shape | entity_id, world_id, floor_id | world_interior_entity | id, world_id, floor_id | restrict |
| world_atlas_map | world_id | world | id | restrict |
| world_atlas_map | geography_id, world_id | world_geography | id, world_id | restrict |
| world_atlas_map | source_map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_atlas_milestone_receipt | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_atlas_milestone_receipt | geography_id, world_id | world_geography | id, world_id | restrict |
| world_atlas_milestone_receipt | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_atlas_settlement_shape | map_id, world_id, settlement_id | world_atlas_map | id, world_id, geography_id | restrict |
| world_atlas_settlement_shape | geography_id, world_id, settlement_id | world_settlement_entity | geography_id, world_id, settlement_id | restrict |
| world_authoring_selection | user_id | user | id | restrict |
| world_authoring_selection | context_id | world_campaign_context | id | restrict |
| world_belief_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_building_floor | native_origin_version_id | world_map_state_version | id | restrict |
| world_building_floor | building_id, world_id | world_building_interior | id, world_id | restrict |
| world_building_floor_operation | author_id | user | id | restrict |
| world_building_floor_operation | building_id, world_id | world_building_interior | id, world_id | restrict |
| world_building_floor_version | request_id | world_building_floor_operation | request_id | restrict |
| world_building_floor_version | floor_id, world_id | world_building_floor | id, world_id | restrict |
| world_building_interior | town_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_building_interior | place_id, world_id, town_id | world_town_place | geography_id, world_id, town_id | restrict |
| world_building_interior_source | building_id, world_id | world_building_interior | id, world_id | restrict |
| world_building_interior_source | town_map_id, world_id | world_town_map | id, world_id | restrict |
| world_calendar | world_id | world | id | restrict |
| world_calendar_adoption | version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_calendar_anchor | world_id | world_day_reference | world_id | restrict |
| world_calendar_anchor | version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_calendar_entry_date | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_calendar_entry_date | start_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_calendar_entry_date | end_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_calendar_history | version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_calendar_preference | world_id | world | id | restrict |
| world_calendar_preference | default_version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_calendar_reform | predecessor_id, world_id | world_calendar_version | id, world_id | restrict |
| world_calendar_reform | successor_id, world_id | world_calendar_version | id, world_id | restrict |
| world_calendar_reform | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_calendar_version | calendar_id, world_id | world_calendar | id, world_id | restrict |
| world_campaign_context | campaign_id | campaign | id | restrict |
| world_campaign_context | world_id | world | id | restrict |
| world_campaign_context | creator_id | user | id | restrict |
| world_campaign_context | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_campaign_context_change | context_id | world_campaign_context | id | restrict |
| world_campaign_context_change | actor_id | user | id | restrict |
| world_campaign_continuity | context_id | world_campaign_context | id | restrict |
| world_campaign_continuity | world_id | world | id | restrict |
| world_campaign_continuity | release_id | world_source_release | id | restrict |
| world_campaign_home | campaign_id | campaign | id | restrict |
| world_campaign_home | context_id, campaign_id | world_campaign_context | id, campaign_id | restrict |
| world_canon_copy | source_world_id | world | id | restrict |
| world_canon_copy | actor_id | user | id | restrict |
| world_canon_copy_identity | request_id | world_canon_copy | request_id | restrict |
| world_canon_copy_row | request_id | world_canon_copy | request_id | restrict |
| world_categorical_raster_view | map_id, world_id, surface_id | world_geo_view | map_id, world_id, surface_id | restrict |
| world_categorical_raster_view | source_id, world_id, surface_id | world_raster_source | id, world_id, surface_id | restrict |
| world_celestial_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_chronology_preference | world_id | world | id | restrict |
| world_chronology_preference | default_dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_civilization_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_claim_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_classification_tag | world_id | world | id | restrict |
| world_classification_tag | tag_id | item_tags_catalog | id | restrict |
| world_conflict_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_continuity_operation | actor_id | user | id | restrict |
| world_continuity_operation | campaign_id | campaign | id | restrict |
| world_continuity_operation | context_id | world_campaign_context | id | restrict |
| world_continuity_preview | actor_id | user | id | restrict |
| world_continuity_preview | campaign_id | campaign | id | restrict |
| world_continuity_preview | release_id | world_source_release | id | restrict |
| world_continuity_record | context_id | world_campaign_continuity | context_id | restrict |
| world_continuity_record | release_id | world_source_release | id | restrict |
| world_continuity_record | source_hash | world_source_blob | hash | restrict |
| world_continuity_record | local_hash | world_source_blob | hash | restrict |
| world_continuity_unit | context_id | world_campaign_continuity | context_id | restrict |
| world_continuity_unit | release_id | world_source_release | id | restrict |
| world_continuity_unit | local_hash | world_source_blob | hash | restrict |
| world_cosmic_connection_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_cosmic_framework_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_cosmic_principle_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_craft | world_id | world | id | restrict |
| world_craft | native_origin_version_id | world_map_state_version | id | restrict |
| world_craft_connection | request_id | world_craft_operation | request_id | restrict |
| world_craft_connection | craft_id, world_id | world_craft | id, world_id | restrict |
| world_craft_connection_version | connection_id | world_craft_connection | id | restrict |
| world_craft_connection_version | request_id | world_craft_operation | request_id | restrict |
| world_craft_deck | native_origin_version_id | world_map_state_version | id | restrict |
| world_craft_deck | craft_id, world_id | world_craft | id, world_id | restrict |
| world_craft_deck_version | request_id | world_craft_operation | request_id | restrict |
| world_craft_deck_version | deck_id, craft_id, world_id | world_craft_deck | id, craft_id, world_id | restrict |
| world_craft_operation | world_id | world | id | restrict |
| world_craft_operation | author_id | user | id | restrict |
| world_craft_placement | request_id | world_craft_operation | request_id | restrict |
| world_craft_placement | craft_id, world_id | world_craft | id, world_id | restrict |
| world_craft_placement | source_map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_craft_placement | terrain_id, world_id | world_terrain | id, world_id | restrict |
| world_craft_version | request_id | world_craft_operation | request_id | restrict |
| world_craft_version | craft_id, world_id | world_craft | id, world_id | restrict |
| world_creation_operation | world_id | world | id | restrict |
| world_creation_operation | author_id | user | id | restrict |
| world_culture_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_dating_system | world_id | world | id | restrict |
| world_day_reference | world_id | world | id | restrict |
| world_dungeon_entity | level_id, world_id | world_dungeon_level | geography_id, world_id | restrict |
| world_dungeon_entity | geography_id, world_id | world_geography | id, world_id | restrict |
| world_dungeon_level | geography_id, world_id | world_geography | id, world_id | restrict |
| world_dungeon_level | site_id, world_id | world_dungeon_site | geography_id, world_id | restrict |
| world_dungeon_site | geography_id, world_id | world_geography | id, world_id | restrict |
| world_editor_lease | world_id | world | id | restrict |
| world_editor_lease | holder_id | user | id | restrict |
| world_entry_era | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_entry_era | era_id, world_id | world_historical_era | id, world_id | restrict |
| world_environment | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_environment | updated_by_user_id | user | id | restrict |
| world_environment_version | map_id, world_id | world_environment | map_id, world_id | restrict |
| world_environment_version | created_by_user_id | user | id | restrict |
| world_environment_version | map_id, previous_revision | world_environment_version | map_id, revision | restrict |
| world_environment_version | map_id, restored_from_revision | world_environment_version | map_id, revision | restrict |
| world_gameplay_mapping | context_id | world_campaign_continuity | context_id | restrict |
| world_gameplay_mapping | world_id | world | id | restrict |
| world_gameplay_mapping | actor_id | user | id | restrict |
| world_gameplay_mapping | place_id | town_place | id | restrict |
| world_gameplay_mapping | offering_id | shop_offering | id | restrict |
| world_gameplay_mapping | context_id, campaign_id | world_campaign_context | id, campaign_id | restrict |
| world_gameplay_mapping | town_id, campaign_id | town | id, campaign_id | restrict |
| world_gameplay_mapping | shop_id, campaign_id | shop | id, campaign_id | restrict |
| world_gameplay_mapping | npc_id, campaign_id | campaign_character | id, campaign_id | restrict |
| world_geo_dataset | importer_id | user | id | restrict |
| world_geo_dataset | surface_id, world_id | world_geo_surface | id, world_id | restrict |
| world_geo_feature | surface_id, world_id | world_geo_surface | id, world_id | restrict |
| world_geo_feature | geography_id, world_id | world_geography | id, world_id | restrict |
| world_geo_head | version_id, world_id, feature_id, revision | world_geo_version | id, world_id, feature_id, revision | restrict |
| world_geo_part | version_id, world_id, feature_id | world_geo_version | id, world_id, feature_id | restrict |
| world_geo_surface | world_id | world | id | restrict |
| world_geo_surface | creator_id | user | id | restrict |
| world_geo_surface | realm_id, world_id | world_lore_identity | id, world_id | restrict |
| world_geo_version | author_id | user | id | restrict |
| world_geo_version | feature_id, world_id, surface_id | world_geo_feature | id, world_id, surface_id | restrict |
| world_geo_version | dataset_id, world_id, surface_id | world_geo_dataset | id, world_id, surface_id | restrict |
| world_geo_version | previous_id, world_id, feature_id | world_geo_version | id, world_id, feature_id | restrict |
| world_geo_view | surface_id, world_id | world_geo_surface | id, world_id | restrict |
| world_geo_view | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_geography | world_id | world | id | restrict |
| world_geography | parent_id, world_id | world_geography | id, world_id | restrict |
| world_government_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_historical_entry | timeline_id | world_timeline | id | restrict |
| world_historical_entry | world_id | world | id | restrict |
| world_historical_entry | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_historical_entry | dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_historical_era | timeline_id | world_timeline | id | restrict |
| world_historical_era | world_id | world | id | restrict |
| world_historical_era | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_historical_era | dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_history_head | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_history_head | version_id, world_id, entity_id | world_history_version | id, world_id, entity_id | restrict |
| world_history_head | source_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_history_head | source_version_id, world_id, entity_id | world_history_version | id, world_id, entity_id | restrict |
| world_history_version | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_history_version | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_history_version | era_id, world_id | world_historical_era | id, world_id | restrict |
| world_history_version | dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_history_version | start_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_history_version | end_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_history_version_entity | version_id, world_id, entry_id | world_history_version | id, world_id, entity_id | restrict |
| world_history_version_entity | lore_id, world_id | world_lore_identity | id, world_id | restrict |
| world_history_version_entity | geography_id, world_id | world_geography | id, world_id | restrict |
| world_history_version_era | version_id, world_id, entry_id | world_history_version | id, world_id, entity_id | restrict |
| world_history_version_era | era_id, world_id | world_historical_era | id, world_id | restrict |
| world_hydrology | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_hydrology | updated_by_user_id | user | id | restrict |
| world_hydrology_version | map_id, world_id | world_hydrology | map_id, world_id | restrict |
| world_hydrology_version | created_by_user_id | user | id | restrict |
| world_hydrology_version | map_id, previous_revision | world_hydrology_version | map_id, revision | restrict |
| world_hydrology_version | map_id, restored_from_revision | world_hydrology_version | map_id, revision | restrict |
| world_individual_name | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_individual_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_institution_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_interior_entity | floor_id, world_id | world_interior_floor | geography_id, world_id | restrict |
| world_interior_entity | geography_id, world_id | world_geography | id, world_id | restrict |
| world_interior_floor | geography_id, world_id | world_geography | id, world_id | restrict |
| world_interior_floor | building_id, world_id, settlement_id, building_kind | world_settlement_entity | geography_id, world_id, settlement_id, kind | restrict |
| world_labels | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_labels | updated_by_user_id | user | id | restrict |
| world_labels_version | map_id, world_id | world_labels | map_id, world_id | restrict |
| world_labels_version | created_by_user_id | user | id | restrict |
| world_labels_version | map_id, previous_revision | world_labels_version | map_id, revision | restrict |
| world_labels_version | map_id, restored_from_revision | world_labels_version | map_id, revision | restrict |
| world_language_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_link_head | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_link_head | version_id, world_id, link_id | world_link_version | id, world_id, link_id | restrict |
| world_link_identity | world_id | world | id | restrict |
| world_link_identity | creator_id | user | id | restrict |
| world_link_identity | origin_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_link_version | author_id | user | id | restrict |
| world_link_version | link_id, world_id | world_link_identity | id, world_id | restrict |
| world_link_version | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_link_version | lore_id, world_id | world_lore_identity | id, world_id | restrict |
| world_link_version | lore_version_id, world_id, lore_id | world_lore_version | id, world_id, entity_id | restrict |
| world_link_version | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_link_version | calendar_id, world_id | world_calendar | id, world_id | restrict |
| world_link_version | calendar_version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_link_version | dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_link_version | adoption_id, world_id | world_calendar_adoption | id, world_id | restrict |
| world_lore_change | actor_id | user | id | restrict |
| world_lore_change | timeline_id, entity_id | world_lore_head | timeline_id, entity_id | restrict |
| world_lore_change | version_id, world_id, entity_id | world_lore_version | id, world_id, entity_id | restrict |
| world_lore_geography | version_id, world_id | world_lore_version | id, world_id | restrict |
| world_lore_geography | geography_id, world_id | world_geography | id, world_id | restrict |
| world_lore_geography | destination_id, world_id | world_geography | id, world_id | restrict |
| world_lore_head | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_lore_head | version_id, world_id, entity_id | world_lore_version | id, world_id, entity_id | restrict |
| world_lore_head | source_version_id, world_id, entity_id | world_lore_version | id, world_id, entity_id | restrict |
| world_lore_head | source_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_lore_history | version_id, world_id | world_lore_version | id, world_id | restrict |
| world_lore_history | history_version_id, world_id, entity_id | world_history_version | id, world_id, entity_id | restrict |
| world_lore_identity | world_id | world | id | restrict |
| world_lore_identity | creator_id | user | id | restrict |
| world_lore_identity | origin_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_lore_participant | version_id, world_id | world_lore_version | id, world_id | restrict |
| world_lore_participant | target_id, world_id | world_lore_identity | id, world_id | restrict |
| world_lore_period | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_lore_section | version_id, world_id | world_lore_version | id, world_id | restrict |
| world_lore_version | author_id | user | id | restrict |
| world_lore_version | entity_id, world_id, family | world_lore_identity | id, world_id, family | restrict |
| world_lore_version | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_lore_version | dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_lore_version | start_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_lore_version | end_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_map_appearance | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_map_appearance | updated_by_user_id | user | id | restrict |
| world_map_canvas | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_canvas | terrain_id, world_id | world_terrain | id, world_id | restrict |
| world_map_connection_head | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_connection_head | version_id, world_id, map_id, geography_id, connection_id | world_map_connection_version | id, world_id, map_id, geography_id, connection_id | restrict |
| world_map_connection_history | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_connection_history | geography_id, world_id | world_geography | id, world_id | restrict |
| world_map_connection_history | origin_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_connection_version | connection_id, world_id, map_id, geography_id | world_map_connection_history | id, world_id, map_id, geography_id | restrict |
| world_map_connection_version | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_connection_version | source_version_id, world_id, map_id, geography_id | world_map_connection_version | id, world_id, map_id, geography_id | restrict |
| world_map_connection_version | previous_version_id, world_id, map_id, geography_id, connection_id | world_map_connection_version | id, world_id, map_id, geography_id, connection_id | restrict |
| world_map_connection_version | destination_map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_connection_version | destination_geography_id, world_id | world_geography | id, world_id | restrict |
| world_map_connection_version | baseline_destination_map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_connection_version | baseline_arrival_id, world_id | world_geography | id, world_id | restrict |
| world_map_place | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_map_place | geography_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_map_region | map_id, world_id, terrain_id, purpose | world_map_canvas | map_id, world_id, terrain_id, purpose | restrict |
| world_map_region | parent_map_id, world_id, terrain_id, parent_purpose | world_map_canvas | map_id, world_id, terrain_id, purpose | restrict |
| world_map_region | terrain_id, world_id, initial_source_revision | world_terrain_version | terrain_id, world_id, revision | restrict |
| world_map_region | created_by_user_id | user | id | restrict |
| world_map_region_footprint | map_id, world_id | world_map_region | map_id, world_id | restrict |
| world_map_region_footprint | created_by_user_id | user | id | restrict |
| world_map_state | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_state | origin_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_state_asset_pin | component_id, world_id | world_map_state_component | id, world_id | restrict |
| world_map_state_asset_pin | asset_id, asset_version | atlas_asset_version | asset_id, version | restrict |
| world_map_state_component | world_id | world | id | restrict |
| world_map_state_component | author_id | user | id | restrict |
| world_map_state_component_ref | version_id, world_id, map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_state_component_ref | component_id, world_id | world_map_state_component | id, world_id | restrict |
| world_map_state_geography | version_id, world_id, map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_state_geography | geography_id, world_id | world_geography | id, world_id | restrict |
| world_map_state_head | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_state_head | version_id, world_id, map_id, state_id | world_map_state_version | id, world_id, map_id, state_id | restrict |
| world_map_state_native_dependency | version_id, world_id, map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_state_native_dependency | source_version_id, world_id, source_map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_state_native_request | world_id | world | id | restrict |
| world_map_state_native_request | author_id | user | id | restrict |
| world_map_state_native_request | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_state_object | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_state_object | geography_id, world_id | world_geography | id, world_id | restrict |
| world_map_state_version | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_state_version | state_id, world_id, map_id | world_map_state | id, world_id, map_id | restrict |
| world_map_state_version | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_state_version | source_version_id, world_id, map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_state_version | previous_version_id, world_id, map_id, state_id | world_map_state_version | id, world_id, map_id, state_id | restrict |
| world_map_style | source_map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_map_style | created_by_user_id | user | id | restrict |
| world_map_territory | map_id, world_id | world_atlas_map | id, world_id | restrict |
| world_map_territory | origin_timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_map_territory_boundary | territory_id, world_id, map_id | world_map_territory | id, world_id, map_id | restrict |
| world_map_territory_history | version_id, world_id, map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_territory_history | territory_id, world_id, map_id | world_map_territory | id, world_id, map_id | restrict |
| world_map_territory_history | history_version_id, world_id, entity_id | world_history_version | id, world_id, entity_id | restrict |
| world_map_territory_lore | version_id, world_id, map_id | world_map_state_version | id, world_id, map_id | restrict |
| world_map_territory_lore | territory_id, world_id, map_id | world_map_territory | id, world_id, map_id | restrict |
| world_map_territory_lore | lore_version_id, world_id, entity_id | world_lore_version | id, world_id, entity_id | restrict |
| world_membership_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_network_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_office_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_organization_role_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_organization_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_origin_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_people_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_pixel_appearance | map_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_appearance | location_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_appearance | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_pixel_appearance | era_id, world_id | world_historical_era | id, world_id | restrict |
| world_pixel_appearance | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_pixel_appearance_choice | map_id, location_id, world_id, timeline_id | world_pixel_appearance | map_id, location_id, world_id, timeline_id | restrict |
| world_pixel_asset_use | map_id, revision | world_pixel_map_version | map_id, revision | restrict |
| world_pixel_asset_use | asset_id, asset_version | atlas_asset_version | asset_id, version | restrict |
| world_pixel_chunk_overview | hash | world_pixel_chunk | hash | restrict |
| world_pixel_construction_use | map_id, revision | world_pixel_map_version | map_id, revision | restrict |
| world_pixel_construction_use | collection_id, collection_version | artwork_collection_version | collection_id, version | restrict |
| world_pixel_map | world_id | world | id | restrict |
| world_pixel_map | creator_id | user | id | restrict |
| world_pixel_map | author_id | user | id | restrict |
| world_pixel_map | geography_id, world_id | world_geography | id, world_id | restrict |
| world_pixel_map_checkpoint | creator_id | user | id | restrict |
| world_pixel_map_checkpoint | map_id, revision | world_pixel_map_version | map_id, revision | restrict |
| world_pixel_map_version | map_id | world_pixel_map | id | restrict |
| world_pixel_map_version | author_id | user | id | restrict |
| world_pixel_parent_use | map_id, revision | world_pixel_map_version | map_id, revision | restrict |
| world_pixel_parent_use | map_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_parent_use | parent_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_structure_use | map_id, revision | world_pixel_map_version | map_id, revision | restrict |
| world_pixel_structure_use | map_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_structure_use | town_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_pixel_structure_use | place_id, world_id | world_town_place | geography_id, world_id | restrict |
| world_pixel_structure_use | shop_id, world_id | world_shop | geography_id, world_id | restrict |
| world_pixel_structure_use | shop_id, town_id | world_shop_location | shop_id, town_id | restrict |
| world_pixel_structure_use | geography_id, world_id | world_geography | id, world_id | restrict |
| world_pixel_transition | world_id | world | id | restrict |
| world_pixel_transition | creator_id | user | id | restrict |
| world_pixel_transition | author_id | user | id | restrict |
| world_pixel_transition | source_map_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_transition | target_map_id, world_id | world_pixel_map | id, world_id | restrict |
| world_pixel_transition_version | transition_id | world_pixel_transition | id | restrict |
| world_place_operation | author_id | user | id | restrict |
| world_place_operation | geography_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_place_operation | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_place_person | individual_id, world_id, individual_family | world_lore_identity | id, world_id, family | restrict |
| world_place_person | geography_id, world_id | world_geography | id, world_id | restrict |
| world_place_person | resident_id, world_id | world_town_resident | id, world_id | restrict |
| world_polity_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_population_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_raster_asset | version_id, world_id, source_id | world_raster_version | id, world_id, source_id | restrict |
| world_raster_head | version_id, world_id, source_id, revision | world_raster_version | id, world_id, source_id, revision | restrict |
| world_raster_source | surface_id, world_id | world_geo_surface | id, world_id | restrict |
| world_raster_version | author_id | user | id | restrict |
| world_raster_version | source_id, world_id, surface_id | world_raster_source | id, world_id, surface_id | restrict |
| world_raster_version | previous_id, world_id, source_id | world_raster_version | id, world_id, source_id | restrict |
| world_raster_view | map_id, world_id, surface_id | world_geo_view | map_id, world_id, surface_id | restrict |
| world_raster_view | source_id, world_id, surface_id | world_raster_source | id, world_id, surface_id | restrict |
| world_realm_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_region_hierarchy | map_id, world_id | world_map_region | map_id, world_id | restrict |
| world_region_hierarchy | organizing_parent_id, world_id | world_map_region | map_id, world_id | restrict |
| world_region_hierarchy | source_world_map_id, world_id, terrain_id, source_purpose | world_map_canvas | map_id, world_id, terrain_id, purpose | restrict |
| world_region_hierarchy | updated_by_user_id | user | id | restrict |
| world_region_hierarchy_change | map_id, world_id | world_map_region | map_id, world_id | restrict |
| world_region_hierarchy_change | organizing_parent_id, world_id | world_map_region | map_id, world_id | restrict |
| world_region_hierarchy_change | previous_parent_id, world_id | world_map_region | map_id, world_id | restrict |
| world_region_hierarchy_change | created_by_user_id | user | id | restrict |
| world_regional_edit | map_id, world_id | world_map_region | map_id, world_id | restrict |
| world_regional_edit | created_by_user_id | user | id | restrict |
| world_relationship_period | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_relationship_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_settlement_entity | geography_id, world_id | world_geography | id, world_id | restrict |
| world_settlement_entity | settlement_id, world_id | world_geography | id, world_id | restrict |
| world_settlement_history | geography_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_settlement_history | entry_id, world_id | world_historical_entry | id, world_id | restrict |
| world_settlement_membership | geography_id, world_id, settlement_id | world_settlement_entity | geography_id, world_id, settlement_id | restrict |
| world_settlement_membership | district_id, world_id, settlement_id, district_kind | world_settlement_entity | geography_id, world_id, settlement_id, kind | restrict |
| world_settlement_profile | geography_id, world_id | world_geography | id, world_id | restrict |
| world_settlement_profile | culture_id, world_id, culture_family | world_lore_identity | id, world_id, family | restrict |
| world_settlement_profile | government_id, world_id, government_family | world_lore_identity | id, world_id, family | restrict |
| world_shop | geography_id, world_id | world_geography | id, world_id | restrict |
| world_shop_location | shop_id, world_id | world_shop | geography_id, world_id | restrict |
| world_shop_location | town_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_shop_location | place_id, world_id, town_id | world_town_place | geography_id, world_id, town_id | restrict |
| world_shop_offering | item_id | items | id | restrict |
| world_shop_offering | shop_id, world_id | world_shop | geography_id, world_id | restrict |
| world_sky_calendar_binding | version_id, world_id | world_lore_version | id, world_id | restrict |
| world_sky_calendar_binding | calendar_version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_sky_calendar_link_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_sky_cycle_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_sky_observation_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_sky_phase | version_id | world_sky_rule | version_id | restrict |
| world_sky_phase | version_id, world_id | world_lore_version | id, world_id | restrict |
| world_sky_rule | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_sky_rule | anchor_version_id, world_id | world_calendar_anchor | version_id, world_id | restrict |
| world_sky_rule | day_reference_world_id | world_day_reference | world_id | restrict |
| world_source_record | release_id | world_source_release | id | restrict |
| world_source_record | hash | world_source_blob | hash | restrict |
| world_source_release | world_id | world | id | restrict |
| world_source_release | owner_id | user | id | restrict |
| world_source_release | actor_id | user | id | restrict |
| world_source_release | timeline_id, world_id | world_timeline | id, world_id | restrict |
| world_species_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_story_context | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_story_context | dating_system_id, world_id | world_dating_system | id, world_id | restrict |
| world_story_context | start_version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_story_context | end_version_id, world_id | world_calendar_version | id, world_id | restrict |
| world_story_source | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_story_source | source_version_id, world_id, entity_id | world_lore_version | id, world_id, entity_id | restrict |
| world_story_source | source_version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_story_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_terrain | world_id | world | id | restrict |
| world_terrain_material | map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_terrain_material | updated_by_user_id | user | id | restrict |
| world_terrain_material_version | map_id | world_terrain_material | map_id | restrict |
| world_terrain_material_version | created_by_user_id | user | id | restrict |
| world_terrain_refinement | terrain_id, world_id | world_terrain | id, world_id | restrict |
| world_terrain_refinement | parent_id, terrain_id, world_id | world_terrain_refinement | id, terrain_id, world_id | restrict |
| world_terrain_refinement_geometry | refinement_id, from_revision, terrain_id, world_id | world_terrain_refinement_version | refinement_id, revision, terrain_id, world_id | restrict |
| world_terrain_refinement_tile | refinement_id, terrain_id, world_id, revision | world_terrain_refinement_version | refinement_id, terrain_id, world_id, revision | restrict |
| world_terrain_refinement_version | author_id | user | id | restrict |
| world_terrain_refinement_version | terrain_id, world_id, root_revision | world_terrain_version | terrain_id, world_id, revision | restrict |
| world_terrain_refinement_version | refinement_id, terrain_id, world_id | world_terrain_refinement | id, terrain_id, world_id | restrict |
| world_terrain_refinement_version | refinement_id, previous_revision | world_terrain_refinement_version | refinement_id, revision | restrict |
| world_terrain_refinement_version | refinement_id, restored_from_revision | world_terrain_refinement_version | refinement_id, revision | restrict |
| world_terrain_relief_group | author_id | user | id | restrict |
| world_terrain_relief_group | terrain_id, world_id | world_terrain | id, world_id | restrict |
| world_terrain_relief_group | map_id, world_id, terrain_id, map_purpose | world_map_canvas | map_id, world_id, terrain_id, purpose | restrict |
| world_terrain_relief_group | target_id, terrain_id, world_id | world_terrain_relief_group | id, terrain_id, world_id | restrict |
| world_terrain_tile | terrain_id, world_id, revision | world_terrain_version | terrain_id, world_id, revision | restrict |
| world_terrain_transfer | world_id | world | id | restrict |
| world_terrain_transfer | actor_id | user | id | restrict |
| world_terrain_transfer_tile | request_id | world_terrain_transfer | request_id | restrict |
| world_terrain_version | author_id | user | id | restrict |
| world_terrain_version | terrain_id, world_id | world_terrain | id, world_id | restrict |
| world_terrain_version | terrain_id, world_id, previous_revision | world_terrain_version | terrain_id, world_id, revision | restrict |
| world_timeline | world_id | world | id | restrict |
| world_timeline | parent_id | world_timeline | id | restrict |
| world_timeline | parent_id, world_id | world_timeline | id, world_id | restrict |
| world_town_map | native_origin_version_id | world_map_state_version | id | restrict |
| world_town_map | town_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_town_map | source_map_id, world_id, terrain_id, source_purpose | world_map_canvas | map_id, world_id, terrain_id, purpose | restrict |
| world_town_map | context_map_id, world_id | world_map_canvas | map_id, world_id | restrict |
| world_town_map | placement_id | world_map_place | id | restrict |
| world_town_map_version | author_id | user | id | restrict |
| world_town_map_version | map_id, world_id | world_town_map | id, world_id | restrict |
| world_town_place | geography_id, world_id | world_geography | id, world_id | restrict |
| world_town_place | town_id, world_id | world_settlement_profile | geography_id, world_id | restrict |
| world_town_resident | world_id | world | id | restrict |
| world_town_resident | lore_id, world_id, lore_family | world_lore_identity | id, world_id, family | restrict |
| world_tradition_version | version_id, world_id, family | world_lore_version | id, world_id, family | restrict |
| world_underground_connection | world_id | world | id | restrict |
| world_underground_level | native_origin_version_id | world_map_state_version | id | restrict |
| world_underground_level | site_id, world_id | world_underground_site | id, world_id | restrict |
| world_underground_operation | world_id | world | id | restrict |
| world_underground_operation | author_id | user | id | restrict |
| world_underground_site | world_id | world | id | restrict |
| world_underground_site | place_id, world_id | world_geography | id, world_id | restrict |
| world_underground_version | world_id | world | id | restrict |
| world_underground_version | request_id | world_underground_operation | request_id | restrict |
| world_usage_change | world_id | world | id | restrict |
| world_usage_change | actor_id | user | id | restrict |
| world_usage_change | world_id, grant_id | world_usage_grant | world_id, id | restrict |
| world_usage_grant | world_id | world | id | restrict |
| world_usage_grant | recipient_id | user | id | restrict |
| world_usage_grant | issuer_id | user | id | restrict |
| world_usage_grant | world_id, issuer_id | world | id, owner_id | restrict |
