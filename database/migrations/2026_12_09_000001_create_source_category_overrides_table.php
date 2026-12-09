<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('source_category_overrides')) {
            Schema::create('source_category_overrides', function (Blueprint $table) {
                $table->id();
                $table->foreignId('project_id')->constrained()->cascadeOnDelete();
                $table->string('domain');
                $table->string('category', 40);
                $table->unsignedBigInteger('updated_by')->nullable();
                $table->timestamps();

                $table->unique(['project_id', 'domain']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('source_category_overrides');
    }
};
