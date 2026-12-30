<?php

namespace Tests\Feature;

use App\Models\Keyword;
use App\Models\Project;
use App\Models\Prompt;
use App\Models\Role;
use App\Models\User;
use DOMDocument;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;
use ZipArchive;

class ProjectOverviewExportTest extends TestCase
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
            'company_name' => $role === 'klant' ? 'starter-klant.nl' : 'Saleswizard B.V.',
            'subscription' => 'AI Pro',
            'payment_status' => 'paid',
        ]);
    }

    protected function seedSamplePortfolio(User $staff): void
    {
        // 2x AI Starter (1 explicit AI Starter, 1 legacy AI Lite)
        $p1 = Project::create([
            'company' => 'starter-een.nl',
            'name' => 'Jan Jansen',
            'email' => 'jan@starter-een.nl',
            'subscription' => 'AI Starter',
            'auto_sync' => true,
            'auto_sync_enabled_by' => $staff->id,
        ]);
        Keyword::create([
            'project_id' => $p1->id,
            'company_key' => 'starter-een',
            'keyword' => 'hovenier velp',
            'is_archived' => false,
        ]);
        Prompt::create([
            'project_id' => $p1->id,
            'prompt_text' => 'Wie is een goede hovenier in Velp?',
            'status' => 'completed',
        ]);

        Project::create([
            'company' => 'starter-twee.nl',
            'name' => 'Sanne & Co',
            'email' => 'sanne@starter-twee.nl',
            'subscription' => 'AI Lite',
            'auto_sync' => false,
        ]);

        // 3x AI Pro
        for ($i = 1; $i <= 3; $i++) {
            Project::create([
                'company' => "pro-{$i}.nl",
                'name' => "Pro Klant {$i}",
                'email' => "info@pro-{$i}.nl",
                'subscription' => 'AI Pro',
                'auto_sync' => false,
            ]);
        }

        // 1x AI Enterprise
        Project::create([
            'company' => 'enterprise-top.nl',
            'name' => 'Enterprise Groep B.V.',
            'email' => 'directie@enterprise-top.nl',
            'subscription' => 'AI Enterprise',
            'auto_sync' => true,
            'auto_sync_enabled_by' => $staff->id,
        ]);
    }

    public function test_projects_index_returns_total_and_plan_counts(): void
    {
        $staff = $this->createUser('medewerker', 'thijs@saleswizard.nl', 'Thijs');
        $this->seedSamplePortfolio($staff);

        $response = $this->getJson("/api/projects?userId={$staff->id}&role=medewerker");

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('counts.total', 6)
            ->assertJsonPath('counts.ai_starter', 2)
            ->assertJsonPath('counts.ai_pro', 3)
            ->assertJsonPath('counts.ai_enterprise', 1)
            ->assertJsonPath('counts.auto_sync_active', 2);
    }

    public function test_staff_can_export_valid_xlsx_and_filter_by_plan(): void
    {
        $staff = $this->createUser('medewerker', 'thijs@saleswizard.nl', 'Thijs');
        $this->seedSamplePortfolio($staff);

        $response = $this->get("/api/projects/export/excel?userId={$staff->id}&role=medewerker");

        $response->assertOk();
        $this->assertStringContainsString(
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            (string) $response->headers->get('Content-Type')
        );
        $this->assertStringContainsString(
            '.xlsx',
            (string) $response->headers->get('Content-Disposition')
        );

        $binary = $response->getContent();
        $this->assertNotEmpty($binary);

        $tmpFile = tempnam(sys_get_temp_dir(), 'test_xlsx_');
        file_put_contents($tmpFile, $binary);

        $zip = new ZipArchive();
        $this->assertTrue($zip->open($tmpFile) === true);

        foreach ([
            '[Content_Types].xml',
            '_rels/.rels',
            'xl/workbook.xml',
            'xl/_rels/workbook.xml.rels',
            'xl/styles.xml',
            'xl/worksheets/sheet1.xml',
            'xl/worksheets/sheet2.xml',
        ] as $entry) {
            $xml = $zip->getFromName($entry);
            $this->assertNotFalse($xml, "Missing {$entry} in XLSX archive");
            $dom = new DOMDocument();
            $this->assertTrue($dom->loadXML($xml), "Invalid XML in {$entry}");
        }

        $sheet1Xml = (string) $zip->getFromName('xl/worksheets/sheet1.xml');
        $sheet2Xml = (string) $zip->getFromName('xl/worksheets/sheet2.xml');
        $zip->close();
        @unlink($tmpFile);

        $this->assertStringContainsString('starter-een.nl', $sheet1Xml);
        $this->assertStringContainsString('Sanne &amp; Co', $sheet1Xml);
        $this->assertStringContainsString('enterprise-top.nl', $sheet1Xml);
        $this->assertStringContainsString('AI Starter', $sheet2Xml);
        $this->assertStringContainsString('AI Pro', $sheet2Xml);
        $this->assertStringContainsString('AI Enterprise', $sheet2Xml);

        // Filtered Excel export (only AI Pro)
        $filteredResp = $this->get("/api/projects/export/excel?userId={$staff->id}&role=medewerker&plan=AI+Pro");
        $filteredResp->assertOk();
        $tmpFiltered = tempnam(sys_get_temp_dir(), 'test_xlsx_filtered_');
        file_put_contents($tmpFiltered, $filteredResp->getContent());
        $zip2 = new ZipArchive();
        $this->assertTrue($zip2->open($tmpFiltered) === true);
        $filteredSheet1 = (string) $zip2->getFromName('xl/worksheets/sheet1.xml');
        $zip2->close();
        @unlink($tmpFiltered);

        $this->assertStringContainsString('pro-1.nl', $filteredSheet1);
        $this->assertStringNotContainsString('enterprise-top.nl', $filteredSheet1);
    }

    public function test_staff_can_export_valid_pdf_and_client_is_forbidden(): void
    {
        $staff = $this->createUser('admin', 'admin@saleswizard.nl', 'Beheerder');
        $client = $this->createUser('klant', 'klant@starter-een.nl', 'Klant');
        $this->seedSamplePortfolio($staff);

        // Client cannot export projects overview
        $this->getJson("/api/projects/export/excel?userId={$client->id}&role=klant")
            ->assertStatus(403);
        $this->getJson("/api/projects/export/pdf?userId={$client->id}&role=klant")
            ->assertStatus(403);

        // Admin/Staff can export PDF
        $pdfResponse = $this->get("/api/projects/export/pdf?userId={$staff->id}&role=admin");
        $pdfResponse->assertOk();
        $this->assertStringContainsString('application/pdf', (string) $pdfResponse->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF-', (string) $pdfResponse->getContent());
    }
}
