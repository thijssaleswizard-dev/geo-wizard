<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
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
        'last_auto_synced_at',
        'prompts_count',
        'visibility_index',
        'setup_status',
        'setup_progress',
    ];

    protected $casts = [
        'auto_sync' => 'boolean',
        'last_auto_synced_at' => 'datetime',
        'prompts_count' => 'integer',
        'visibility_index' => 'integer',
        'setup_progress' => 'integer',
    ];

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

    public static function getPromptLimit(?string $subscription, int $addonPrompts = 0): int
    {
        $sub = strtolower(trim($subscription ?? 'ai pro'));
        $base = 30;
        if (str_contains($sub, 'starter') || str_contains($sub, 'lite')) {
            $base = 15;
        } elseif (str_contains($sub, 'enterprise') || str_contains($sub, 'top')) {
            $base = 60;
        } elseif (str_contains($sub, 'pro')) {
            $base = 30;
        }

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

    public function getAutoSyncMeta(): array
    {
        $ref = $this->getAutoSyncReferenceAt();
        $nextAt = null;
        if ($this->auto_sync) {
            $nextAt = $ref ? $ref->copy()->addDays(7) : now();
        }

        return [
            'auto_sync' => (bool) $this->auto_sync,
            'last_auto_synced_at' => $this->last_auto_synced_at?->toIso8601String(),
            'last_measured_at' => $ref?->toIso8601String(),
            'next_auto_sync_at' => $nextAt?->toIso8601String(),
        ];
    }
}
