<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'auto_sync_enabled_by')) {
                $table->unsignedBigInteger('auto_sync_enabled_by')->nullable()->after('auto_sync');
                $table->foreign('auto_sync_enabled_by')
                    ->references('id')
                    ->on('users')
                    ->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            if (Schema::hasColumn('projects', 'auto_sync_enabled_by')) {
                $table->dropForeign(['auto_sync_enabled_by']);
                $table->dropColumn('auto_sync_enabled_by');
            }
        });
    }
};
