<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Project extends Model
{
    protected $fillable = [
        'company',
        'name',
        'email',
        'subscription',
        'auto_sync',
        'auto_sync_enabled_by',
        'last_auto_synced_at',
        'prompts_count',
        'visibility_index',
        'setup_status',
        'setup_progress',
    ];

    protected $casts = [
        'auto_sync' => 'boolean',
        'auto_sync_enabled_by' => 'integer',
        'last_auto_synced_at' => 'datetime',
        'prompts_count' => 'integer',
        'visibility_index' => 'integer',
        'setup_progress' => 'integer',
    ];

    public function autoSyncEnabledByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'auto_sync_enabled_by');
    }

    public function users(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'user_projects', 'project_id', 'user_id')->withTimestamps();
    }

    public function keywords(): HasMany
    {
        return $this->hasMany(Keyword::class);
    }

    public function prompts(): HasMany
    {
        return $this->hasMany(Prompt::class);
    }

    public function citations(): HasMany
    {
        return $this->hasMany(Citation::class);
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(Notification::class);
    }

    public function recommendations(): HasMany
    {
        return $this->hasMany(Recommendation::class);
    }

    public function agentsAnalytics(): HasMany
    {
        return $this->hasMany(AgentAnalytic::class);
    }

    public function overviewStats(): HasOne
    {
        return $this->hasOne(OverviewStat::class);
    }

    public function getCompanyKeyAttribute()
    {
        return strtolower(str_replace(['.nl', '.com', '.org', '.be', ' '], '', $this->company));
    }

    public static function normalizeSubscription(?string $subscription): string
    {
        $sub = strtolower(trim($subscription ?? 'ai pro'));
        if (str_contains($sub, 'starter') || str_contains($sub, 'lite')) {
            return 'AI Starter';
        }
        if (str_contains($sub, 'enterprise') || str_contains($sub, 'top')) {
            return 'AI Enterprise';
        }

        return 'AI Pro';
    }

    public static function getPromptLimit(?string $subscription, int $addonPrompts = 0): int
    {
        $normalized = self::normalizeSubscription($subscription);
        $base = match ($normalized) {
            'AI Starter' => 15,
            'AI Enterprise' => 60,
            default => 30,
        };

        return $base + max(0, $addonPrompts);
    }

    public function getLatestMeasuredAt(): ?\Illuminate\Support\Carbon
    {
        $rawMax = $this->prompts()
            ->whereNotNull('results')
            ->max('updated_at');

        return $rawMax ? \Illuminate\Support\Carbon::parse($rawMax) : null;
    }

    public function getAutoSyncReferenceAt(): ?\Illuminate\Support\Carbon
    {
        $lastAuto = $this->last_auto_synced_at ? \Illuminate\Support\Carbon::parse($this->last_auto_synced_at) : null;
        $lastMeasured = $this->getLatestMeasuredAt();

        if ($lastAuto && $lastMeasured) {
            return $lastAuto->gt($lastMeasured) ? $lastAuto : $lastMeasured;
        }

        return $lastAuto ?: $lastMeasured;
    }

    public function isDueForWeeklyAutoSync(): bool
    {
        if (!$this->auto_sync) {
            return false;
        }

        $ref = $this->getAutoSyncReferenceAt();
        if (!$ref) {
            return true;
        }

        return $ref->lte(now()->subDays(7));
    }

    public function resolveAutoSyncEnabler(): ?User
    {
        if (!$this->auto_sync_enabled_by) {
            return null;
        }

        if ($this->relationLoaded('autoSyncEnabledByUser')) {
            return $this->autoSyncEnabledByUser;
        }

        return User::select('id', 'name', 'email', 'role')->find((int) $this->auto_sync_enabled_by);
    }

    public function canUserDisableAutoSync(?User $user, ?string $fallbackRole = null): bool
    {
        if (!$this->auto_sync) {
            return true;
        }

        $role = strtolower(trim((string) ($user?->role ?: $fallbackRole ?: '')));
        if ($role === 'admin') {
            return true;
        }

        if ($role !== 'medewerker') {
            return false;
        }

        if (!$user || !$this->auto_sync_enabled_by) {
            return false;
        }

        return (int) $user->id === (int) $this->auto_sync_enabled_by;
    }

    public function getAutoSyncDisableDeniedMessage(): string
    {
        $enabler = $this->resolveAutoSyncEnabler();
        $ownerLabel = $enabler?->name ?: 'degene die auto-sync heeft ingeschakeld';

        return "Alleen {$ownerLabel} of een beheerder kan auto-sync voor dit project uitschakelen.";
    }

    public function getAutoSyncMeta(?User $viewer = null, ?string $fallbackRole = null): array
    {
        $ref = $this->getAutoSyncReferenceAt();
        $nextAt = null;
        if ($this->auto_sync) {
            $nextAt = $ref ? $ref->copy()->addDays(7) : now();
        }

        $enabler = $this->auto_sync ? $this->resolveAutoSyncEnabler() : null;

        return [
            'auto_sync' => (bool) $this->auto_sync,
            'auto_sync_enabled_by' => $this->auto_sync && $this->auto_sync_enabled_by ? (int) $this->auto_sync_enabled_by : null,
            'auto_sync_enabled_by_name' => $this->auto_sync ? ($enabler?->name ?: null) : null,
            'auto_sync_enabled_by_email' => $this->auto_sync ? ($enabler?->email ?: null) : null,
            'can_disable_auto_sync' => $this->canUserDisableAutoSync($viewer, $fallbackRole),
            'last_auto_synced_at' => $this->last_auto_synced_at?->toIso8601String(),
            'last_measured_at' => $ref?->toIso8601String(),
            'next_auto_sync_at' => $nextAt?->toIso8601String(),
        ];
    }
}
