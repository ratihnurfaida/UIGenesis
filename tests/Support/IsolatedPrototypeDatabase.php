<?php

namespace Tests\Support;

final class IsolatedPrototypeDatabase
{
    public static function boot(): void
    {
        if (getenv('UIG_PROTOTYPE_PLAN_TEST') === '1') {
            require_once __DIR__.'/IsolatedPlanDatabase.php';
            IsolatedPlanDatabase::boot();
            return;
        }
        require_once __DIR__.'/IsolatedDraftDatabase.php';
        IsolatedDraftDatabase::boot();
    }
}
