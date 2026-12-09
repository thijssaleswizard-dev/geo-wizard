<?php

namespace App\Http\Controllers;

use App\Models\Project;
use App\Models\SourceCategoryOverride;
use App\Models\User;
use App\Services\AiEngineService;
use App\Services\SourceTrackerService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;

class SourceTrackerController extends Controller
{
    public function __construct(protected SourceTrackerService $tracker)
    {
    }

    /**
     * Resolve the requested project while enforcing strict tenant isolation for clients.
     *
     * @return array{0: ?Project, 1: string, 2: ?User}
     */
    protected function resolveContext(Request $request): array
    {
        $authUser = $request->user();
        $userId = $authUser?->id ?? $request->input('userId');
        $dbUser = $authUser ?: ($userId ? User::find((int) $userId) : null);
        $role = strtolower(trim((string) ($dbUser?->role ?? $request->input('role') ?? '')));

        $project = null;
        $projectId = $request->input('project_id');
        $company = $request->input('company');

        if ($projectId) {
            $project = Project::find((int) $projectId);
        } elseif ($company) {
            $decoded = trim(urldecode((string) $company));
            $companyKey = AiEngineService::cleanBrandKey($decoded);
            $project = Project::whereRaw('LOWER(company) = ?', [strtolower($decoded)])
                ->orWhereRaw('LOWER(company) = ?', [strtolower("{$companyKey}.nl")])
                ->orWhereRaw('LOWER(company) = ?', [strtolower("{$companyKey}.com")])
                ->orWhereRaw('LOWER(company) = ?', [strtolower("{$companyKey}.eu")])
                ->orWhereRaw('LOWER(company) = ?', [strtolower($companyKey)])
                ->first();
        }

        if ($role === 'klant' || ($dbUser && !in_array(strtolower((string) $dbUser->role), ['admin', 'medewerker'], true))) {
            $allowed = $dbUser ? ($dbUser->getAllowedProjectIds() ?? []) : [];
            if (empty($allowed)) {
                return [null, 'klant', $dbUser];
            }
            if (!$project || !in_array((int) $project->id, $allowed, true)) {
                $project = Project::find($allowed[0]);
            }
            $role = 'klant';
        }

        return [$project, $role, $dbUser];
    }

    public function index(Request $request): JsonResponse
    {
        [$project, $role] = $this->resolveContext($request);

        if (!$project) {
            return response()->json([
                'success' => false,
                'error' => 'Geen project gevonden voor de source tracker.',
            ], 404);
        }

        $engines = $request->input('engines');
        if (is_string($engines)) {
            $engines = array_filter(array_map('trim', explode(',', $engines)));
        }

        $data = $this->tracker->build($project, [
            'period' => (string) $request->input('period', 'all'),
            'engines' => is_array($engines) ? $engines : [],
            'keyword_id' => $request->input('keyword_id') ? (int) $request->input('keyword_id') : null,
        ]);

        return response()->json(array_merge(['success' => true, 'canEdit' => $role !== 'klant'], $data));
    }

    public function domain(Request $request): JsonResponse
    {
        [$project, $role] = $this->resolveContext($request);

        if (!$project) {
            return response()->json([
                'success' => false,
                'error' => 'Geen project gevonden voor de source tracker.',
            ], 404);
        }

        $domain = SourceTrackerService::normalizeDomain((string) $request->input('domain'));
        if ($domain === '') {
            return response()->json([
                'success' => false,
                'error' => 'Ongeldig domein.',
            ], 422);
        }

        $engines = $request->input('engines');
        if (is_string($engines)) {
            $engines = array_filter(array_map('trim', explode(',', $engines)));
        }

        $detail = $this->tracker->buildDomainDetail($project, $domain, [
            'period' => (string) $request->input('period', 'all'),
            'engines' => is_array($engines) ? $engines : [],
            'keyword_id' => $request->input('keyword_id') ? (int) $request->input('keyword_id') : null,
        ]);

        if (!$detail) {
            return response()->json([
                'success' => false,
                'error' => 'Bron niet gevonden binnen de huidige filters.',
            ], 404);
        }

        return response()->json(array_merge(['success' => true, 'canEdit' => $role !== 'klant'], $detail));
    }

    public function updateCategory(Request $request): JsonResponse
    {
        [$project, $role, $dbUser] = $this->resolveContext($request);

        if ($role === 'klant') {
            return response()->json(['success' => false, 'error' => 'Alleen medewerkers kunnen categorieën aanpassen.'], 403);
        }
        if (!$project) {
            return response()->json(['success' => false, 'error' => 'Project niet gevonden.'], 404);
        }
        if (!Schema::hasTable('source_category_overrides')) {
            return response()->json(['success' => false, 'error' => 'Database is nog niet gemigreerd (php artisan migrate).'], 500);
        }

        $domain = SourceTrackerService::normalizeDomain((string) $request->input('domain'));
        $category = (string) $request->input('category', 'auto');

        if ($domain === '') {
            return response()->json(['success' => false, 'error' => 'Ongeldig domein.'], 422);
        }

        if ($category === 'auto' || $category === '') {
            SourceCategoryOverride::where('project_id', $project->id)->where('domain', $domain)->delete();
            $category = null;
        } else {
            if (!array_key_exists($category, SourceTrackerService::CATEGORIES)) {
                return response()->json(['success' => false, 'error' => 'Onbekende categorie.'], 422);
            }
            SourceCategoryOverride::updateOrCreate(
                ['project_id' => $project->id, 'domain' => $domain],
                ['category' => $category, 'updated_by' => $dbUser?->id]
            );
        }

        return response()->json([
            'success' => true,
            'domain' => $domain,
            'categoryOverride' => $category,
            'overridesCount' => SourceCategoryOverride::where('project_id', $project->id)->count(),
        ]);
    }
}
