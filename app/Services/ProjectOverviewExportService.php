<?php

namespace App\Services;

use App\Models\Project;
use App\Models\Prompt;
use App\Models\User;
use Illuminate\Support\Carbon;
use ZipArchive;

class ProjectOverviewExportService
{
    private const MONTHS_NL_SHORT = [
        1 => 'jan', 2 => 'feb', 3 => 'mrt', 4 => 'apr',
        5 => 'mei', 6 => 'jun', 7 => 'jul', 8 => 'aug',
        9 => 'sep', 10 => 'okt', 11 => 'nov', 12 => 'dec',
    ];

    /**
     * Calculate total and per-plan project counts across a collection or array of projects.
     */
    public static function calculateCounts(iterable $projects): array
    {
        $total = 0;
        $starter = 0;
        $pro = 0;
        $enterprise = 0;
        $totalPrompts = 0;
        $totalKeywords = 0;
        $autoSyncActive = 0;
        $measuredVisibilitySum = 0;
        $measuredProjectsCount = 0;

        foreach ($projects as $proj) {
            $total++;
            $sub = is_array($proj)
                ? ($proj['subscription'] ?? 'AI Pro')
                : ($proj->subscription ?? 'AI Pro');

            $normalized = Project::normalizeSubscription($sub);
            if ($normalized === 'AI Starter') {
                $starter++;
            } elseif ($normalized === 'AI Enterprise') {
                $enterprise++;
            } else {
                $pro++;
            }

            $pCount = is_array($proj)
                ? (int) ($proj['promptsCount'] ?? $proj['prompts_count'] ?? 0)
                : (int) ($proj->prompts_count ?? 0);
            $kCount = is_array($proj)
                ? (int) ($proj['keywordsCount'] ?? $proj['keywords_count'] ?? 0)
                : (int) ($proj->keywords_count ?? 0);
            $isAutoSync = is_array($proj)
                ? !empty($proj['auto_sync'])
                : (bool) ($proj->auto_sync ?? false);

            $totalPrompts += $pCount;
            $totalKeywords += $kCount;
            if ($isAutoSync) {
                $autoSyncActive++;
            }

            $hasLive = is_array($proj) ? ($proj['has_live_measurement'] ?? ($pCount > 0)) : true;
            $vis = is_array($proj)
                ? (int) ($proj['visibility_index'] ?? $proj['visibilityIndex'] ?? 0)
                : (int) ($proj->visibility_index ?? 0);
            if ($hasLive) {
                $measuredVisibilitySum += $vis;
                $measuredProjectsCount++;
            }
        }

        $avgVisibility = $measuredProjectsCount > 0
            ? (int) round($measuredVisibilitySum / $measuredProjectsCount)
            : 0;

        return [
            'total' => $total,
            'ai_starter' => $starter,
            'ai_pro' => $pro,
            'ai_enterprise' => $enterprise,
            'total_prompts' => $totalPrompts,
            'total_keywords' => $totalKeywords,
            'auto_sync_active' => $autoSyncActive,
            'avg_visibility' => $avgVisibility,
        ];
    }

    /**
     * Build the full projects overview dataset for Excel and PDF exports.
     */
    public static function buildDataset(
        ?User $actingUser = null,
        ?string $role = null,
        ?string $search = null,
        ?string $planFilter = null
    ): array {
        $query = Project::query()
            ->withCount([
                'keywords' => function ($kq) {
                    $kq->where('is_archived', false)->orWhereNull('is_archived');
                },
            ])
            ->with([
                'prompts:id,project_id,keyword_id,results,status,updated_at',
                'prompts.keyword:id,is_archived',
                'autoSyncEnabledByUser:id,name,email,role',
            ]);

        if ($role === 'klant') {
            $allowedIds = $actingUser ? ($actingUser->getAllowedProjectIds() ?? []) : [];
            if (!empty($allowedIds)) {
                $query->whereIn('id', $allowedIds);
            } else {
                $query->whereRaw('1 = 0');
            }
        }

        $projects = $query->orderByRaw('LOWER(company) ASC')->get();

        $allRows = [];
        foreach ($projects as $proj) {
            $normalizedPlan = Project::normalizeSubscription($proj->subscription);
            $promptsLimit = Project::getPromptLimit($normalizedPlan);

            $activePrompts = $proj->prompts->filter(function (Prompt $p) {
                if (!$p->keyword_id) {
                    return true;
                }
                if (!$p->relationLoaded('keyword') || !$p->keyword) {
                    return true;
                }
                return !$p->keyword->is_archived;
            });

            $prCount = $activePrompts->count();
            $pendingPrompts = $proj->prompts->whereIn('status', ['pending', 'processing'])->count();

            $liveMeasured = 0;
            $liveMentioned = 0;
            foreach ($proj->prompts as $pItem) {
                $pRes = is_array($pItem->results) ? $pItem->results : json_decode($pItem->results ?? '[]', true);
                $lm = AiEngineService::extractLivePromptMetrics(is_array($pRes) ? $pRes : null);
                if ($lm['hasLiveData']) {
                    $liveMeasured++;
                    if ($lm['mentioned']) {
                        $liveMentioned++;
                    }
                }
            }

            $liveVisibility = ($liveMeasured > 0 && $liveMentioned > 0)
                ? (int) round(($liveMentioned / $liveMeasured) * 100)
                : 0;

            $status = ($pendingPrompts > 0 && $prCount > 0) ? 'processing' : ($proj->setup_status ?: 'completed');
            $autoMeta = $proj->getAutoSyncMeta($actingUser, $role);

            $domain = strtolower(trim((string) $proj->company));
            if ($domain !== '' && !str_contains($domain, '.')) {
                $domain .= '.nl';
            }

            $lastMeasuredIso = $autoMeta['last_measured_at'] ?? null;
            $lastMeasuredFormatted = self::formatDutchDate($lastMeasuredIso);

            $allRows[] = [
                'id' => $proj->id,
                'company' => $proj->company,
                'domain' => $domain,
                'website_url' => $domain !== '' ? "https://{$domain}" : '',
                'name' => $proj->name ?: '-',
                'email' => $proj->email ?: '-',
                'subscription' => $normalizedPlan,
                'promptsCount' => $prCount,
                'promptsLimit' => $promptsLimit,
                'keywordsCount' => (int) $proj->keywords_count,
                'visibility_index' => $liveVisibility,
                'has_live_measurement' => $liveMeasured > 0,
                'auto_sync' => (bool) ($autoMeta['auto_sync'] ?? false),
                'auto_sync_owner' => $autoMeta['auto_sync_enabled_by_name'] ?? null,
                'last_measured_at' => $lastMeasuredIso,
                'last_measured_label' => $lastMeasuredFormatted ?: 'Nog geen meting',
                'setup_status' => $status,
                'status_label' => $status === 'processing' ? 'Prompts opzetten' : 'Actief',
            ];
        }

        $portfolioCounts = self::calculateCounts($allRows);

        // Optional filtering by package & search query
        $cleanSearch = mb_strtolower(trim((string) ($search ?? '')));
        $cleanPlan = trim((string) ($planFilter ?? ''));
        $normalizedPlanFilter = ($cleanPlan !== '' && strtolower($cleanPlan) !== 'all')
            ? Project::normalizeSubscription($cleanPlan)
            : null;

        $filteredRows = array_values(array_filter($allRows, function (array $row) use ($cleanSearch, $normalizedPlanFilter) {
            if ($normalizedPlanFilter && $row['subscription'] !== $normalizedPlanFilter) {
                return false;
            }
            if ($cleanSearch !== '') {
                $haystack = mb_strtolower($row['company'] . ' ' . $row['name'] . ' ' . $row['email']);
                if (!str_contains($haystack, $cleanSearch)) {
                    return false;
                }
            }
            return true;
        }));

        foreach ($filteredRows as $idx => &$r) {
            $r['index'] = $idx + 1;
        }
        unset($r);

        $filteredCounts = self::calculateCounts($filteredRows);
        $isFiltered = $normalizedPlanFilter !== null || $cleanSearch !== '';

        // Package breakdown table (starter, pro, enterprise)
        $planBreakdown = [];
        foreach ([
            ['plan' => 'AI Starter', 'bundle' => 15],
            ['plan' => 'AI Pro', 'bundle' => 30],
            ['plan' => 'AI Enterprise', 'bundle' => 60],
        ] as $tier) {
            $matching = array_filter($filteredRows, fn(array $r) => $r['subscription'] === $tier['plan']);
            $cnt = count($matching);
            $pct = $filteredCounts['total'] > 0
                ? round(($cnt / $filteredCounts['total']) * 100, 1)
                : 0.0;
            $promptsSum = array_sum(array_map(fn(array $r) => $r['promptsCount'], $matching));
            $syncSum = count(array_filter($matching, fn(array $r) => $r['auto_sync']));

            $planBreakdown[] = [
                'plan' => $tier['plan'],
                'bundle' => $tier['bundle'],
                'count' => $cnt,
                'share_pct' => $pct,
                'prompts_sum' => $promptsSum,
                'auto_sync_sum' => $syncSum,
            ];
        }

        return [
            'generated_at' => now()->format('d-m-Y H:i'),
            'generated_date_nl' => self::formatDutchDate(now()->toIso8601String()) ?: now()->format('d-m-Y'),
            'is_filtered' => $isFiltered,
            'active_plan_filter' => $normalizedPlanFilter,
            'active_search' => $cleanSearch !== '' ? trim((string) $search) : null,
            'counts' => $filteredCounts,
            'portfolio_counts' => $portfolioCounts,
            'plan_breakdown' => $planBreakdown,
            'projects' => $filteredRows,
        ];
    }

    public static function formatDutchDate(?string $iso): ?string
    {
        if (!$iso) {
            return null;
        }
        try {
            $dt = Carbon::parse($iso);
            $month = self::MONTHS_NL_SHORT[(int) $dt->month] ?? $dt->format('M');
            return $dt->day . ' ' . $month . ' ' . $dt->year;
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * Generate a native OpenXML (.xlsx) workbook binary string using ZipArchive.
     */
    public static function generateXlsxBinary(array $dataset): string
    {
        $tmpFile = tempnam(sys_get_temp_dir(), 'geo_projects_xlsx_');
        if ($tmpFile === false) {
            throw new \RuntimeException('Kon geen tijdelijk bestand aanmaken voor Excel-export.');
        }

        $zip = new ZipArchive();
        // Overwrite tempnam file cleanly
        if ($zip->open($tmpFile, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
            @unlink($tmpFile);
            throw new \RuntimeException('Kon Excel-archief (.xlsx) niet initialiseren.');
        }

        $zip->addFromString('[Content_Types].xml', self::buildContentTypesXml());
        $zip->addFromString('_rels/.rels', self::buildRootRelsXml());
        $zip->addFromString('docProps/app.xml', self::buildAppPropsXml());
        $zip->addFromString('docProps/core.xml', self::buildCorePropsXml());
        $zip->addFromString('xl/workbook.xml', self::buildWorkbookXml());
        $zip->addFromString('xl/_rels/workbook.xml.rels', self::buildWorkbookRelsXml());
        $zip->addFromString('xl/styles.xml', self::buildStylesXml());
        $zip->addFromString('xl/worksheets/sheet1.xml', self::buildProjectsSheetXml($dataset));
        $zip->addFromString('xl/worksheets/sheet2.xml', self::buildSummarySheetXml($dataset));

        $zip->close();

        $binary = (string) file_get_contents($tmpFile);
        @unlink($tmpFile);

        return $binary;
    }

    private static function xmlEscape(string $value): string
    {
        // Strip invalid XML 1.0 control characters while keeping tabs/newlines
        $clean = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? '';

        return htmlspecialchars($clean, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }

    private static function colLetter(int $colIndex1Based): string
    {
        $letter = '';
        $n = $colIndex1Based;
        while ($n > 0) {
            $mod = ($n - 1) % 26;
            $letter = chr(65 + $mod) . $letter;
            $n = intdiv($n - $mod, 26);
        }
        return $letter;
    }

    private static function cellStr(int $col, int $row, string $text, int $style = 0): string
    {
        $ref = self::colLetter($col) . $row;
        $escaped = self::xmlEscape($text);
        $preserve = (str_starts_with($text, ' ') || str_ends_with($text, ' ') || str_contains($text, "\n"))
            ? ' xml:space="preserve"'
            : '';

        return "<c r=\"{$ref}\" s=\"{$style}\" t=\"inlineStr\"><is><t{$preserve}>{$escaped}</t></is></c>";
    }

    private static function cellNum(int $col, int $row, int|float $number, int $style = 0): string
    {
        $ref = self::colLetter($col) . $row;
        $formatted = is_float($number) ? rtrim(rtrim(number_format($number, 2, '.', ''), '0'), '.') : (string) $number;
        if ($formatted === '' || $formatted === '-0') {
            $formatted = '0';
        }

        return "<c r=\"{$ref}\" s=\"{$style}\" t=\"n\"><v>{$formatted}</v></c>";
    }

    private static function buildProjectsSheetXml(array $dataset): string
    {
        $counts = $dataset['counts'];
        $projects = $dataset['projects'];

        $filterNotes = [];
        if (!empty($dataset['active_plan_filter'])) {
            $filterNotes[] = 'Pakket: ' . $dataset['active_plan_filter'];
        }
        if (!empty($dataset['active_search'])) {
            $filterNotes[] = 'Zoekopdracht: "' . $dataset['active_search'] . '"';
        }
        $subtitle = 'Gegenereerd op ' . ($dataset['generated_at'] ?? now()->format('d-m-Y H:i'));
        if (!empty($filterNotes)) {
            $subtitle .= ' · Actieve filter: ' . implode(' | ', $filterNotes);
        }

        $rowsXml = [];

        // Row 1: Main Title (style 1)
        $rowsXml[] = '<row r="1" ht="26" customHeight="1">'
            . self::cellStr(1, 1, 'SalesWizard GEO Wizard — Projecten overzicht', 1)
            . '</row>';

        // Row 2: Subtitle (style 2)
        $rowsXml[] = '<row r="2" ht="18" customHeight="1">'
            . self::cellStr(1, 2, $subtitle, 2)
            . '</row>';

        // Row 4: KPI Summary Headers (style 3) — placed in wide columns B..H so narrow column A (#) never clips labels
        $kpiHeaders = [
            2 => 'Totaal projecten',
            3 => 'AI Starter',
            4 => 'AI Pro',
            5 => 'AI Enterprise',
            6 => 'Totaal prompts',
            7 => 'Totaal zoektermen',
            8 => 'Auto-sync actief',
        ];
        $r4Cells = '';
        foreach ($kpiHeaders as $col => $label) {
            $r4Cells .= self::cellStr($col, 4, $label, 3);
        }
        $rowsXml[] = '<row r="4" ht="20" customHeight="1">' . $r4Cells . '</row>';

        // Row 5: KPI Summary Values (style 4)
        $kpiValues = [
            2 => (int) ($counts['total'] ?? 0),
            3 => (int) ($counts['ai_starter'] ?? 0),
            4 => (int) ($counts['ai_pro'] ?? 0),
            5 => (int) ($counts['ai_enterprise'] ?? 0),
            6 => (int) ($counts['total_prompts'] ?? 0),
            7 => (int) ($counts['total_keywords'] ?? 0),
            8 => (int) ($counts['auto_sync_active'] ?? 0),
        ];
        $r5Cells = '';
        foreach ($kpiValues as $col => $val) {
            $r5Cells .= self::cellNum($col, 5, $val, 4);
        }
        $rowsXml[] = '<row r="5" ht="25" customHeight="1">' . $r5Cells . '</row>';

        // Row 7: Table Column Headers (style 5 = left, style 6 = right/numeric)
        $headers = [
            1 => ['#', 5],
            2 => ['Project / Domein', 5],
            3 => ['Website URL', 5],
            4 => ['Contactpersoon', 5],
            5 => ['E-mailadres', 5],
            6 => ['Pakket', 5],
            7 => ['Actieve prompts', 6],
            8 => ['Standaard bundel', 6],
            9 => ['Zoektermen', 6],
            10 => ['AI-zichtbaarheid (%)', 6],
            11 => ['Auto-sync (1x/wk)', 5],
            12 => ['Auto-sync door', 5],
            13 => ['Laatste meting', 5],
        ];
        $r7Cells = '';
        foreach ($headers as $col => [$label, $hStyle]) {
            $r7Cells .= self::cellStr($col, 7, $label, $hStyle);
        }
        $rowsXml[] = '<row r="7" ht="24" customHeight="1">' . $r7Cells . '</row>';

        // Rows 8..N+7: Project rows
        $currentRow = 8;
        foreach ($projects as $i => $proj) {
            $isAlt = ($i % 2 === 1);
            $textStyle = $isAlt ? 8 : 7;
            $numStyle = $isAlt ? 10 : 9;
            $planStyle = match ($proj['subscription']) {
                'AI Enterprise' => 13,
                'AI Pro' => 12,
                default => 11,
            };

            $cells = '';
            $cells .= self::cellNum(1, $currentRow, (int) $proj['index'], $textStyle);
            $cells .= self::cellStr(2, $currentRow, (string) $proj['company'], $textStyle);
            $cells .= self::cellStr(3, $currentRow, (string) $proj['website_url'], $textStyle);
            $cells .= self::cellStr(4, $currentRow, (string) $proj['name'], $textStyle);
            $cells .= self::cellStr(5, $currentRow, (string) $proj['email'], $textStyle);
            $cells .= self::cellStr(6, $currentRow, (string) $proj['subscription'], $planStyle);
            $cells .= self::cellNum(7, $currentRow, (int) $proj['promptsCount'], $numStyle);
            $cells .= self::cellNum(8, $currentRow, (int) $proj['promptsLimit'], $numStyle);
            $cells .= self::cellNum(9, $currentRow, (int) $proj['keywordsCount'], $numStyle);
            if ($proj['has_live_measurement']) {
                $cells .= self::cellNum(10, $currentRow, (int) $proj['visibility_index'], $numStyle);
            } else {
                $cells .= self::cellStr(10, $currentRow, '-', $numStyle);
            }
            $cells .= self::cellStr(11, $currentRow, '  ' . ($proj['auto_sync'] ? 'Actief' : 'Uit'), $textStyle);
            $cells .= self::cellStr(12, $currentRow, $proj['auto_sync'] ? (string) ($proj['auto_sync_owner'] ?: '-') : '-', $textStyle);
            $cells .= self::cellStr(13, $currentRow, (string) $proj['last_measured_label'], $textStyle);

            $rowsXml[] = "<row r=\"{$currentRow}\" ht=\"20\" customHeight=\"1\">{$cells}</row>";
            $currentRow++;
        }

        $lastDataRow = max(7, $currentRow - 1);

        // Totals / Summary footer row (style 14 = bold text, style 15 = bold number)
        if (!empty($projects)) {
            $totalBundle = array_sum(array_map(fn(array $r) => (int) $r['promptsLimit'], $projects));
            $tCells = '';
            $tCells .= self::cellStr(1, $currentRow, '', 14);
            $tCells .= self::cellStr(2, $currentRow, 'Totaal (' . $counts['total'] . ' projecten)', 14);
            $tCells .= self::cellStr(3, $currentRow, '', 14);
            $tCells .= self::cellStr(4, $currentRow, '', 14);
            $tCells .= self::cellStr(5, $currentRow, '', 14);
            $tCells .= self::cellStr(6, $currentRow, sprintf(
                'Starter: %d · Pro: %d · Ent: %d',
                $counts['ai_starter'],
                $counts['ai_pro'],
                $counts['ai_enterprise']
            ), 14);
            $tCells .= self::cellNum(7, $currentRow, (int) $counts['total_prompts'], 15);
            $tCells .= self::cellNum(8, $currentRow, (int) $totalBundle, 15);
            $tCells .= self::cellNum(9, $currentRow, (int) $counts['total_keywords'], 15);
            $tCells .= self::cellNum(10, $currentRow, (int) $counts['avg_visibility'], 15);
            $tCells .= self::cellStr(11, $currentRow, '  ' . $counts['auto_sync_active'] . ' actief', 14);
            $tCells .= self::cellStr(12, $currentRow, '', 14);
            $tCells .= self::cellStr(13, $currentRow, '', 14);

            $rowsXml[] = "<row r=\"{$currentRow}\" ht=\"22\" customHeight=\"1\">{$tCells}</row>";
        }

        $colWidths = [
            1 => 8,
            2 => 26,
            3 => 30,
            4 => 23,
            5 => 30,
            6 => 25,
            7 => 22,
            8 => 23,
            9 => 18,
            10 => 26,
            11 => 22,
            12 => 21,
            13 => 20,
        ];
        $colsXml = '<cols>';
        foreach ($colWidths as $idx => $width) {
            $colsXml .= "<col min=\"{$idx}\" max=\"{$idx}\" width=\"{$width}\" customWidth=\"1\"/>";
        }
        $colsXml .= '</cols>';

        $sheetData = '<sheetData>' . implode('', $rowsXml) . '</sheetData>';
        $autoFilter = "<autoFilter ref=\"A7:M{$lastDataRow}\"/>";

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="7" topLeftCell="A8" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A8" sqref="A8"/></sheetView></sheetViews>'
            . '<sheetFormatPr defaultRowHeight="19"/>'
            . $colsXml
            . $sheetData
            . $autoFilter
            . '<mergeCells count="2"><mergeCell ref="A1:M1"/><mergeCell ref="A2:M2"/></mergeCells>'
            . '<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>'
            . '</worksheet>';
    }

    private static function buildSummarySheetXml(array $dataset): string
    {
        $counts = $dataset['counts'];
        $breakdown = $dataset['plan_breakdown'];

        $rowsXml = [];
        $rowsXml[] = '<row r="1" ht="26" customHeight="1">'
            . self::cellStr(1, 1, 'SalesWizard GEO Wizard — Pakketverdeling', 1)
            . '</row>';
        $rowsXml[] = '<row r="2" ht="18" customHeight="1">'
            . self::cellStr(1, 2, 'Overzicht van projecten per AI-pakket op ' . ($dataset['generated_at'] ?? now()->format('d-m-Y H:i')), 2)
            . '</row>';

        $headers = [
            1 => ['Pakket', 5],
            2 => ['Standaard bundel (prompts)', 6],
            3 => ['Aantal projecten', 6],
            4 => ['Aandeel (%)', 6],
            5 => ['Totaal actieve prompts', 6],
            6 => ['Auto-sync actief', 6],
        ];
        $hCells = '';
        foreach ($headers as $col => [$label, $hStyle]) {
            $hCells .= self::cellStr($col, 4, $label, $hStyle);
        }
        $rowsXml[] = '<row r="4" ht="24" customHeight="1">' . $hCells . '</row>';

        $rowNum = 5;
        foreach ($breakdown as $tier) {
            $planStyle = match ($tier['plan']) {
                'AI Enterprise' => 13,
                'AI Pro' => 12,
                default => 11,
            };
            $c = '';
            $c .= self::cellStr(1, $rowNum, $tier['plan'], $planStyle);
            $c .= self::cellNum(2, $rowNum, (int) $tier['bundle'], 9);
            $c .= self::cellNum(3, $rowNum, (int) $tier['count'], 9);
            $c .= self::cellNum(4, $rowNum, (float) $tier['share_pct'], 9);
            $c .= self::cellNum(5, $rowNum, (int) $tier['prompts_sum'], 9);
            $c .= self::cellNum(6, $rowNum, (int) $tier['auto_sync_sum'], 9);
            $rowsXml[] = "<row r=\"{$rowNum}\" ht=\"21\" customHeight=\"1\">{$c}</row>";
            $rowNum++;
        }

        // Total row
        $t = '';
        $t .= self::cellStr(1, $rowNum, 'Totaal projecten', 14);
        $t .= self::cellStr(2, $rowNum, '-', 14);
        $t .= self::cellNum(3, $rowNum, (int) $counts['total'], 15);
        $t .= self::cellNum(4, $rowNum, $counts['total'] > 0 ? 100 : 0, 15);
        $t .= self::cellNum(5, $rowNum, (int) $counts['total_prompts'], 15);
        $t .= self::cellNum(6, $rowNum, (int) $counts['auto_sync_active'], 15);
        $rowsXml[] = "<row r=\"{$rowNum}\" ht=\"23\" customHeight=\"1\">{$t}</row>";

        $colsXml = '<cols>'
            . '<col min="1" max="1" width="22" customWidth="1"/>'
            . '<col min="2" max="2" width="26" customWidth="1"/>'
            . '<col min="3" max="3" width="20" customWidth="1"/>'
            . '<col min="4" max="4" width="16" customWidth="1"/>'
            . '<col min="5" max="5" width="23" customWidth="1"/>'
            . '<col min="6" max="6" width="19" customWidth="1"/>'
            . '</cols>';

        return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            . '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            . '<sheetViews><sheetView workbookViewId="0"/></sheetViews>'
            . '<sheetFormatPr defaultRowHeight="19"/>'
            . $colsXml
            . '<sheetData>' . implode('', $rowsXml) . '</sheetData>'
            . '<mergeCells count="2"><mergeCell ref="A1:F1"/><mergeCell ref="A2:F2"/></mergeCells>'
            . '<pageMargins left="0.5" right="0.5" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>'
            . '</worksheet>';
    }

    private static function buildStylesXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="7">
    <font><sz val="10"/><color rgb="FF1C1B22"/><name val="Calibri"/></font>
    <font><b/><sz val="15"/><color rgb="FF3E008D"/><name val="Calibri"/></font>
    <font><sz val="10"/><color rgb="FF5E5C6E"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF440099"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF1C1B22"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF1C1B22"/><name val="Calibri"/></font>
  </fonts>
  <fills count="8">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF4F1FD"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF440099"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFFAFAFC"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEAF6F0"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEDE9FE"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF3F2F8"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="4">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFDCD7FA"/></left>
      <right style="thin"><color rgb="FFDCD7FA"/></right>
      <top style="thin"><color rgb="FFDCD7FA"/></top>
      <bottom style="thin"><color rgb="FFDCD7FA"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFE6E5EE"/></left>
      <right style="thin"><color rgb="FFE6E5EE"/></right>
      <top style="thin"><color rgb="FFE6E5EE"/></top>
      <bottom style="thin"><color rgb="FFE6E5EE"/></bottom>
      <diagonal/>
    </border>
    <border>
      <left style="thin"><color rgb="FFDAD8E5"/></left>
      <right style="thin"><color rgb="FFDAD8E5"/></right>
      <top style="medium"><color rgb="FF440099"/></top>
      <bottom style="double"><color rgb="FF440099"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="16">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="4" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="5" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="5" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="6" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="7" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>
    <xf numFmtId="0" fontId="6" fillId="7" borderId="3" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>
XML;
    }

    private static function buildContentTypesXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
  <Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>
</Types>
XML;
    }

    private static function buildRootRelsXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>
</Relationships>
XML;
    }

    private static function buildWorkbookXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Projecten overzicht" sheetId="1" r:id="rId1"/>
    <sheet name="Pakketverdeling" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>
XML;
    }

    private static function buildWorkbookRelsXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>
XML;
    }

    private static function buildAppPropsXml(): string
    {
        return <<<'XML'
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">
  <Application>SalesWizard GEO Wizard</Application>
</Properties>
XML;
    }

    private static function buildCorePropsXml(): string
    {
        $isoNow = gmdate('Y-m-d\TH:i:s\Z');

        return <<<XML
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:dcmitype="http://purl.org/dc/dcmitype/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>SalesWizard GEO Wizard — Projecten overzicht</dc:title>
  <dc:creator>SalesWizard GEO Wizard</dc:creator>
  <dcterms:created xsi:type="dcterms:W3CDTF">{$isoNow}</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">{$isoNow}</dcterms:modified>
</cp:coreProperties>
XML;
    }
}
