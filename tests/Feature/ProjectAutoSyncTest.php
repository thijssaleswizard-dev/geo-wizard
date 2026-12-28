<?php

namespace Tests\Feature;

use App\Jobs\ProcessKeywordCompetitorsJob;
use App\Jobs\ProcessPromptJob;
use App\Models\Keyword;
use App\Models\Project;
use App\Models\Prompt;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProjectAutoSyncTest extends TestCase
{
    use RefreshDatabase;

    protected function createUser(string $role, string $email, ?string $name = null): User
    {
        $roleModel = Role::firstOrCreate(['name' => $role]);

        return User::create([
            'name' => $name ?? ucfirst($role),
            'email' => $email,
            'email_verified_at' => now(),
            'password' => Hash::make('secret123'),
            'role_id' => $roleModel->id,
            'role' => $role,
            'company_name' => $role === 'klant' ? 'vitagroen.nl' : 'Saleswizard B.V.',
            'subscription' => 'AI Pro',
            'payment_status' => 'paid',
        ]);
    }

    public function test_staff_can_toggle_and_update_project_auto_sync_and_client_cannot(): void
    {
        $staff = $this->createUser('medewerker', 'staff@saleswizard.nl');
        $client = $this->createUser('klant', 'klant@vitagroen.nl');

        $project = Project::create([
            'company' => 'vitagroen.nl',
            'name' => 'Vita Groen',
            'email' => 'klant@vitagroen.nl',
            'subscription' => 'AI Pro',
            'auto_sync' => false,
        ]);

        // Client cannot toggle auto_sync
        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => true,
            'userId' => $client->id,
            'role' => 'klant',
        ])->assertStatus(403);

        // Staff toggles auto_sync ON via quick switch endpoint
        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => true,
            'userId' => $staff->id,
        ])->assertOk()->assertJson([
            'success' => true,
            'client' => [
                'id' => $project->id,
                'auto_sync' => true,
            ],
        ]);

        $this->assertTrue($project->fresh()->auto_sync);

        // Staff updates project via full edit page endpoint (PUT) and disables auto_sync
        $this->putJson("/api/projects/{$project->id}", [
            'company' => 'vitagroen.nl',
            'name' => 'Vita Groen Velp',
            'email' => 'klant@vitagroen.nl',
            'subscription' => 'AI Enterprise',
            'auto_sync' => false,
            'userId' => $staff->id,
        ])->assertOk()->assertJson([
            'success' => true,
            'client' => [
                'name' => 'Vita Groen Velp',
                'subscription' => 'AI Enterprise',
                'auto_sync' => false,
            ],
        ]);

        $this->assertFalse($project->fresh()->auto_sync);
    }

    public function test_only_enabling_user_or_admin_can_disable_auto_sync(): void
    {
        $staffOwner = $this->createUser('medewerker', 'thijs@saleswizard.nl', 'Thijs');
        $otherStaff = $this->createUser('medewerker', 'collega@saleswizard.nl', 'Collega');
        $admin = $this->createUser('admin', 'admin@saleswizard.nl', 'Beheerder');

        $project = Project::create([
            'company' => 'vitagroen.nl',
            'name' => 'Vita Groen',
            'email' => 'klant@vitagroen.nl',
            'subscription' => 'AI Pro',
            'auto_sync' => false,
        ]);

        // 1. staffOwner turns auto_sync ON
        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => true,
            'userId' => $staffOwner->id,
        ])->assertOk()->assertJson([
            'success' => true,
            'client' => [
                'auto_sync' => true,
                'auto_sync_enabled_by' => $staffOwner->id,
                'auto_sync_enabled_by_name' => 'Thijs',
                'can_disable_auto_sync' => true,
            ],
        ]);

        // Project list shows can_disable_auto_sync = false for otherStaff, true for admin
        $this->getJson("/api/projects?userId={$otherStaff->id}&role=medewerker")
            ->assertOk()
            ->assertJsonPath('clients.0.can_disable_auto_sync', false);

        $this->getJson("/api/projects?userId={$admin->id}&role=admin")
            ->assertOk()
            ->assertJsonPath('clients.0.can_disable_auto_sync', true);

        // 2. otherStaff CANNOT turn auto_sync OFF via quick toggle
        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => false,
            'userId' => $otherStaff->id,
        ])->assertStatus(403);
        $this->assertTrue($project->fresh()->auto_sync);

        // 3. otherStaff CANNOT turn auto_sync OFF via full edit page PUT
        $this->putJson("/api/projects/{$project->id}", [
            'company' => 'vitagroen.nl',
            'name' => 'Vita Groen',
            'email' => 'klant@vitagroen.nl',
            'subscription' => 'AI Pro',
            'auto_sync' => false,
            'userId' => $otherStaff->id,
        ])->assertStatus(403);
        $this->assertTrue($project->fresh()->auto_sync);

        // 4. otherStaff CAN still edit other project fields as long as auto_sync remains true, preserving original owner
        $this->putJson("/api/projects/{$project->id}", [
            'company' => 'vitagroen.nl',
            'name' => 'Vita Groen B.V.',
            'email' => 'klant@vitagroen.nl',
            'subscription' => 'AI Enterprise',
            'auto_sync' => true,
            'userId' => $otherStaff->id,
        ])->assertOk();
        $this->assertEquals($staffOwner->id, $project->fresh()->auto_sync_enabled_by);

        // 5. staffOwner CAN turn auto_sync OFF
        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => false,
            'userId' => $staffOwner->id,
        ])->assertOk();
        $this->assertFalse($project->fresh()->auto_sync);
        $this->assertNull($project->fresh()->auto_sync_enabled_by);

        // 6. Re-enable as staffOwner -> admin (Beheerder) CAN also turn auto_sync OFF
        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => true,
            'userId' => $staffOwner->id,
        ])->assertOk();
        $this->assertTrue($project->fresh()->auto_sync);

        $this->patchJson("/api/projects/{$project->id}/auto-sync", [
            'auto_sync' => false,
            'userId' => $admin->id,
        ])->assertOk();
        $this->assertFalse($project->fresh()->auto_sync);
        $this->assertNull($project->fresh()->auto_sync_enabled_by);
    }

    public function test_weekly_auto_sync_command_only_scrapes_enabled_projects_once_per_week(): void
    {
        Bus::fake([ProcessPromptJob::class, ProcessKeywordCompetitorsJob::class]);

        // 1. Project with auto_sync OFF (last scanned 10 days ago -> must NOT be scraped)
        $disabledProject = Project::create([
            'company' => 'disabled.nl',
            'name' => 'Disabled',
            'email' => 'info@disabled.nl',
            'subscription' => 'AI Pro',
            'auto_sync' => false,
        ]);
        $disabledPrompt = Prompt::create([
            'project_id' => $disabledProject->id,
            'prompt_text' => 'Prompt disabled project',
            'status' => 'completed',
            'results' => ['totalMentions' => 1],
        ]);
        Prompt::where('id', $disabledPrompt->id)->update(['updated_at' => now()->subDays(10)]);

        // 2. Project with auto_sync ON, but scanned 3 days ago -> must NOT be scraped yet
        $recentProject = Project::create([
            'company' => 'recent.nl',
            'name' => 'Recent',
            'email' => 'info@recent.nl',
            'subscription' => 'AI Pro',
            'auto_sync' => true,
        ]);
        $recentPrompt = Prompt::create([
            'project_id' => $recentProject->id,
            'prompt_text' => 'Prompt recent project',
            'status' => 'completed',
            'results' => ['totalMentions' => 1],
        ]);
        Prompt::where('id', $recentPrompt->id)->update(['updated_at' => now()->subDays(3)]);

        // 3. Project with auto_sync ON and last scanned 8 days ago -> MUST be scraped!
        $dueProject = Project::create([
            'company' => 'due.nl',
            'name' => 'Due',
            'email' => 'info@due.nl',
            'subscription' => 'AI Pro',
            'auto_sync' => true,
        ]);
        $activeKw = Keyword::create([
            'project_id' => $dueProject->id,
            'company_key' => 'due',
            'keyword' => 'hovenier arnhem',
            'is_archived' => false,
        ]);
        $archivedKw = Keyword::create([
            'project_id' => $dueProject->id,
            'company_key' => 'due',
            'keyword' => 'oud zoekwoord',
            'is_archived' => true,
        ]);
        $duePrompt = Prompt::create([
            'project_id' => $dueProject->id,
            'keyword_id' => $activeKw->id,
            'prompt_text' => 'Beste hovenier in Arnhem?',
            'status' => 'completed',
            'results' => ['totalMentions' => 1],
        ]);
        $archivedPrompt = Prompt::create([
            'project_id' => $dueProject->id,
            'keyword_id' => $archivedKw->id,
            'prompt_text' => 'Gearchiveerde prompt',
            'status' => 'completed',
            'results' => ['totalMentions' => 0],
        ]);
        Prompt::whereIn('id', [$duePrompt->id, $archivedPrompt->id])->update(['updated_at' => now()->subDays(8)]);

        $this->artisan('geo:auto-sync')->assertExitCode(0);

        // Only the active prompt & active keyword of dueProject should be dispatched
        Bus::assertDispatched(ProcessPromptJob::class, 1);
        Bus::assertDispatched(ProcessPromptJob::class, fn (ProcessPromptJob $job) => $job->promptId === $duePrompt->id);
        Bus::assertDispatched(ProcessKeywordCompetitorsJob::class, 1);
        Bus::assertDispatched(ProcessKeywordCompetitorsJob::class, fn (ProcessKeywordCompetitorsJob $job) => $job->keywordId === $activeKw->id);

        $this->assertNotNull($dueProject->fresh()->last_auto_synced_at);

        // Simulate prompt finishing right after the sync; running geo:auto-sync again within 7 days must NOT re-dispatch
        Prompt::where('id', $duePrompt->id)->update(['status' => 'completed', 'updated_at' => now()]);
        $this->artisan('geo:auto-sync')->assertExitCode(0);
        Bus::assertDispatched(ProcessPromptJob::class, 1);
    }
}
