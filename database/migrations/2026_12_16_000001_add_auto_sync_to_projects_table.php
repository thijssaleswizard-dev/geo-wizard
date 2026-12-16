<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'auto_sync')) {
                $table->boolean('auto_sync')->default(false)->after('subscription');
            }
            if (!Schema::hasColumn('projects', 'last_auto_synced_at')) {
                $table->timestamp('last_auto_synced_at')->nullable()->after('auto_sync');
            }
        });
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $cols = array_filter(['auto_sync', 'last_auto_synced_at'], fn ($c) => Schema::hasColumn('projects', $c));
            if (!empty($cols)) {
                $table->dropColumn($cols);
            }
        });
    }
};
