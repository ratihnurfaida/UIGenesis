<?php
// Mengatur batas kuota dan anggaran AI.

return [
    // Set only after the owner approves a USD ceiling. Null disables paid calls.
    'request_cost_usd' => [
        'mockup' => env('AI_APPROVED_MOCKUP_COST_USD'),
        'page_regenerate' => env('AI_APPROVED_REGENERATE_COST_USD'),
        'element_edit' => env('AI_APPROVED_ELEMENT_COST_USD'),
        'section_edit' => env('AI_APPROVED_SECTION_COST_USD'),
        'palette' => env('AI_APPROVED_PALETTE_COST_USD'),
    ],
    // A planning allowance, not a provider-enforced image price ceiling.
    'image_call_allowance_usd' => env('AI_APPROVED_IMAGE_ALLOWANCE_USD'),
    'image_allowance_provider' => env('AI_APPROVED_IMAGE_PROVIDER'),
    'image_allowance_model' => env('AI_APPROVED_IMAGE_MODEL'),
    // One cumulative budget per scope, shared across users and providers.
    // Changing the scope starts a separate budget. No automatic reset.
    'application_budget_usd' => env('AI_APPLICATION_BUDGET_USD'),
    'budget_scope' => env('AI_BUDGET_SCOPE', 'development'),
];
