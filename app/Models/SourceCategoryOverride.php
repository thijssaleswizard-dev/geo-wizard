<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SourceCategoryOverride extends Model
{
    protected $fillable = [
        'project_id',
        'domain',
        'category',
        'updated_by',
    ];

    protected $casts = [
        'project_id' => 'integer',
        'updated_by' => 'integer',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }
}
