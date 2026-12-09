<?php

namespace App\Services;

use App\Models\Keyword;
use App\Models\Project;
use App\Models\Prompt;
use App\Models\SourceCategoryOverride;
use Illuminate\Support\Facades\Schema;

/**
 * Aggregates every citation (source URL) returned by the live AI engines for a project
 * into an explainable "source tracker": which domains/pages are cited, by which AI engine,
 * for which prompts, which brands appear next to them and how visible the client is there.
 */
class SourceTrackerService
{
    public const ENGINES = [
        'chatgpt' => 'ChatGPT',
        'gemini' => 'Gemini',
        'aioverviews' => 'AI Overviews',
        'aimode' => 'AI Mode',
        'perplexity' => 'Perplexity',
        'claude' => 'Claude',
        'copilot' => 'Copilot',
        'meta' => 'Meta AI',
    ];

    public const CATEGORIES = [
        'directory' => ['label' => 'Gidsen & reviewplatformen', 'color' => '#5B8C2A'],
        'corporate' => ['label' => 'Bedrijfswebsites', 'color' => '#2F80ED'],
        'competitor' => ['label' => 'Concurrenten', 'color' => '#D64545'],
        'owned' => ['label' => 'Eigen website', 'color' => '#12805C'],
        'ecommerce' => ['label' => 'Webshops', 'color' => '#0EA5E9'],
        'editorial' => ['label' => 'Redactioneel & niche', 'color' => '#7C5CDB'],
        'affiliate' => ['label' => 'Vergelijkers & affiliates', 'color' => '#E08A1E'],
        'ugc' => ['label' => 'Social media & UGC', 'color' => '#E05297'],
        'forum' => ['label' => 'Forums & vraagplatformen', 'color' => '#B7791F'],
        'government' => ['label' => 'Overheid & instellingen', 'color' => '#475569'],
        'news' => ['label' => 'Nieuws', 'color' => '#3B5BDB'],
        'other' => ['label' => 'Overig', 'color' => '#9CA3AF'],
    ];

    public const CONTENT_TYPES = [
        'landing' => ['label' => 'Landingspagina', 'color' => '#2F80ED'],
        'listicle' => ['label' => 'Lijst / vergelijking', 'color' => '#D64545'],
        'product' => ['label' => 'Productpagina', 'color' => '#12A594'],
        'guide' => ['label' => 'Gids / artikel', 'color' => '#E08A1E'],
        'corporate' => ['label' => 'Bedrijfsinformatie', 'color' => '#5B8C2A'],
        'profile' => ['label' => 'Bedrijfsprofiel', 'color' => '#7C5CDB'],
        'review' => ['label' => 'Reviews', 'color' => '#E05297'],
        'other' => ['label' => 'Overig', 'color' => '#9CA3AF'],
    ];

    protected const DIRECTORY_HINTS = [
        'werkspot', 'trustoo', 'trustpilot', 'kiyoh', 'klantenvertellen', 'feedbackcompany', 'yelp',
        'tripadvisor', 'telefoongids', 'goudengids', 'openingstijden', 'bedrijvenpagina', 'cylex',
        'hotfrog', 'opendi', 'infobel', 'yellowpages', 'zoofy', 'solvari', 'offerte', 'homedeal',
        'vakman', 'vakmensen', 'casius', 'bark.com', 'kaart', 'gids', 'directory', 'qassa',
        'reviews', 'ervaringen', 'beoordeling', 'inderbuurt', 'houzz', 'treatwell', 'zorgkaart',
        'thuisbezorgd', 'bedrijvengids', 'maps.', 'g.page', 'business.site',
    ];

    protected const UGC_HINTS = [
        'facebook.', 'instagram.', 'linkedin.', 'youtube.', 'youtu.be', 'tiktok.', 'pinterest.',
        'twitter.', 'x.com', 'threads.net', 'medium.com', 'tumblr.', 'snapchat.', 'flickr.',
    ];

    protected const FORUM_HINTS = [
        'reddit.', 'quora.', 'forum', 'community.', 'goeievraag', 'stackexchange', 'stackoverflow',
        'viva.nl', 'gathering.tweakers', 'vraagenantwoord',
    ];

    protected const GOVERNMENT_HINTS = [
        'rijksoverheid', 'overheid.nl', 'gemeente', 'kvk.nl', 'rvo.nl', 'belastingdienst', 'cbs.nl',
        'rivm', 'duurzaamloket', 'milieucentraal', 'wur.nl', 'uu.nl', 'tudelft', 'universiteit',
        'hogeschool', 'europa.eu', 'provincie', 'waterschap', 'politie.nl', 'acm.nl', 'autoriteit',
        'nvwa', 'uwv.nl', 'svb.nl', 'zorginstituut',
    ];

    protected const NEWS_HINTS = [
        'nos.nl', 'nu.nl', 'ad.nl', 'telegraaf', 'volkskrant', 'nrc.nl', 'trouw.nl', 'parool',
        'rtl.nl', 'rtlnieuws', 'gelderlander', 'destentor', 'tubantia', 'bndestem', 'pzc.nl',
        'ed.nl', 'omroep', 'nieuws', 'dvhn', 'lc.nl', 'bbc.', 'cnn.', 'nytimes', 'theguardian',
        'reuters', 'fd.nl', 'businessinsider', 'emerce', 'sprout.nl', 'indebuurt', 'rtvoost',
        'nhnieuws', 'at5.nl', 'hartvannederland', 'metronieuws', 'bnr.nl',
    ];

    protected const ECOMMERCE_HINTS = [
        'bol.com', 'amazon.', 'coolblue', 'marktplaats', 'praxis.nl', 'gamma.nl', 'hornbach', 'karwei',
        'intratuin', 'ikea.', 'action.com', 'mediamarkt', 'wehkamp', 'fonq', 'zalando', 'blokker',
        'hema.nl', 'etsy.', 'aliexpress', 'ebay.', 'tuinland', 'welkoop', 'groenrijk', 'webshop',
        'webwinkel', 'shop.', '-shop', 'shop.nl', 'store.',
    ];

    protected const AFFILIATE_HINTS = [
        'kieskeurig', 'vergelijk.nl', 'independer', 'pricewise', 'beslist.nl', 'pricerunner', 'idealo',
        'bestekoop', 'besteproduct', 'topbeoordeeld', 'tweakers.net', 'vergelijken', 'vergelijker',
        'besteadvies', 'testberichten',
    ];

    protected const EDITORIAL_HINTS = [
        'blog', 'magazine', 'tijdschrift', 'wikipedia.', 'wikihow', 'consumentenbond', 'vtwonen',
        'ariadne', 'libelle', 'margriet', 'tuinieren', 'eigenhuis', 'homify', 'wonen.nl',
        'kennisbank', 'ikhebeenvraag', 'encyclo', 'mens-en-gezondheid',
    ];

    protected const OTHER_HINTS = [
        'google.', 'bing.', 'apple.', 'microsoft.', 'openai.', 'perplexity.ai', 'chatgpt.', 'anthropic.',
        'duckduckgo.', 'yahoo.',
    ];

    protected const GENERIC_BRAND_ROOTS = [
        'google', 'youtube', 'facebook', 'instagram', 'linkedin', 'wikipedia', 'bing', 'apple',
        'microsoft', 'openai', 'perplexity', 'chatgpt', 'reddit', 'twitter', 'tiktok', 'pinterest',
    ];

    public static function normalizeDomain(?string $urlOrDomain): string
    {
        $raw = strtolower(trim((string) $urlOrDomain));
        if ($raw === '') {
            return '';
        }
        if (!str_contains($raw, '://')) {
            $raw = 'https://' . ltrim($raw, '/');
        }
        $host = (string) (parse_url($raw, PHP_URL_HOST) ?: '');
        $host = preg_replace('/^(www\d*|m|mobile)\./', '', $host);

        return trim((string) $host, '.');
    }

    public static function rootLabel(string $host): string
    {
        $withoutTld = preg_replace('/\.(co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2,10})$/i', '', strtolower($host));
        $parts = array_values(array_filter(explode('.', (string) $withoutTld), fn($p) => $p !== ''));
        $sld = !empty($parts) ? end($parts) : (string) $withoutTld;

        return (string) preg_replace('/[^a-z0-9]/', '', (string) $sld);
    }

    public static function normalizeUrl(string $url): string
    {
        $url = trim($url);
        if ($url === '') {
            return '';
        }
        // Drop fragments (incl. Google #:~:text= highlights) and tracking parameters
        $url = preg_replace('/#.*$/', '', $url);
        $url = preg_replace('/([?&])(utm_[a-z_]+|gclid|fbclid|srsltid|ref)=[^&]*/i', '$1', (string) $url);
        $url = preg_replace('/[?&]+$/', '', (string) $url);
        $url = str_replace(['?&', '&&'], ['?', '&'], (string) $url);

        return rtrim((string) $url, '/');
    }

    protected static function hostMatches(string $host, array $hints): bool
    {
        foreach ($hints as $hint) {
            if (str_contains($host, $hint)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Automatically classify a cited domain into a source category.
     */
    public function classifyDomain(string $host, string $titlesText, bool $isOwned, array $competitorRoots): string
    {
        if ($isOwned) {
            return 'owned';
        }

        $titles = strtolower($titlesText);

        if (str_ends_with($host, '.gov') || str_contains($host, '.gov.') || str_ends_with($host, '.edu') || self::hostMatches($host, self::GOVERNMENT_HINTS)) {
            return 'government';
        }
        if (self::hostMatches($host, self::UGC_HINTS)) {
            return 'ugc';
        }
        if (self::hostMatches($host, self::FORUM_HINTS)) {
            return 'forum';
        }
        if (str_starts_with($host, 'maps.') || (str_contains($host, 'google.') && str_contains($titles, 'maps'))) {
            return 'directory';
        }
        if (self::hostMatches($host, self::OTHER_HINTS)) {
            return 'other';
        }
        if (self::hostMatches($host, self::NEWS_HINTS)) {
            return 'news';
        }
        if (self::hostMatches($host, self::AFFILIATE_HINTS)) {
            return 'affiliate';
        }
        if (self::hostMatches($host, self::DIRECTORY_HINTS)) {
            return 'directory';
        }
        if (self::hostMatches($host, self::ECOMMERCE_HINTS)) {
            return 'ecommerce';
        }
        if (self::hostMatches($host, self::EDITORIAL_HINTS)) {
            return 'editorial';
        }
        if (in_array(self::rootLabel($host), $competitorRoots, true)) {
            return 'competitor';
        }
        // Title hints for platforms that list many businesses (e.g. "vergelijk 6.583 hoveniers in de buurt")
        if (preg_match('/in de buurt|vergelijk\s+[\d.]+|bij jou in de buurt|alle [a-z]+ (in|op)|offertes? (aanvragen|vergelijken)/u', $titles)) {
            return 'directory';
        }

        return 'corporate';
    }

    /**
     * Classify an individual cited page (URL) into a content type.
     */
    public function classifyPage(string $url, ?string $title, string $category): string
    {
        $path = strtolower(trim((string) (parse_url($url, PHP_URL_PATH) ?: ''), '/'));
        $query = strtolower((string) (parse_url($url, PHP_URL_QUERY) ?: ''));
        $titleLower = strtolower((string) $title);
        $text = str_replace(['-', '_', '/'], ' ', $path) . ' ' . $titleLower;
        $depth = $path === '' ? 0 : count(array_filter(explode('/', $path), fn($s) => $s !== ''));

        if (preg_match('/\b(review|reviews|ervaring|ervaringen|recensie|recensies|beoordeling|beoordelingen|testimonial)/u', $text)) {
            return 'review';
        }
        if ($depth === 0 && $query === '') {
            return $category === 'directory' && preg_match('/\b(beste|vergelijk|top)\b/u', $titleLower) ? 'listicle' : 'landing';
        }
        if (preg_match('#(^|/)(product|producten|products|p|shop|winkel|artikel-detail|sku)(/|$)#', $path)
            || ($category === 'ecommerce' && $depth >= 2)) {
            return 'product';
        }
        if (in_array($category, ['ugc'], true)) {
            return preg_match('#(posts?|watch|status|reel|p)/#', $path . '/') ? 'guide' : 'profile';
        }
        if (preg_match('#(^|/)(profiel|profile|bedrijf|company|companies|vakman|pro|biz|places|place|in|b|vestiging|locatie)(/|$)#', $path)) {
            return 'profile';
        }
        if (preg_match('/\b(beste|top\s?\d+|top|vergelijk|vergelijking|overzicht|lijst|ranking|vs)\b|\b\d+\s+(beste|tips|manieren|redenen|ideeen|ideeën|hoveniers|bedrijven)/u', $text)) {
            return 'listicle';
        }
        if ($category === 'directory') {
            return $depth >= 3 ? 'profile' : 'listicle';
        }
        if (preg_match('/\b(hoe|how|tips|gids|guide|handleiding|stappenplan|uitleg|wat is|wat kost|kosten|prijzen|prijs|blog|kennisbank|advies|nieuws|artikel|artikelen|vraag|faq|veelgestelde)\b/u', $text)) {
            return 'guide';
        }
        if (preg_match('/\b(over ons|about|contact|team|vacature|vacatures|werkwijze|wie zijn wij|onze aanpak|missie)\b/u', $text)) {
            return 'corporate';
        }
        if ($depth <= 2) {
            return 'landing';
        }

        return 'other';
    }

    /**
     * Build the full aggregated source tracker payload for a project.
     *
     * @param array{period?:string, engines?:array, keyword_id?:int|null} $options
     */
    public function build(Project $project, array $options = []): array
    {
        $period = (string) ($options['period'] ?? 'all');
        $engineFilter = array_values(array_filter((array) ($options['engines'] ?? []), fn($e) => isset(self::ENGINES[$e])));
        $keywordFilter = !empty($options['keyword_id']) ? (int) $options['keyword_id'] : null;

        $ownedHost = self::normalizeDomain(str_contains((string) $project->company, '.')
            ? $project->company
            : AiEngineService::cleanBrandKey($project->company) . '.nl');
        $brandDisplayName = ucwords(str_replace(['-', '_'], ' ', AiEngineService::cleanBrandKey($project->company)));

        // 1. Known brands (target + competitors from all active keywords)
        $keywords = Keyword::where('project_id', $project->id)->get();
        $activeKeywordIds = [];
        $keywordList = [];
        $knownBrands = [];
        $competitorRoots = [];

        foreach ($keywords as $kw) {
            if (!empty($kw->is_archived)) {
                continue;
            }
            $activeKeywordIds[] = (int) $kw->id;
            $keywordList[] = ['id' => (int) $kw->id, 'text' => (string) $kw->keyword];

            $comps = is_array($kw->competitors_json) ? $kw->competitors_json : json_decode((string) $kw->competitors_json, true);
            foreach ((is_array($comps) ? $comps : []) as $comp) {
                $cDomain = self::normalizeDomain((string) ($comp['domain'] ?? ''));
                $cName = trim((string) ($comp['brand'] ?? ''));
                if ($cDomain === '' && $cName === '') {
                    continue;
                }
                $root = $cDomain !== '' ? self::rootLabel($cDomain) : preg_replace('/[^a-z0-9]/', '', strtolower($cName));
                if ($root === '' || in_array($root, self::GENERIC_BRAND_ROOTS, true)) {
                    continue;
                }
                $isSelf = $cDomain !== ''
                    ? AiEngineService::isSelfDomain($cDomain, $project->company)
                    : AiEngineService::isSelfBrandName($cName, $project->company);
                if ($isSelf) {
                    if ($cName !== '') {
                        $brandDisplayName = $cName;
                    }
                    continue;
                }
                if (!isset($knownBrands[$root])) {
                    $knownBrands[$root] = [
                        'key' => $root,
                        'name' => $cName !== '' ? $cName : ucfirst($root),
                        'domain' => $cDomain !== '' ? $cDomain : "{$root}.nl",
                        'isSelf' => false,
                        'nameLower' => strtolower($cName),
                    ];
                }
                $competitorRoots[] = $root;
            }
        }
        $competitorRoots = array_values(array_unique($competitorRoots));
        $ownedRoot = self::rootLabel($ownedHost);
        $targetBrand = [
            'key' => $ownedRoot,
            'name' => $brandDisplayName ?: $project->company,
            'domain' => $ownedHost,
            'isSelf' => true,
        ];

        // 2. Load measured prompts within scope
        $promptQuery = Prompt::where('project_id', $project->id)->whereNotNull('results');
        if ($keywordFilter) {
            $promptQuery->where('keyword_id', $keywordFilter);
        }
        $periodDays = ['7d' => 7, '30d' => 30, '90d' => 90][$period] ?? null;
        if ($periodDays) {
            $promptQuery->where('updated_at', '>=', now()->subDays($periodDays));
        }
        $prompts = $promptQuery->get();

        $keywordTextById = collect($keywordList)->pluck('text', 'id')->all();

        $domains = [];
        $engineStats = [];
        $totalCitations = 0;
        $totalAnswers = 0;
        $answersWithCitations = 0;
        $promptsMeasured = 0;
        $lastScan = null;
        $availableEngines = [];

        foreach ($prompts as $p) {
            // Skip prompts that belong to archived keywords
            if ($p->keyword_id && !in_array((int) $p->keyword_id, $activeKeywordIds, true)) {
                continue;
            }
            $res = is_array($p->results) ? $p->results : json_decode((string) $p->results, true);
            if (!is_array($res) || empty($res['modelMentions']) || !is_array($res['modelMentions'])) {
                continue;
            }

            $promptMeasured = false;
            $promptLevelCitations = is_array($res['citations'] ?? null) ? $res['citations'] : (is_array($res['sources'] ?? null) ? $res['sources'] : []);

            foreach ($res['modelMentions'] as $engKey => $entry) {
                if (!is_array($entry) || !isset(self::ENGINES[$engKey]) || AiEngineService::isSimulatedOrFailedModel($entry)) {
                    continue;
                }
                $availableEngines[$engKey] = true;
                if (!empty($engineFilter) && !in_array($engKey, $engineFilter, true)) {
                    continue;
                }

                $promptMeasured = true;
                $totalAnswers++;
                $mentioned = !empty($entry['mentioned']);

                if (!isset($engineStats[$engKey])) {
                    $engineStats[$engKey] = ['answers' => 0, 'mentioned' => 0, 'citations' => 0, 'domains' => []];
                }
                $engineStats[$engKey]['answers']++;
                if ($mentioned) {
                    $engineStats[$engKey]['mentioned']++;
                }

                // Collect this answer's citations (per-engine rich citations first, prompt-level fallback)
                $answerCitations = [];
                foreach ((is_array($entry['citations'] ?? null) ? $entry['citations'] : []) as $c) {
                    $u = is_string($c) ? $c : (is_array($c) ? (string) ($c['url'] ?? '') : '');
                    $t = is_array($c) ? (string) ($c['title'] ?? '') : '';
                    $this->pushCitation($answerCitations, $u, $t);
                }
                if (empty($answerCitations)) {
                    foreach ($promptLevelCitations as $c) {
                        if (!is_array($c)) {
                            continue;
                        }
                        $citedBy = is_array($c['cited_by'] ?? null) ? $c['cited_by'] : (json_decode((string) ($c['cited_by'] ?? '[]'), true) ?: []);
                        if (in_array($engKey, $citedBy, true)) {
                            $this->pushCitation($answerCitations, (string) ($c['url'] ?? ''), (string) ($c['title'] ?? ''));
                        }
                    }
                }
                if (empty($answerCitations)) {
                    continue;
                }
                $answersWithCitations++;

                // Which known brands appear in this answer?
                $answerText = strtolower(strip_tags((string) ($entry['summary'] ?? '')));
                $answerCompact = preg_replace('/[^a-z0-9]/', '', $answerText);
                $brandsInAnswer = [];
                if ($mentioned) {
                    $brandsInAnswer[] = $targetBrand['key'];
                }
                if ($answerText !== '') {
                    foreach ($knownBrands as $root => $kb) {
                        $nameHit = strlen($kb['nameLower']) >= 4 && str_contains($answerText, $kb['nameLower']);
                        $rootHit = strlen($root) >= 5 && str_contains((string) $answerCompact, $root);
                        if ($nameHit || $rootHit) {
                            $brandsInAnswer[] = $root;
                        }
                    }
                }

                $answerKey = $p->id . '|' . $engKey;
                foreach ($answerCitations as $url => $title) {
                    $host = self::normalizeDomain($url);
                    if ($host === '' || strlen($host) <= 3) {
                        continue;
                    }

                    $totalCitations++;
                    $engineStats[$engKey]['citations']++;
                    $engineStats[$engKey]['domains'][$host] = ($engineStats[$engKey]['domains'][$host] ?? 0) + 1;

                    if (!isset($domains[$host])) {
                        $domains[$host] = [
                            'domain' => $host,
                            'citations' => 0,
                            'answers' => [],
                            'engines' => [],
                            'pages' => [],
                            'prompts' => [],
                            'brands' => [],
                        ];
                    }
                    $d = &$domains[$host];
                    $d['citations']++;
                    $d['answers'][$answerKey] = $mentioned;
                    $d['engines'][$engKey] = ($d['engines'][$engKey] ?? 0) + 1;

                    if (!isset($d['pages'][$url])) {
                        $d['pages'][$url] = ['url' => $url, 'title' => '', 'count' => 0, 'engines' => []];
                    }
                    $d['pages'][$url]['count']++;
                    $d['pages'][$url]['engines'][$engKey] = true;
                    if ($title !== '' && $d['pages'][$url]['title'] === '') {
                        $d['pages'][$url]['title'] = $title;
                    }

                    if (!isset($d['prompts'][$p->id])) {
                        $d['prompts'][$p->id] = [
                            'id' => (int) $p->id,
                            'text' => (string) $p->prompt_text,
                            'keyword' => $p->keyword_id ? ($keywordTextById[(int) $p->keyword_id] ?? null) : null,
                            'engines' => [],
                            'mentionedEngines' => [],
                        ];
                    }
                    $d['prompts'][$p->id]['engines'][$engKey] = true;
                    if ($mentioned) {
                        $d['prompts'][$p->id]['mentionedEngines'][$engKey] = true;
                    }

                    foreach (array_unique($brandsInAnswer) as $bKey) {
                        $d['brands'][$bKey] = ($d['brands'][$bKey] ?? 0) + 1;
                    }
                    unset($d);
                }
            }

            if ($promptMeasured) {
                $promptsMeasured++;
                if ($p->updated_at && (!$lastScan || $p->updated_at->gt($lastScan))) {
                    $lastScan = $p->updated_at;
                }
            }
        }

        // 3. Category overrides
        $overrides = [];
        if (Schema::hasTable('source_category_overrides')) {
            $overrides = SourceCategoryOverride::where('project_id', $project->id)
                ->pluck('category', 'domain')
                ->all();
        }

        // 4. Shape domain output
        $brandLookup = $knownBrands;
        $brandLookup[$targetBrand['key']] = $targetBrand;
        $allPages = [];
        $domainRows = [];
        $uniquePages = 0;

        foreach ($domains as $host => $d) {
            $pages = array_values($d['pages']);
            usort($pages, fn($a, $b) => $b['count'] <=> $a['count']);
            $uniquePages += count($pages);

            $titlesText = implode(' ', array_map(fn($pg) => $pg['title'], $pages));
            $isOwned = AiEngineService::isSelfDomain($host, $project->company) || ($ownedHost !== '' && ($host === $ownedHost || str_ends_with($host, '.' . $ownedHost)));
            $autoCategory = $this->classifyDomain($host, $titlesText . ' ' . implode(' ', array_map(fn($pg) => $pg['url'], $pages)), $isOwned, $competitorRoots);

            $shapedPages = [];
            foreach ($pages as $pg) {
                $type = $this->classifyPage($pg['url'], $pg['title'], $autoCategory);
                $shaped = [
                    'url' => $pg['url'],
                    'title' => $pg['title'],
                    'count' => $pg['count'],
                    'contentType' => $type,
                    'engines' => array_keys($pg['engines']),
                ];
                $shapedPages[] = $shaped;
                $allPages[] = $shaped;
            }

            $displayTitle = '';
            foreach ($pages as $pg) {
                if ($pg['title'] !== '') {
                    $displayTitle = $pg['title'];
                    break;
                }
            }

            $answersCount = count($d['answers']);
            $mentionedAnswers = count(array_filter($d['answers']));

            arsort($d['brands']);
            $brandRows = [];
            foreach ($d['brands'] as $bKey => $count) {
                if (!isset($brandLookup[$bKey])) {
                    continue;
                }
                $b = $brandLookup[$bKey];
                $brandRows[] = [
                    'name' => $b['name'],
                    'domain' => $b['domain'],
                    'isSelf' => (bool) $b['isSelf'],
                    'count' => $count,
                ];
            }

            arsort($d['engines']);
            $engineRows = [];
            foreach ($d['engines'] as $eKey => $count) {
                $engineRows[] = ['id' => $eKey, 'name' => self::ENGINES[$eKey] ?? $eKey, 'count' => $count];
            }

            $promptRows = array_values(array_map(fn($pr) => [
                'id' => $pr['id'],
                'text' => $pr['text'],
                'keyword' => $pr['keyword'],
                'engines' => array_keys($pr['engines']),
                'mentionedEngines' => array_keys($pr['mentionedEngines']),
            ], $d['prompts']));
            usort($promptRows, fn($a, $b) => count($b['engines']) <=> count($a['engines']));

            $override = $overrides[$host] ?? null;

            $domainRows[] = [
                'domain' => $host,
                'title' => $displayTitle,
                'url' => $shapedPages[0]['url'] ?? "https://{$host}",
                'timesCited' => $d['citations'],
                'answers' => $answersCount,
                'mentionedAnswers' => $mentionedAnswers,
                'visibilityPct' => $answersCount > 0 ? (int) round(($mentionedAnswers / $answersCount) * 100) : 0,
                'categoryAuto' => $autoCategory,
                'categoryOverride' => ($override && isset(self::CATEGORIES[$override])) ? $override : null,
                'contentType' => $shapedPages[0]['contentType'] ?? 'other',
                'isOwned' => $isOwned,
                'engines' => $engineRows,
                'brands' => array_slice($brandRows, 0, 10),
                'brandsTotal' => count($brandRows),
                'pages' => array_slice($shapedPages, 0, 15),
                'pagesTotal' => count($shapedPages),
                'prompts' => array_slice($promptRows, 0, 25),
                'promptsTotal' => count($promptRows),
            ];
        }

        usort($domainRows, function ($a, $b) {
            if ($a['timesCited'] !== $b['timesCited']) {
                return $b['timesCited'] <=> $a['timesCited'];
            }
            return $b['answers'] <=> $a['answers'];
        });

        foreach ($domainRows as &$row) {
            $row['share'] = $totalCitations > 0 ? round(($row['timesCited'] / $totalCitations) * 100, 1) : 0.0;
        }
        unset($row);

        // 5. Content types across the top 100 cited pages
        usort($allPages, fn($a, $b) => $b['count'] <=> $a['count']);
        $topPages = array_slice($allPages, 0, 100);
        $contentCounts = [];
        foreach ($topPages as $pg) {
            $contentCounts[$pg['contentType']] = ($contentCounts[$pg['contentType']] ?? 0) + 1;
        }
        $contentTypes = [];
        foreach (self::CONTENT_TYPES as $key => $meta) {
            $count = $contentCounts[$key] ?? 0;
            if ($count === 0) {
                continue;
            }
            $contentTypes[] = [
                'key' => $key,
                'label' => $meta['label'],
                'color' => $meta['color'],
                'count' => $count,
                'pct' => count($topPages) > 0 ? round(($count / count($topPages)) * 100, 1) : 0,
            ];
        }
        usort($contentTypes, fn($a, $b) => $b['count'] <=> $a['count']);

        // 6. Engine breakdown (where do the sources come from?)
        $engineRowsOut = [];
        foreach (self::ENGINES as $eKey => $eName) {
            if (!isset($engineStats[$eKey])) {
                continue;
            }
            $st = $engineStats[$eKey];
            arsort($st['domains']);
            $topDomains = [];
            foreach (array_slice($st['domains'], 0, 3, true) as $dom => $cnt) {
                $topDomains[] = ['domain' => $dom, 'count' => $cnt];
            }
            $ownedCount = 0;
            foreach ($st['domains'] as $dom => $cnt) {
                if (isset($domains[$dom]) && AiEngineService::isSelfDomain($dom, $project->company)) {
                    $ownedCount += $cnt;
                }
            }
            $engineRowsOut[] = [
                'id' => $eKey,
                'name' => $eName,
                'answers' => $st['answers'],
                'citations' => $st['citations'],
                'uniqueDomains' => count($st['domains']),
                'avgPerAnswer' => $st['answers'] > 0 ? round($st['citations'] / $st['answers'], 1) : 0,
                'ownedCitations' => $ownedCount,
                'visibilityPct' => $st['answers'] > 0 ? (int) round(($st['mentioned'] / $st['answers']) * 100) : 0,
                'topDomains' => $topDomains,
            ];
        }

        $ownedCitations = array_sum(array_map(fn($r) => $r['isOwned'] ? $r['timesCited'] : 0, $domainRows));

        $categoriesMeta = [];
        foreach (self::CATEGORIES as $key => $meta) {
            $categoriesMeta[] = ['key' => $key, 'label' => $meta['label'], 'color' => $meta['color']];
        }
        $contentTypesMeta = [];
        foreach (self::CONTENT_TYPES as $key => $meta) {
            $contentTypesMeta[] = ['key' => $key, 'label' => $meta['label'], 'color' => $meta['color']];
        }

        return [
            'project' => [
                'id' => (int) $project->id,
                'company' => $project->company,
                'domain' => $ownedHost,
                'brandName' => $targetBrand['name'],
            ],
            'filters' => [
                'period' => $periodDays ? $period : 'all',
                'engines' => $engineFilter,
                'keywordId' => $keywordFilter,
                'availableEngines' => array_values(array_filter(array_keys(self::ENGINES), fn($k) => isset($availableEngines[$k]))),
                'keywords' => $keywordList,
            ],
            'summary' => [
                'totalCitations' => $totalCitations,
                'uniqueDomains' => count($domainRows),
                'uniquePages' => $uniquePages,
                'answers' => $totalAnswers,
                'answersWithCitations' => $answersWithCitations,
                'promptsMeasured' => $promptsMeasured,
                'ownedCitations' => $ownedCitations,
                'ownedShare' => $totalCitations > 0 ? round(($ownedCitations / $totalCitations) * 100, 1) : 0,
                'lastScan' => $lastScan ? $lastScan->format('Y-m-d') : null,
                'topPagesCount' => count($topPages),
            ],
            'categoriesMeta' => $categoriesMeta,
            'contentTypesMeta' => $contentTypesMeta,
            'contentTypes' => $contentTypes,
            'engines' => $engineRowsOut,
            'domains' => $domainRows,
            'overridesCount' => count($overrides),
        ];
    }

    /**
     * Build the full untruncated detail payload for a single cited domain,
     * including all cited pages, all prompts and the full AI answers citing this domain.
     *
     * @param array{period?:string, engines?:array, keyword_id?:int|null} $options
     */
    public function buildDomainDetail(Project $project, string $targetDomain, array $options = []): ?array
    {
        $targetHost = self::normalizeDomain($targetDomain);
        if ($targetHost === '') {
            return null;
        }

        $overview = $this->build($project, $options);
        $matched = null;
        foreach ($overview['domains'] as $row) {
            if ($row['domain'] === $targetHost) {
                $matched = $row;
                break;
            }
        }
        if (!$matched) {
            return null;
        }

        $period = (string) ($options['period'] ?? 'all');
        $engineFilter = array_values(array_filter((array) ($options['engines'] ?? []), fn($e) => isset(self::ENGINES[$e])));
        $keywordFilter = !empty($options['keyword_id']) ? (int) $options['keyword_id'] : null;

        $activeKeywords = Keyword::where('project_id', $project->id)
            ->get()
            ->filter(fn($kw) => empty($kw->is_archived));
        $activeKeywordIds = $activeKeywords->pluck('id')->map(fn($id) => (int) $id)->all();
        $keywordTextById = $activeKeywords->pluck('keyword', 'id')->all();

        $promptQuery = Prompt::where('project_id', $project->id)->whereNotNull('results');
        if ($keywordFilter) {
            $promptQuery->where('keyword_id', $keywordFilter);
        }
        $periodDays = ['7d' => 7, '30d' => 30, '90d' => 90][$period] ?? null;
        if ($periodDays) {
            $promptQuery->where('updated_at', '>=', now()->subDays($periodDays));
        }
        $prompts = $promptQuery->get();

        $pagesMap = [];
        $promptsMap = [];
        $engineAnswerStats = [];

        foreach ($prompts as $p) {
            if ($p->keyword_id && !in_array((int) $p->keyword_id, $activeKeywordIds, true)) {
                continue;
            }
            $res = is_array($p->results) ? $p->results : json_decode((string) $p->results, true);
            if (!is_array($res) || empty($res['modelMentions']) || !is_array($res['modelMentions'])) {
                continue;
            }

            $promptLevelCitations = is_array($res['citations'] ?? null)
                ? $res['citations']
                : (is_array($res['sources'] ?? null) ? $res['sources'] : []);

            foreach ($res['modelMentions'] as $engKey => $entry) {
                if (!is_array($entry) || !isset(self::ENGINES[$engKey]) || AiEngineService::isSimulatedOrFailedModel($entry)) {
                    continue;
                }
                if (!empty($engineFilter) && !in_array($engKey, $engineFilter, true)) {
                    continue;
                }

                $answerCitations = [];
                foreach ((is_array($entry['citations'] ?? null) ? $entry['citations'] : []) as $c) {
                    $u = is_string($c) ? $c : (is_array($c) ? (string) ($c['url'] ?? '') : '');
                    $t = is_array($c) ? (string) ($c['title'] ?? '') : '';
                    $this->pushCitation($answerCitations, $u, $t);
                }
                if (empty($answerCitations)) {
                    foreach ($promptLevelCitations as $c) {
                        if (!is_array($c)) {
                            continue;
                        }
                        $citedBy = is_array($c['cited_by'] ?? null)
                            ? $c['cited_by']
                            : (json_decode((string) ($c['cited_by'] ?? '[]'), true) ?: []);
                        if (in_array($engKey, $citedBy, true)) {
                            $this->pushCitation($answerCitations, (string) ($c['url'] ?? ''), (string) ($c['title'] ?? ''));
                        }
                    }
                }
                if (empty($answerCitations)) {
                    continue;
                }

                $domainUrls = [];
                $allCitationsList = [];
                foreach ($answerCitations as $url => $title) {
                    $host = self::normalizeDomain($url);
                    if ($host === '' || strlen($host) <= 3) {
                        continue;
                    }
                    $allCitationsList[] = ['url' => $url, 'title' => $title, 'domain' => $host];
                    if ($host === $targetHost) {
                        $domainUrls[$url] = $title;
                    }
                }

                if (empty($domainUrls)) {
                    continue;
                }

                $mentioned = !empty($entry['mentioned']);
                if (!isset($engineAnswerStats[$engKey])) {
                    $engineAnswerStats[$engKey] = ['answers' => 0, 'mentionedAnswers' => 0];
                }
                $engineAnswerStats[$engKey]['answers']++;
                if ($mentioned) {
                    $engineAnswerStats[$engKey]['mentionedAnswers']++;
                }

                foreach ($domainUrls as $url => $title) {
                    if (!isset($pagesMap[$url])) {
                        $pagesMap[$url] = ['url' => $url, 'title' => '', 'count' => 0, 'engines' => []];
                    }
                    $pagesMap[$url]['count']++;
                    $pagesMap[$url]['engines'][$engKey] = true;
                    if ($title !== '' && $pagesMap[$url]['title'] === '') {
                        $pagesMap[$url]['title'] = $title;
                    }
                }

                if (!isset($promptsMap[$p->id])) {
                    $promptsMap[$p->id] = [
                        'id' => (int) $p->id,
                        'text' => (string) $p->prompt_text,
                        'keyword' => $p->keyword_id ? ($keywordTextById[(int) $p->keyword_id] ?? null) : null,
                        'engines' => [],
                        'mentionedEngines' => [],
                        'answers' => [],
                    ];
                }
                $promptsMap[$p->id]['engines'][$engKey] = true;
                if ($mentioned) {
                    $promptsMap[$p->id]['mentionedEngines'][$engKey] = true;
                }

                $shapedDomainUrls = [];
                foreach ($domainUrls as $u => $t) {
                    $shapedDomainUrls[] = ['url' => $u, 'title' => $t];
                }

                $pos = isset($entry['position']) && is_numeric($entry['position']) && (int) $entry['position'] > 0
                    ? (int) $entry['position']
                    : null;

                $promptsMap[$p->id]['answers'][] = [
                    'id' => $engKey,
                    'name' => self::ENGINES[$engKey] ?? $engKey,
                    'mentioned' => $mentioned,
                    'position' => $mentioned ? $pos : null,
                    'summary' => (string) ($entry['summary'] ?? ''),
                    'domainUrls' => $shapedDomainUrls,
                    'allCitations' => $allCitationsList,
                ];
            }
        }

        $pages = array_values($pagesMap);
        usort($pages, fn($a, $b) => $b['count'] <=> $a['count']);
        $autoCategory = (string) $matched['categoryAuto'];
        $shapedPages = array_map(fn($pg) => [
            'url' => $pg['url'],
            'title' => $pg['title'],
            'count' => $pg['count'],
            'contentType' => $this->classifyPage($pg['url'], $pg['title'], $autoCategory),
            'engines' => array_keys($pg['engines']),
        ], $pages);

        $promptRows = array_values(array_map(function ($pr) {
            $engineOrder = array_keys(self::ENGINES);
            usort($pr['answers'], function ($a, $b) use ($engineOrder) {
                if ($a['mentioned'] !== $b['mentioned']) {
                    return $b['mentioned'] <=> $a['mentioned'];
                }
                return array_search($a['id'], $engineOrder, true) <=> array_search($b['id'], $engineOrder, true);
            });
            return [
                'id' => $pr['id'],
                'text' => $pr['text'],
                'keyword' => $pr['keyword'],
                'engines' => array_keys($pr['engines']),
                'mentionedEngines' => array_keys($pr['mentionedEngines']),
                'answers' => $pr['answers'],
            ];
        }, $promptsMap));
        usort($promptRows, function ($a, $b) {
            if (count($b['mentionedEngines']) !== count($a['mentionedEngines'])) {
                return count($b['mentionedEngines']) <=> count($a['mentionedEngines']);
            }
            return count($b['engines']) <=> count($a['engines']);
        });

        $enrichedEngines = array_map(function ($eng) use ($engineAnswerStats) {
            $st = $engineAnswerStats[$eng['id']] ?? ['answers' => 0, 'mentionedAnswers' => 0];
            return array_merge($eng, [
                'answers' => $st['answers'],
                'mentionedAnswers' => $st['mentionedAnswers'],
            ]);
        }, $matched['engines']);

        return [
            'project' => $overview['project'],
            'categoriesMeta' => $overview['categoriesMeta'],
            'contentTypesMeta' => $overview['contentTypesMeta'],
            'domain' => array_merge($matched, [
                'engines' => $enrichedEngines,
                'pages' => $shapedPages,
                'pagesTotal' => count($shapedPages),
                'prompts' => $promptRows,
                'promptsTotal' => count($promptRows),
            ]),
        ];
    }

    protected function pushCitation(array &$list, string $url, string $title): void
    {
        $clean = self::normalizeUrl($url);
        if ($clean === '' || !preg_match('#^https?://#i', $clean)) {
            return;
        }
        $title = trim($title);
        if (str_starts_with($title, 'Bron: ')) {
            $title = '';
        }
        if (!array_key_exists($clean, $list) || ($list[$clean] === '' && $title !== '')) {
            $list[$clean] = $title;
        }
    }
}
