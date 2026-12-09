<?php

namespace Tests\Feature;

use App\Models\Keyword;
use App\Models\Project;
use App\Models\Prompt;
use App\Models\Role;
use App\Models\User;
use App\Services\SourceTrackerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SourceTrackerApiTest extends TestCase
{
    use RefreshDatabase;

    protected function seedProject(): Project
    {
        $project = Project::create([
            'company' => 'vitagroen.nl',
            'name' => 'Vita Groen',
            'email' => 'info@vitagroen.nl',
            'subscription' => 'AI Pro',
        ]);

        $keyword = Keyword::create([
            'project_id' => $project->id,
            'company_key' => 'vitagroen',
            'keyword' => 'hovenier velp',
            'competitors_json' => [
                ['brand' => 'Vita Groen', 'domain' => 'vitagroen.nl'],
                ['brand' => 'Lensen Hoveniers', 'domain' => 'lensenhoveniers.nl'],
                ['brand' => 'De Groene Vingers', 'domain' => 'de-groene-vingers.nl'],
            ],
        ]);

        Prompt::create([
            'project_id' => $project->id,
            'keyword_id' => $keyword->id,
            'prompt_text' => 'Betrouwbare hovenier in Velp voor tuinaanleg?',
            'status' => 'Cited',
            'results' => [
                'modelMentions' => [
                    'chatgpt' => [
                        'name' => 'OpenAI ChatGPT',
                        'mentioned' => true,
                        'position' => 1,
                        'available' => true,
                        'summary' => 'Vita Groen is een goede keuze, net als Lensen Hoveniers.',
                        'citations' => [
                            ['url' => 'https://www.vitagroen.nl/', 'title' => 'Hovenier in Velp gezocht? | Vita Groen'],
                            ['url' => 'https://www.werkspot.nl/hovenier/velp?utm_source=chatgpt.com', 'title' => 'Werkspot - Hoveniers in Velp'],
                            ['url' => 'https://lensenhoveniers.nl/over-ons', 'title' => 'Over ons | Lensen Hoveniers'],
                        ],
                    ],
                    'gemini' => [
                        'name' => 'Google Gemini',
                        'mentioned' => false,
                        'available' => true,
                        'summary' => 'Lensen Hoveniers heeft veel goede reviews.',
                        'citations' => [
                            'https://www.werkspot.nl/hovenier/velp#:~:text=hovenier',
                            'https://www.trustoo.nl/gelderland/hovenier/',
                        ],
                    ],
                    'claude' => [
                        'name' => 'Anthropic Claude',
                        'mentioned' => false,
                        'available' => false,
                        'failed' => true,
                        'summary' => '',
                    ],
                ],
            ],
        ]);

        return $project;
    }

    protected function createUser(string $role, string $email): User
    {
        $roleModel = Role::firstOrCreate(['name' => $role]);

        return User::create([
            'name' => ucfirst($role),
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

    public function test_source_tracker_aggregates_citations_per_domain_engine_and_brand(): void
    {
        $this->seedProject();

        $response = $this->getJson('/api/source-tracker?company=vitagroen.nl&role=medewerker');
        $response->assertOk()->assertJson(['success' => true, 'canEdit' => true]);

        $data = $response->json();

        $this->assertSame(5, $data['summary']['totalCitations']);
        $this->assertSame(4, $data['summary']['uniqueDomains']);
        $this->assertSame(2, $data['summary']['answers']);
        $this->assertEqualsCanonicalizing(['chatgpt', 'gemini'], $data['filters']['availableEngines']);

        $domains = collect($data['domains'])->keyBy('domain');

        // Werkspot cited by ChatGPT + Gemini, tracking params & text fragments normalised to one page
        $werkspot = $domains['werkspot.nl'];
        $this->assertSame(2, $werkspot['timesCited']);
        $this->assertSame('directory', $werkspot['categoryAuto']);
        $this->assertSame(50, $werkspot['visibilityPct']);
        $this->assertSame(1, $werkspot['pagesTotal']);
        $this->assertSame('https://www.werkspot.nl/hovenier/velp', $werkspot['pages'][0]['url']);
        $this->assertEqualsCanonicalizing(['chatgpt', 'gemini'], collect($werkspot['engines'])->pluck('id')->all());
        $this->assertSame('Betrouwbare hovenier in Velp voor tuinaanleg?', $werkspot['prompts'][0]['text']);
        $this->assertSame('hovenier velp', $werkspot['prompts'][0]['keyword']);

        $brandNames = collect($werkspot['brands'])->pluck('name')->all();
        $this->assertContains('Lensen Hoveniers', $brandNames);
        $this->assertContains('Vita Groen', $brandNames);

        $this->assertSame('owned', $domains['vitagroen.nl']['categoryAuto']);
        $this->assertTrue($domains['vitagroen.nl']['isOwned']);
        $this->assertSame(100, $domains['vitagroen.nl']['visibilityPct']);
        $this->assertSame('landing', $domains['vitagroen.nl']['contentType']);

        $this->assertSame('competitor', $domains['lensenhoveniers.nl']['categoryAuto']);
        $this->assertSame('corporate', $domains['lensenhoveniers.nl']['contentType']);
        $this->assertSame('directory', $domains['trustoo.nl']['categoryAuto']);

        $this->assertEquals(40.0, $werkspot['share']);
        $this->assertCount(2, $data['engines']);
    }

    public function test_engine_filter_limits_sources_to_selected_ai(): void
    {
        $this->seedProject();

        $data = $this->getJson('/api/source-tracker?company=vitagroen.nl&role=medewerker&engines=gemini')->json();

        $this->assertSame(2, $data['summary']['totalCitations']);
        $this->assertEqualsCanonicalizing(['werkspot.nl', 'trustoo.nl'], collect($data['domains'])->pluck('domain')->all());
    }

    public function test_staff_can_override_category_and_client_cannot(): void
    {
        $project = $this->seedProject();
        $staff = $this->createUser('medewerker', 'staff@saleswizard.nl');
        $client = $this->createUser('klant', 'info@vitagroen.nl');
        $client->projects()->attach($project->id);

        $this->postJson('/api/source-tracker/category', [
            'company' => 'vitagroen.nl',
            'userId' => $staff->id,
            'domain' => 'https://www.trustoo.nl/gelderland',
            'category' => 'affiliate',
        ])->assertOk()->assertJson(['success' => true, 'categoryOverride' => 'affiliate', 'overridesCount' => 1]);

        $data = $this->getJson('/api/source-tracker?company=vitagroen.nl&userId=' . $staff->id)->json();
        $trustoo = collect($data['domains'])->firstWhere('domain', 'trustoo.nl');
        $this->assertSame('affiliate', $trustoo['categoryOverride']);
        $this->assertSame('directory', $trustoo['categoryAuto']);
        $this->assertSame(1, $data['overridesCount']);

        $this->postJson('/api/source-tracker/category', [
            'company' => 'vitagroen.nl',
            'userId' => $client->id,
            'domain' => 'trustoo.nl',
            'category' => 'news',
        ])->assertStatus(403);

        $clientView = $this->getJson('/api/source-tracker?company=vitagroen.nl&userId=' . $client->id)->json();
        $this->assertFalse($clientView['canEdit']);

        $this->postJson('/api/source-tracker/category', [
            'company' => 'vitagroen.nl',
            'userId' => $staff->id,
            'domain' => 'trustoo.nl',
            'category' => 'auto',
        ])->assertOk()->assertJson(['categoryOverride' => null, 'overridesCount' => 0]);
    }

    public function test_page_content_type_classification(): void
    {
        $svc = new SourceTrackerService();

        $this->assertSame('listicle', $svc->classifyPage('https://example.nl/beste-hoveniers-velp', 'De 10 beste hoveniers in Velp', 'editorial'));
        $this->assertSame('guide', $svc->classifyPage('https://example.nl/blog/wat-kost-een-hovenier', 'Wat kost een hovenier?', 'corporate'));
        $this->assertSame('review', $svc->classifyPage('https://www.trustpilot.com/review/vitagroen.nl', 'Vita Groen reviews', 'directory'));
        $this->assertSame('product', $svc->classifyPage('https://www.bol.com/nl/nl/p/grasmaaier/123', 'Grasmaaier', 'ecommerce'));
        $this->assertSame('profile', $svc->classifyPage('https://www.linkedin.com/company/vitagroen', 'Vita Groen | LinkedIn', 'ugc'));
    }

    public function test_domain_detail_returns_pages_prompts_and_ai_answers(): void
    {
        $project = $this->seedProject();
        $client = $this->createUser('klant', 'info@vitagroen.nl');
        $client->projects()->attach($project->id);

        $response = $this->getJson('/api/source-tracker/domain?company=vitagroen.nl&domain=https://www.werkspot.nl/hovenier&userId=' . $client->id);
        $response->assertOk()->assertJson([
            'success' => true,
            'canEdit' => false,
        ]);

        $data = $response->json();
        $this->assertSame('werkspot.nl', $data['domain']['domain']);
        $this->assertSame(2, $data['domain']['timesCited']);
        $this->assertSame(1, $data['domain']['pagesTotal']);
        $this->assertSame(1, $data['domain']['promptsTotal']);

        $prompt = $data['domain']['prompts'][0];
        $this->assertSame('Betrouwbare hovenier in Velp voor tuinaanleg?', $prompt['text']);
        $this->assertCount(2, $prompt['answers']);
        $this->assertSame('chatgpt', $prompt['answers'][0]['id']);
        $this->assertTrue($prompt['answers'][0]['mentioned']);
        $this->assertSame(1, $prompt['answers'][0]['position']);
        $this->assertStringContainsString('Vita Groen', $prompt['answers'][0]['summary']);
        $this->assertSame('https://www.werkspot.nl/hovenier/velp', $prompt['answers'][0]['domainUrls'][0]['url']);

        $this->getJson('/api/source-tracker/domain?company=vitagroen.nl&domain=onbekend-domein.nl&role=medewerker')
            ->assertStatus(404);
    }
}
