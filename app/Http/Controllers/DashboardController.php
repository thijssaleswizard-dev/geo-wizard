<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Services\AiEngineService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $projects = Project::with('autoSyncEnabledByUser:id,name,email,role')
            ->withCount(['prompts', 'keywords'])
            ->orderBy('id', 'desc')
            ->get()
            ->map(function ($proj) use ($user) {
                $arr = $proj->toArray();
                unset($arr['auto_sync_enabled_by_user']);
                $arr['subscription'] = Project::normalizeSubscription($proj->subscription);
                $arr['promptsCount'] = $proj->prompts_count ?? $proj->promptsCount ?? 0;
                $arr['keywordsCount'] = $proj->keywords_count ?? $proj->keywordsCount ?? 0;
                return array_merge($arr, $proj->getAutoSyncMeta($user));
            });

        return Inertia::render('Dashboard', [
            'auth' => [
                'user' => $user,
            ],
            'projects' => $projects,
            'enabledEngines' => AiEngineService::getEnabledEngines(),
        ]);
    }
}
