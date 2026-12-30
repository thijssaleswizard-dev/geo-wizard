<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessKeywordCompetitorsJob;
use App\Jobs\ProcessPromptJob;
use App\Models\Citation;
use App\Models\Keyword;
use App\Models\Project;
use App\Models\Prompt;
use App\Models\Role;
use App\Models\User;
use App\Notifications\UserInvitationNotification;
use App\Services\AiEngineService;
use App\Services\GeoLog;
use App\Services\ProjectOverviewExportService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;

class ProjectController extends Controller
{
    protected AiEngineService $aiEngine;

    public function __construct(AiEngineService $aiEngine)
    {
        $this->aiEngine = $aiEngine;
    }

    public function index(Request $request): JsonResponse
    {
        $dbUser = $this->resolveActingUser($request);
        $role = strtolower(trim((string) ($dbUser?->role ?? $request->query('role') ?? '')));

        $query = Project::query()->withCount(['keywords', 'prompts']);

        if ($role === 'klant') {
            $allowedIds = $dbUser ? ($dbUser->getAllowedProjectIds() ?? []) : [];
            if (!empty($allowedIds)) {
                $query->whereIn('id', $allowedIds);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        // Auto-recover stale prompts: active 'processing'/'crawling' > 10m, queued 'pending' > 30m
        \App\Models\Prompt::where(function ($q) {
            $q->where(function ($sq) {
                $sq->whereIn('status', ['processing', 'crawling'])
                   ->where('updated_at', '<', now()->subMinutes(10));
            })->orWhere(function ($sq) {
                $sq->where('status', 'pending')
                   ->where('updated_at', '<', now()->subMinutes(30));
            });
        })->update([
            'status' => 'failed',
            'logs' => ['[Timeout Herstel] Automatisch gemarkeerd als mislukt wegens overschrijding van maximale verwerkingstijd.'],
            'updated_at' => now(),
        ]);

        $projects = $query->with(['prompts:id,project_id,results,status', 'autoSyncEnabledByUser:id,name,email,role'])->get();

        $projectsWithCounts = $projects->map(function ($proj) use ($dbUser, $role) {
            $kwCount = $proj->keywords_count;
            $prCount = Prompt::where('project_id', $proj->id)
                ->where(function ($q) {
                    $q->whereNull('keyword_id')
                      ->orWhereHas('keyword', function ($kq) {
                          $kq->where('is_archived', false)->orWhereNull('is_archived');
                      });
                })
                ->count();

            // Check if there are still pending prompts for this specific project
            $pendingPrompts = $proj->prompts
                ->whereIn('status', ['pending', 'processing'])
                ->count();

            // Compute live-only visibility_index (strictly excluding simulated/failed models)
            $liveMeasured = 0;
            $liveMentioned = 0;
            foreach ($proj->prompts as $pItem) {
                $pRes = is_array($pItem->results) ? $pItem->results : json_decode($pItem->results ?? '[]', true);
                $lm = AiEngineService::extractLivePromptMetrics(is_array($pRes) ? $pRes : null);
                if ($lm['hasLiveData']) {
                    $liveMeasured++;
                    if ($lm['mentioned']) {
                        $liveMentioned++;
                    }
                }
            }
            $liveVisibility = ($liveMeasured > 0 && $liveMentioned > 0)
                ? (int) round(($liveMentioned / $liveMeasured) * 100)
                : 0;

            $status = $proj->setup_status;
            $progress = $proj->setup_progress;

            if ($pendingPrompts > 0 && $prCount > 0) {
                $status = 'processing';
                $completed = $prCount - $pendingPrompts;
                $base = 25;
                $portion = (int) round(($completed / $prCount) * 70);
                $progress = min(96, $base + $portion);
            } elseif ($status === 'processing' && $pendingPrompts === 0) {
                $status = 'completed';
                $progress = 100;
                $proj->update(['setup_status' => 'completed', 'setup_progress' => 100]);
            }

            return array_merge([
                'id' => $proj->id,
                'company' => $proj->company,
                'name' => $proj->name,
                'email' => $proj->email,
                'subscription' => Project::normalizeSubscription($proj->subscription),
                'promptsLimit' => Project::getPromptLimit($proj->subscription),
                'visibility_index' => $liveVisibility,
                'setup_status' => $status,
                'setup_progress' => $progress,
                'keywordsCount' => $kwCount,
                'promptsCount' => $prCount,
            ], $proj->getAutoSyncMeta($dbUser, $role));
        });

        return response()->json([
            'success' => true,
            'clients' => $projectsWithCounts,
            'counts' => ProjectOverviewExportService::calculateCounts($projectsWithCounts),
        ]);
    }

    protected function resolveActingUser(Request $request): ?User
    {
        if ($request->user()) {
            return $request->user();
        }

        $userId = $request->input('userId') ?? $request->query('userId');
        if ($userId) {
            $found = User::find((int) $userId);
            if ($found) {
                return $found;
            }
        }

        $userEmail = strtolower(trim((string) ($request->input('userEmail') ?? $request->query('userEmail') ?? '')));
        if ($userEmail !== '') {
            return User::whereRaw('LOWER(email) = ?', [$userEmail])->first();
        }

        return null;
    }

    protected function resolveActingRole(Request $request, ?User $actingUser = null): ?string
    {
        $user = $actingUser ?? $this->resolveActingUser($request);
        $role = $user?->role ?: ($request->input('role') ?? $request->query('role'));

        return $role ? strtolower(trim((string) $role)) : null;
    }

    protected function isStaffOrAdmin(Request $request): bool
    {
        $actingUser = $this->resolveActingUser($request);
        $role = $this->resolveActingRole($request, $actingUser);

        // Default for project admin actions when called by staff dashboard
        if (!$role) {
            return true;
        }

        return in_array($role, ['admin', 'medewerker'], true);
    }

    public function store(Request $request): JsonResponse
    {
        if (!$this->isStaffOrAdmin($request)) {
            return response()->json(['error' => 'Alleen admins en Saleswizard medewerkers kunnen projecten aanmaken.'], 403);
        }

        $company = trim($request->input('company', ''));
        $name = trim($request->input('name', ''));
        $email = strtolower(trim($request->input('email', '')));
        $password = (string) $request->input('password', '');
        $sendInvite = $request->boolean('send_invite');
        $subscription = $request->input('subscription', 'AI Pro');
        $autoSync = $request->boolean('auto_sync', false);
        $keywords = $request->input('keywords');
        $generateAiPrompts = $request->has('generate_ai_prompts')
            ? $request->boolean('generate_ai_prompts')
            : true;
        $customPromptsInput = $request->input('custom_prompts', []);

        if (empty($company) || empty($name) || empty($email)) {
            return response()->json(['error' => 'Bedrijfsnaam, klantnaam en e-mailadres zijn verplicht.'], 400);
        }

        if ($password !== '' && strlen($password) < 6) {
            return response()->json(['error' => 'Het wachtwoord moet uit minimaal 6 tekens bestaan.'], 400);
        }

        if (($password !== '' || $sendInvite) && User::whereRaw('LOWER(email) = ?', [$email])->whereIn('role', ['admin', 'medewerker'])->exists()) {
            return response()->json([
                'error' => 'Dit e-mailadres is al gekoppeld aan een Saleswizard medewerker- of beheerdersaccount. Gebruik het e-mailadres van de klant voor een klantlogin.',
            ], 400);
        }

        if (Project::whereRaw('LOWER(company) = ?', [strtolower($company)])->exists()) {
            return response()->json(['error' => 'Deze bedrijfsnaam/workspace bestaat al.'], 400);
        }

        // Normalize custom prompts: can be array/map per keyword or newline-separated string / flat array
        $customPromptsByKeyword = [];
        $flatCustomPrompts = [];
        if (is_string($customPromptsInput)) {
            $flatCustomPrompts = array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $customPromptsInput))));
        } elseif (is_array($customPromptsInput)) {
            $isAssoc = array_keys($customPromptsInput) !== range(0, count($customPromptsInput) - 1);
            if ($isAssoc) {
                foreach ($customPromptsInput as $kwKey => $pVal) {
                    $cleanKey = strtolower(trim((string) $kwKey));
                    if (is_string($pVal)) {
                        $lines = array_values(array_filter(array_map('trim', preg_split('/\r\n|\r|\n/', $pVal))));
                    } elseif (is_array($pVal)) {
                        $lines = array_values(array_filter(array_map('trim', $pVal)));
                    } else {
                        $lines = [];
                    }
                    if (!empty($lines)) {
                        $customPromptsByKeyword[$cleanKey] = $lines;
                    }
                }
            } else {
                $flatCustomPrompts = array_values(array_filter(array_map('trim', $customPromptsInput)));
            }
        }

        $totalCustomPromptsCount = count($flatCustomPrompts);
        foreach ($customPromptsByKeyword as $pList) {
            $totalCustomPromptsCount += count($pList);
        }

        $hasKeywords = !empty($keywords) && strlen(trim($keywords)) > 0;
        $rawKeywordsCheck = $hasKeywords
            ? array_values(array_filter(array_map('trim', explode(',', $keywords))))
            : [];

        $maxPrompts = Project::getPromptLimit($subscription);
        $expectedTotalPrompts = ($generateAiPrompts ? (count($rawKeywordsCheck) * 3) : 0) + $totalCustomPromptsCount;
        $willProcessPrompts = $expectedTotalPrompts > 0 || !empty($rawKeywordsCheck);

        $actingUser = $this->resolveActingUser($request);
        $actingRole = $this->resolveActingRole($request, $actingUser);

        $project = Project::create([
            'company' => $company,
            'name' => $name,
            'email' => $email,
            'subscription' => $subscription,
            'auto_sync' => $autoSync,
            'auto_sync_enabled_by' => $autoSync ? $actingUser?->id : null,
            'prompts_count' => $expectedTotalPrompts,
            'visibility_index' => 0,
            'setup_status' => $expectedTotalPrompts > 0 ? 'processing' : 'completed',
            'setup_progress' => $expectedTotalPrompts > 0 ? 20 : 100,
        ]);

        GeoLog::section("NIEUW PROJECT AANGEMAAKT: {$company}");
        GeoLog::box("PROJECT INFORMATIE", [
            "Project ID: #{$project->id}",
            "Bedrijfsnaam: {$company}",
            "Contactpersoon: {$name} ({$email})",
            "Pakket: {$subscription} (Standaard bundel: {$maxPrompts} prompts, geen harde limiet)",
            "Keywords: " . ($hasKeywords ? $keywords : 'Geen (Directe prompts workflow)'),
            "AI Prompts Genereren: " . ($generateAiPrompts ? 'Ja' : 'Nee (Uitgeschakeld)'),
            "Eigen Prompts Opgegeven: {$totalCustomPromptsCount}",
        ]);

        $userId = null;
        $targetUser = null;
        $inviteSent = false;
        $inviteError = null;

        if ($password !== '') {
            $klantRole = Role::firstOrCreate(['name' => 'klant']);
            $targetUser = User::updateOrCreate(
                ['email' => $email],
                [
                    'name' => $name,
                    'email_verified_at' => now(),
                    'password' => Hash::make($password),
                    'role_id' => $klantRole->id,
                    'role' => 'klant',
                    'company_name' => $company,
                    'subscription' => $subscription,
                    'addon_prompts' => 0,
                    'payment_status' => 'paid',
                ]
            );
            $userId = $targetUser->id;
        } elseif ($sendInvite) {
            $klantRole = Role::firstOrCreate(['name' => 'klant']);
            $existingUser = User::whereRaw('LOWER(email) = ?', [$email])->first();
            if ($existingUser) {
                $targetUser = $existingUser;
            } else {
                $targetUser = User::create([
                    'name' => $name,
                    'email' => $email,
                    'email_verified_at' => null,
                    'password' => Hash::make(Str::random(40)),
                    'role_id' => $klantRole->id,
                    'role' => 'klant',
                    'company_name' => $company,
                    'subscription' => $subscription,
                    'addon_prompts' => 0,
                    'payment_status' => 'paid',
                ]);
            }
            $userId = $targetUser->id;
        } else {
            $existingUser = User::whereRaw('LOWER(email) = ?', [$email])->where('role', 'klant')->first();
            if ($existingUser) {
                $userId = $existingUser->id;
            }
        }

        if ($userId) {
            $project->users()->syncWithoutDetaching([$userId]);
        }

        if ($sendInvite && $targetUser) {
            try {
                $callerId = $request->user()?->id ?? $request->input('userId');
                $caller = $callerId ? User::find((int) $callerId) : null;
                $token = Password::broker('invitations')->createToken($targetUser);
                $projectNames = $targetUser->projects()->pluck('company')->all();
                if (empty($projectNames)) {
                    $projectNames = [$project->company];
                }
                $targetUser->notify(new UserInvitationNotification(
                    $token,
                    $caller?->name,
                    'klant',
                    $projectNames
                ));
                $inviteSent = true;
            } catch (\Throwable $e) {
                Log::error('Fout bij versturen klant-uitnodiging bij project creatie: ' . $e->getMessage());
                $inviteError = 'Project aangemaakt, maar de uitnodigingsmail kon niet worden verzonden.';
            }
        }

        if ($willProcessPrompts) {
            $this->queueKeywordsSetup($project, (string) ($keywords ?? ''), $generateAiPrompts, $customPromptsByKeyword, $flatCustomPrompts);
        }

        $project->refresh();

        return response()->json([
            'success' => true,
            'invite_sent' => $inviteSent,
            'invite_error' => $inviteError,
            'client' => array_merge([
                'id' => $project->id,
                'company' => $project->company,
                'name' => $project->name,
                'email' => $project->email,
                'subscription' => $project->subscription,
                'promptsLimit' => $maxPrompts,
                'promptsCount' => $project->prompts_count,
                'keywordsCount' => count($rawKeywordsCheck),
                'visibilityIndex' => $project->visibility_index,
                'setup_status' => $project->setup_status,
                'setup_progress' => $project->setup_progress,
            ], $project->getAutoSyncMeta($actingUser, $actingRole)),
        ], 201);
    }

    /**
     * Fast non-blocking keyword & prompt initialization linked to Project via foreign keys.
     */
    protected function queueKeywordsSetup(
        Project $project,
        string $keywordsString,
        bool $generateAiPrompts = true,
        array $customPromptsByKeyword = [],
        array $flatCustomPrompts = []
    ): void {
        $companyKey = \App\Services\AiEngineService::cleanBrandKey($project->company);
        $rawKeywords = array_values(array_filter(array_map('trim', explode(',', $keywordsString))));

        if (empty($rawKeywords) && empty($flatCustomPrompts) && empty($customPromptsByKeyword)) {
            return;
        }

        GeoLog::subSection("KEYWORDS & PROMPT SETUP VOOR PROJECT #{$project->id} ({$project->company})");
        GeoLog::info("Verwerken van " . count($rawKeywords) . " zoekwoorden en directe prompts (AI prompts: " . ($generateAiPrompts ? 'AAN' : 'UIT') . ")...");

        $defaultEngines = AiEngineService::getEnabledEngines();
        $createdKeywords = [];
        $totalCreatedPrompts = 0;

        $cleanedProjectKws = array_values(array_filter(array_map(fn($k) => mb_strtolower(trim((string) $k)), $rawKeywords)));
        $volumeMap = !empty($cleanedProjectKws)
            ? \App\Services\DataForSeoService::fetchSearchVolumes($cleanedProjectKws, $project->id)
            : [];

        foreach ($rawKeywords as $idx => $kw) {
            $cleanKw = mb_strtolower(trim($kw));
            $kwVolume = array_key_exists($cleanKw, $volumeMap) ? (int) $volumeMap[$cleanKw] : null;

            $keyword = Keyword::create([
                'project_id' => $project->id,
                'company_key' => $companyKey,
                'keyword' => $cleanKw,
                'rank' => null,
                'search_engine' => 'ChatGPT',
                'sentiment' => 'N/A',
                'citations_count' => 0,
                'monthly_searches' => $kwVolume,
                'competitors_json' => null,
                'brands_mentioned' => $companyKey,
            ]);
            $createdKeywords[] = $keyword;

            // Dispatch background competitor scraper job
            ProcessKeywordCompetitorsJob::dispatch($keyword->id, $keyword->keyword, $companyKey);

            $promptEntries = [];

            if ($generateAiPrompts) {
                GeoLog::info("🤖 Genereren van 3 natuurlijke zoekvragen voor keyword: \"{$cleanKw}\"...");
                $aiPrompts = PromptController::generateNaturalPrompts($cleanKw, $project->company);
                foreach ($aiPrompts as $pText) {
                    $promptEntries[] = ['text' => $pText, 'category' => 'AI Generated'];
                }
            }

            if (!empty($customPromptsByKeyword[$cleanKw])) {
                foreach ($customPromptsByKeyword[$cleanKw] as $cpText) {
                    $promptEntries[] = ['text' => $cpText, 'category' => 'Custom'];
                }
            }

            $promptLines = [];
            foreach ($promptEntries as $pIdx => $entry) {
                $pText = trim($entry['text']);
                if ($pText === '') {
                    continue;
                }
                $promptRecord = Prompt::create([
                    'project_id' => $project->id,
                    'keyword_id' => $keyword->id,
                    'prompt_text' => $pText,
                    'category' => $entry['category'],
                    'response_summary' => 'Wachtend op achtergrond scan...',
                    'brand_mentioned' => false,
                    'position' => null,
                    'sentiment' => 'N/A',
                    'engine' => 'ChatGPT',
                    'status' => 'pending',
                    'engines' => $defaultEngines,
                ]);

                $totalCreatedPrompts++;
                ProcessPromptJob::dispatch($promptRecord->id);
                $promptLines[] = ($pIdx + 1) . ". [ID #{$promptRecord->id} | {$entry['category']}] \"{$pText}\"";
            }

            GeoLog::box("KEYWORD #{$keyword->id} TOEGEVOEGD (" . ($idx + 1) . "/" . count($rawKeywords) . ")", array_merge([
                "Zoekwoord: \"{$cleanKw}\"",
                "Competitor Scraper Job: Gedispatcht naar queue",
                "Aangemaakte Prompts & Scanjobs: " . (empty($promptLines) ? 'Geen (handmatig toevoegen)' : count($promptLines)),
            ], $promptLines));
        }

        // Attach any flat/general custom prompts across created keywords, or directly to the project without a keyword
        if (!empty($flatCustomPrompts)) {
            foreach ($flatCustomPrompts as $fIdx => $cpText) {
                $pText = trim($cpText);
                if ($pText === '') {
                    continue;
                }
                $targetKwId = !empty($createdKeywords)
                    ? $createdKeywords[$fIdx % count($createdKeywords)]->id
                    : null;
                $promptRecord = Prompt::create([
                    'project_id' => $project->id,
                    'keyword_id' => $targetKwId,
                    'prompt_text' => $pText,
                    'category' => 'Custom',
                    'response_summary' => 'Wachtend op achtergrond scan...',
                    'brand_mentioned' => false,
                    'position' => null,
                    'sentiment' => 'N/A',
                    'engine' => 'ChatGPT',
                    'status' => 'pending',
                    'engines' => $defaultEngines,
                ]);
                $totalCreatedPrompts++;
                ProcessPromptJob::dispatch($promptRecord->id);
            }
        }

        $project->update([
            'prompts_count' => $totalCreatedPrompts,
            'setup_status' => $totalCreatedPrompts > 0 ? 'processing' : 'completed',
            'setup_progress' => $totalCreatedPrompts > 0 ? 20 : 100,
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        if (!$this->isStaffOrAdmin($request)) {
            return response()->json(['error' => 'Alleen admins en Saleswizard medewerkers kunnen projecten bewerken.'], 403);
        }

        $name = trim($request->input('name', ''));
        $email = strtolower(trim($request->input('email', '')));
        $subscription = $request->input('subscription');
        $password = (string) $request->input('password', '');
        $sendInvite = $request->boolean('send_invite');
        $companyInput = trim($request->input('company', ''));

        if (empty($name) || empty($email)) {
            return response()->json(['error' => 'Contactpersoon en e-mailadres zijn verplicht.'], 400);
        }

        if ($password !== '' && strlen($password) < 6) {
            return response()->json(['error' => 'Het wachtwoord moet uit minimaal 6 tekens bestaan.'], 400);
        }

        if (($password !== '' || $sendInvite) && User::whereRaw('LOWER(email) = ?', [$email])->whereIn('role', ['admin', 'medewerker'])->exists()) {
            return response()->json([
                'error' => 'Dit e-mailadres is al gekoppeld aan een Saleswizard medewerker- of beheerdersaccount. Gebruik het e-mailadres van de klant voor een klantlogin.',
            ], 400);
        }

        $project = Project::find($id);
        if (!$project) {
            return response()->json(['error' => 'Project niet gevonden.'], 404);
        }

        $oldCompany = $project->company;
        if (!empty($companyInput)) {
            if (str_starts_with($companyInput, 'http://') || str_starts_with($companyInput, 'https://')) {
                $companyInput = preg_replace('#^https?://(www\.)?#i', '', $companyInput);
                $companyInput = explode('/', $companyInput)[0];
            } elseif (str_starts_with(strtolower($companyInput), 'www.')) {
                $companyInput = substr($companyInput, 4);
            }
            $company = trim($companyInput);
        } else {
            $company = $oldCompany;
        }

        if (empty($company)) {
            return response()->json(['error' => 'Projectnaam / domein mag niet leeg zijn.'], 400);
        }

        if (strtolower($company) !== strtolower($oldCompany)) {
            if (Project::whereRaw('LOWER(company) = ?', [strtolower($company)])->where('id', '!=', $project->id)->exists()) {
                return response()->json(['error' => 'Deze projectnaam / dit domein bestaat al bij een ander project.'], 400);
            }
        }

        $actingUser = $this->resolveActingUser($request);
        $actingRole = $this->resolveActingRole($request, $actingUser);

        $oldEmail = $project->email;
        $newSubscription = $subscription ?: $project->subscription;
        $newAutoSync = $request->has('auto_sync') ? $request->boolean('auto_sync') : (bool) $project->auto_sync;

        if ($project->auto_sync && !$newAutoSync && !$project->canUserDisableAutoSync($actingUser, $actingRole)) {
            return response()->json([
                'error' => $project->getAutoSyncDisableDeniedMessage(),
            ], 403);
        }

        $nextEnabledBy = $project->auto_sync_enabled_by;
        if (!$project->auto_sync && $newAutoSync) {
            $nextEnabledBy = $actingUser?->id;
        } elseif (!$newAutoSync) {
            $nextEnabledBy = null;
        }

        $project->update([
            'company' => $company,
            'name' => $name,
            'email' => $email,
            'subscription' => $newSubscription,
            'auto_sync' => $newAutoSync,
            'auto_sync_enabled_by' => $nextEnabledBy,
            'updated_at' => now(),
        ]);

        if ($company !== $oldCompany) {
            $newCompanyKey = AiEngineService::cleanBrandKey($company);
            Keyword::where('project_id', $project->id)->update(['company_key' => $newCompanyKey]);
            Citation::where('project_id', $project->id)->update(['company_key' => $newCompanyKey]);
            \App\Models\Recommendation::where('project_id', $project->id)->update(['company_key' => $newCompanyKey]);
            \App\Models\AgentAnalytic::where('project_id', $project->id)->update(['company_key' => $newCompanyKey]);
            if (!\App\Models\OverviewStat::where('company_key', $newCompanyKey)->where('project_id', '!=', $project->id)->exists()) {
                \App\Models\OverviewStat::where('project_id', $project->id)->update(['company_key' => $newCompanyKey]);
            }
        }

        $inviteSent = false;
        $inviteError = null;
        $targetUser = null;

        if ($password !== '') {
            $klantRole = Role::firstOrCreate(['name' => 'klant']);
            $targetUser = User::updateOrCreate(
                ['email' => $email],
                [
                    'name' => $name,
                    'email_verified_at' => now(),
                    'password' => Hash::make($password),
                    'role_id' => $klantRole->id,
                    'role' => 'klant',
                    'company_name' => $company,
                    'subscription' => $newSubscription,
                    'payment_status' => 'paid',
                ]
            );
            $project->users()->syncWithoutDetaching([$targetUser->id]);
        } elseif ($sendInvite) {
            $klantRole = Role::firstOrCreate(['name' => 'klant']);
            $existingUser = User::whereRaw('LOWER(email) = ?', [$email])->first();
            if ($existingUser) {
                $existingUser->update([
                    'name' => $name,
                    'company_name' => $company,
                    'subscription' => $newSubscription,
                ]);
                $targetUser = $existingUser;
            } else {
                $targetUser = User::create([
                    'name' => $name,
                    'email' => $email,
                    'email_verified_at' => null,
                    'password' => Hash::make(Str::random(40)),
                    'role_id' => $klantRole->id,
                    'role' => 'klant',
                    'company_name' => $company,
                    'subscription' => $newSubscription,
                    'addon_prompts' => 0,
                    'payment_status' => 'paid',
                ]);
            }
            $project->users()->syncWithoutDetaching([$targetUser->id]);
        } elseif (!empty($oldEmail)) {
            User::where('email', $oldEmail)->where('role', 'klant')->update([
                'name' => $name,
                'email' => $email,
                'company_name' => $company,
                'subscription' => $newSubscription,
            ]);
        }

        if ($sendInvite && $targetUser) {
            try {
                $callerId = $request->user()?->id ?? $request->input('userId');
                $caller = $callerId ? User::find((int) $callerId) : null;
                $token = Password::broker('invitations')->createToken($targetUser);
                $projectNames = $targetUser->projects()->pluck('company')->all();
                if (empty($projectNames)) {
                    $projectNames = [$project->company];
                }
                $targetUser->notify(new UserInvitationNotification(
                    $token,
                    $caller?->name,
                    'klant',
                    $projectNames
                ));
                $inviteSent = true;
            } catch (\Throwable $e) {
                Log::error('Fout bij versturen klant-uitnodiging bij project update: ' . $e->getMessage());
                $inviteError = 'Project bijgewerkt, maar de uitnodigingsmail kon niet worden verzonden.';
            }
        }

        $project->refresh();

        return response()->json([
            'success' => true,
            'invite_sent' => $inviteSent,
            'invite_error' => $inviteError,
            'message' => $sendInvite && $inviteSent
                ? "Project bijgewerkt en uitnodigingsmail verstuurd naar {$email}."
                : 'Project succesvol bijgewerkt.',
            'client' => array_merge([
                'id' => $project->id,
                'company' => $project->company,
                'name' => $project->name,
                'email' => $project->email,
                'subscription' => $project->subscription,
                'promptsLimit' => Project::getPromptLimit($project->subscription),
                'promptsCount' => $project->prompts_count,
                'visibilityIndex' => $project->visibility_index,
            ], $project->getAutoSyncMeta($actingUser, $actingRole)),
        ]);
    }

    public function toggleAutoSync(Request $request, int $id): JsonResponse
    {
        if (!$this->isStaffOrAdmin($request)) {
            return response()->json(['error' => 'Alleen admins en Saleswizard medewerkers kunnen auto-sync instellen.'], 403);
        }

        $project = Project::find($id);
        if (!$project) {
            return response()->json(['error' => 'Project niet gevonden.'], 404);
        }

        $actingUser = $this->resolveActingUser($request);
        $actingRole = $this->resolveActingRole($request, $actingUser);
        $enabled = $request->has('auto_sync') ? $request->boolean('auto_sync') : !$project->auto_sync;

        if ($project->auto_sync && !$enabled && !$project->canUserDisableAutoSync($actingUser, $actingRole)) {
            return response()->json([
                'error' => $project->getAutoSyncDisableDeniedMessage(),
            ], 403);
        }

        $nextEnabledBy = $enabled
            ? ($project->auto_sync && $project->auto_sync_enabled_by ? $project->auto_sync_enabled_by : $actingUser?->id)
            : null;

        $project->update([
            'auto_sync' => $enabled,
            'auto_sync_enabled_by' => $nextEnabledBy,
        ]);
        $project->refresh();

        $actorLabel = $actingUser?->name ?: 'Systeem';
        GeoLog::info("🔁 [AUTO-SYNC] Wekelijkse auto-sync voor project #{$project->id} ({$project->company}) " . ($enabled ? 'INGESCHAKELD' : 'UITGESCHAKELD') . " door {$actorLabel}.");

        return response()->json([
            'success' => true,
            'message' => $enabled
                ? "Wekelijkse auto-sync ingeschakeld voor {$project->company}."
                : "Wekelijkse auto-sync uitgeschakeld voor {$project->company}.",
            'client' => array_merge([
                'id' => $project->id,
                'company' => $project->company,
                'name' => $project->name,
                'email' => $project->email,
                'subscription' => $project->subscription,
                'promptsLimit' => Project::getPromptLimit($project->subscription),
                'promptsCount' => $project->prompts_count,
                'visibilityIndex' => $project->visibility_index,
            ], $project->getAutoSyncMeta($actingUser, $actingRole)),
        ]);
    }

    /**
     * Complete cascade delete of project. MySQL ON DELETE CASCADE automatically removes
     * all associated keywords, prompts, citations, recommendations, and analytics.
     */
    public function destroy(string $company): JsonResponse
    {
        $decodedCompany = trim(urldecode($company));
        $companyKey = \App\Services\AiEngineService::cleanBrandKey($decodedCompany);

        // Find by ID or company name
        $project = is_numeric($decodedCompany) 
            ? Project::find((int) $decodedCompany)
            : Project::whereRaw('LOWER(company) = ?', [strtolower($decodedCompany)])
                ->orWhereRaw('LOWER(company) = ?', [strtolower("{$decodedCompany}.nl")])
                ->orWhereRaw('LOWER(company) = ?', [strtolower($companyKey)])
                ->first();

        if ($project) {
            $companyName = $project->company;
            // Clean junction table and user records
            $project->users()->detach();
            // MySQL ON DELETE CASCADE automatically purges all keywords, prompts, citations, etc.
            $project->delete();

            return response()->json([
                'success' => true,
                'message' => "Project \"{$companyName}\" en alle bijbehorende data zijn succesvol verwijderd via database cascade."
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => "Project reeds verwijderd."
        ]);
    }

    public function apiMonitorStatus(): JsonResponse
    {
        $status = AiEngineService::getApiStatus();
        $history = AiEngineService::getApiHistory();
        $enabledEngines = AiEngineService::getEnabledEngines();
        $costData = \App\Services\LlmCostService::getSummary();

        return response()->json([
            'success' => true,
            'aiDriver' => AiEngineService::getActiveDriver(),
            'dataforseo' => \App\Services\DataForSeoService::getAccountSummary(),
            'status' => $status,
            'history' => $history,
            'enabledEngines' => $enabledEngines,
            'costSummary' => $costData['summary'] ?? null,
            'costByEngine' => $costData['byEngine'] ?? [],
        ]);
    }

    public function apiMonitorReset(): JsonResponse
    {
        AiEngineService::clearCircuitBreakers();

        $status = AiEngineService::getApiStatus();
        $history = AiEngineService::getApiHistory();
        $enabledEngines = AiEngineService::getEnabledEngines();
        $costData = \App\Services\LlmCostService::getSummary();

        return response()->json([
            'success' => true,
            'message' => 'Alle API circuit breakers zijn gereset. Engines worden bij de volgende scan weer live geprobeerd.',
            'aiDriver' => AiEngineService::getActiveDriver(),
            'dataforseo' => \App\Services\DataForSeoService::getAccountSummary(true),
            'status' => $status,
            'history' => $history,
            'enabledEngines' => $enabledEngines,
            'costSummary' => $costData['summary'] ?? null,
            'costByEngine' => $costData['byEngine'] ?? [],
        ]);
    }

    public function exportExcel(Request $request)
    {
        if (!$this->isStaffOrAdmin($request)) {
            return response()->json(['error' => 'Alleen admins en Saleswizard medewerkers kunnen het projectenoverzicht exporteren.'], 403);
        }

        $actingUser = $this->resolveActingUser($request);
        $actingRole = $this->resolveActingRole($request, $actingUser);
        $dataset = ProjectOverviewExportService::buildDataset(
            $actingUser,
            $actingRole,
            $request->query('search'),
            $request->query('plan')
        );

        $binary = ProjectOverviewExportService::generateXlsxBinary($dataset);
        $filename = 'SalesWizard-GEO-Projecten-Overzicht-' . date('Y-m-d') . '.xlsx';

        return response($binary, 200, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => (string) strlen($binary),
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
        ]);
    }

    public function exportPdf(Request $request)
    {
        if (!$this->isStaffOrAdmin($request)) {
            return response()->json(['error' => 'Alleen admins en Saleswizard medewerkers kunnen het projectenoverzicht exporteren.'], 403);
        }

        $actingUser = $this->resolveActingUser($request);
        $actingRole = $this->resolveActingRole($request, $actingUser);
        $dataset = ProjectOverviewExportService::buildDataset(
            $actingUser,
            $actingRole,
            $request->query('search'),
            $request->query('plan')
        );

        $html = view('reports.projects-pdf', ['dataset' => $dataset])->render();

        $pdf = Pdf::loadHTML($html)
            ->setPaper('a4', 'landscape')
            ->setOption('defaultFont', 'DejaVu Sans')
            ->setOption('isHtml5ParserEnabled', true)
            ->setOption('isRemoteEnabled', true);

        $filename = 'SalesWizard-GEO-Projecten-Overzicht-' . date('Y-m-d') . '.pdf';

        if ($request->boolean('preview', false)) {
            return $pdf->stream($filename);
        }

        return $pdf->download($filename);
    }
}
