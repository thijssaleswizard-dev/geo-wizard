<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <title>SalesWizard GEO Wizard — Projecten overzicht</title>
  <style>
    @page {
      size: A4 landscape;
      margin: 24pt 30pt 30pt 30pt;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'DejaVu Sans', sans-serif;
      color: #1C1B22;
      font-size: 8.5pt;
      line-height: 1.4;
      background-color: #ffffff;
    }
    .header-banner {
      background-color: #3E008D;
      color: #ffffff;
      padding: 15pt 20pt 14pt 20pt;
      border-radius: 8pt;
      margin-bottom: 12pt;
    }
    .header-layout {
      width: 100%;
      border-collapse: collapse;
    }
    .header-title {
      font-size: 16pt;
      font-weight: bold;
      color: #ffffff;
      margin: 6pt 0 0 0;
      line-height: 1.2;
    }
    .header-accent {
      width: 48pt;
      height: 3pt;
      background-color: #3CC896;
      margin: 6pt 0 6pt 0;
    }
    .header-subtitle {
      font-size: 8.8pt;
      color: #F3EEFA;
      margin: 0;
    }
    .kpi-grid {
      width: 100%;
      border-collapse: separate;
      border-spacing: 8pt 0;
      margin: 0 -8pt 12pt -8pt;
    }
    .kpi-card {
      width: 25%;
      background-color: #FAFAFC;
      border: 1pt solid #E6E5EE;
      border-radius: 7pt;
      padding: 9pt 12pt;
      vertical-align: top;
    }
    .kpi-card-primary {
      background-color: #F4F1FD;
      border-color: #DCD7FA;
    }
    .kpi-label {
      font-size: 8pt;
      color: #5E5C6E;
      font-weight: bold;
      margin: 0;
    }
    .kpi-value {
      font-size: 18pt;
      font-weight: bold;
      color: #1C1B22;
      margin: 3pt 0 2pt 0;
      line-height: 1.1;
    }
    .kpi-value-purple {
      color: #440099;
    }
    .kpi-sub {
      font-size: 7.6pt;
      color: #6B6979;
      margin: 0;
    }
    .projects-table {
      width: 100%;
      border-collapse: collapse;
      border: 0.8pt solid #E6E5EE;
    }
    .projects-table thead th {
      background-color: #440099;
      color: #ffffff;
      font-size: 7.8pt;
      font-weight: bold;
      text-align: left;
      padding: 7pt 8pt;
      border-bottom: 1pt solid #36007A;
    }
    .projects-table thead th.text-right {
      text-align: right;
    }
    .projects-table tbody tr {
      page-break-inside: avoid;
    }
    .projects-table tbody td {
      padding: 6.5pt 8pt;
      border-bottom: 0.6pt solid #EEEDF3;
      vertical-align: middle;
      font-size: 8.1pt;
      color: #2B2A33;
    }
    .projects-table tbody tr.row-alt td {
      background-color: #FAFAFC;
    }
    .projects-table tfoot td {
      background-color: #F4F1FD;
      border-top: 1.2pt solid #440099;
      padding: 7pt 8pt;
      font-size: 8.2pt;
      font-weight: bold;
      color: #1C1B22;
    }
    .text-right {
      text-align: right;
    }
    .domain-name {
      font-weight: bold;
      color: #1C1B22;
      font-size: 8.4pt;
    }
    .domain-url {
      color: #6B6979;
      font-size: 7.4pt;
    }
    .contact-email {
      color: #6B6979;
      font-size: 7.4pt;
    }
    .badge {
      display: inline-block;
      padding: 1.8pt 6pt;
      border-radius: 99pt;
      font-size: 7.5pt;
      font-weight: bold;
      white-space: nowrap;
      border: 0.7pt solid #E6E5EE;
    }
    .badge-starter {
      background-color: #EAF6F0;
      border-color: #BFE3D0;
      color: #0B5E43;
    }
    .badge-pro {
      background-color: #F4F1FD;
      border-color: #DCD7FA;
      color: #440099;
    }
    .badge-enterprise {
      background-color: #3E008D;
      border-color: #3E008D;
      color: #ffffff;
    }
    .badge-vis-good {
      background-color: #EAF6F0;
      border-color: #BFE3D0;
      color: #0B5E43;
    }
    .badge-vis-mid {
      background-color: #FFF7E8;
      border-color: #F1DDB3;
      color: #8A5A00;
    }
    .badge-vis-low {
      background-color: #F6F6F9;
      border-color: #E6E5EE;
      color: #5E5C6E;
    }
    .sync-active {
      color: #0B5E43;
      font-weight: bold;
      font-size: 7.8pt;
    }
    .sync-owner {
      color: #6B6979;
      font-size: 7.2pt;
    }
    .sync-off {
      color: #8C8A99;
      font-size: 7.8pt;
    }
    .empty-state {
      padding: 24pt;
      text-align: center;
      color: #5E5C6E;
      border: 0.8pt solid #E6E5EE;
      border-radius: 7pt;
      background-color: #FAFAFC;
    }
    .footer {
      position: fixed;
      bottom: -18pt;
      left: 0;
      right: 0;
      border-top: 0.8pt solid #E6E5EE;
      padding-top: 4pt;
      font-size: 7.5pt;
      color: #6B6979;
    }
    .footer-table {
      width: 100%;
      border-collapse: collapse;
    }
  </style>
</head>
<body>
@php
  $whiteLogoPath = public_path('images/saleswizard-logo-white.png');
  $whiteLogoUri = is_file($whiteLogoPath)
      ? 'data:image/png;base64,' . base64_encode(file_get_contents($whiteLogoPath))
      : '';

  $counts = $dataset['counts'];
  $projects = $dataset['projects'];
  $total = max(0, (int) ($counts['total'] ?? 0));
  $pct = fn(int $n) => $total > 0 ? round(($n / $total) * 100) : 0;
@endphp

  <div class="footer">
    <table class="footer-table">
      <tr>
        <td align="left">SalesWizard · GEO Wizard — Projecten overzicht ({{ $dataset['generated_at'] }})</td>
        <td align="right">www.saleswizard.nl</td>
      </tr>
    </table>
  </div>

  <!-- Header -->
  <div class="header-banner">
    <table class="header-layout">
      <tr>
        <td valign="top">
          @if($whiteLogoUri)
            <img src="{{ $whiteLogoUri }}" width="132" height="27" alt="SalesWizard"/>
          @endif
          <h1 class="header-title">Projecten overzicht</h1>
          <div class="header-accent"></div>
          <p class="header-subtitle">
            Compleet overzicht van alle klantprojecten en AI-pakketten in GEO Wizard · Gegenereerd op {{ $dataset['generated_at'] }}
            @if(!empty($dataset['active_plan_filter']))
              · Filter pakket: <strong>{{ $dataset['active_plan_filter'] }}</strong>
            @endif
            @if(!empty($dataset['active_search']))
              · Zoekterm: <strong>"{{ $dataset['active_search'] }}"</strong>
            @endif
          </p>
        </td>
      </tr>
    </table>
  </div>

  <!-- 4 KPI Cards: Totaal projecten, AI Starter, AI Pro, AI Enterprise -->
  <table class="kpi-grid">
    <tr>
      <td class="kpi-card kpi-card-primary">
        <p class="kpi-label">Totaal projecten</p>
        <p class="kpi-value kpi-value-purple">{{ $counts['total'] }}</p>
        <p class="kpi-sub">{{ $counts['total_prompts'] }} prompts · {{ $counts['auto_sync_active'] }} met auto-sync</p>
      </td>
      <td class="kpi-card">
        <p class="kpi-label">AI Starter</p>
        <p class="kpi-value">{{ $counts['ai_starter'] }}</p>
        <p class="kpi-sub">15 prompts standaard · {{ $pct((int) $counts['ai_starter']) }}% van totaal</p>
      </td>
      <td class="kpi-card">
        <p class="kpi-label">AI Pro</p>
        <p class="kpi-value">{{ $counts['ai_pro'] }}</p>
        <p class="kpi-sub">30 prompts standaard · {{ $pct((int) $counts['ai_pro']) }}% van totaal</p>
      </td>
      <td class="kpi-card">
        <p class="kpi-label">AI Enterprise</p>
        <p class="kpi-value">{{ $counts['ai_enterprise'] }}</p>
        <p class="kpi-sub">60 prompts standaard · {{ $pct((int) $counts['ai_enterprise']) }}% van totaal</p>
      </td>
    </tr>
  </table>

  @if(empty($projects))
    <div class="empty-state">
      Geen projecten gevonden voor de huidige selectie.
    </div>
  @else
    <table class="projects-table">
      <thead>
        <tr>
          <th width="4%">#</th>
          <th width="21%">Project / Domein</th>
          <th width="22%">Contactpersoon &amp; E-mail</th>
          <th width="12%">Pakket</th>
          <th width="9%" class="text-right">Prompts</th>
          <th width="8%" class="text-right">Zoektermen</th>
          <th width="10%" class="text-right">AI-zichtbaarheid</th>
          <th width="14%">Auto-sync (1&times;/wk)</th>
        </tr>
      </thead>
      <tbody>
        @foreach($projects as $idx => $proj)
          @php
            $planClass = match($proj['subscription']) {
              'AI Enterprise' => 'badge-enterprise',
              'AI Starter' => 'badge-starter',
              default => 'badge-pro',
            };
            $vis = (int) $proj['visibility_index'];
            $visClass = $vis >= 50 ? 'badge-vis-good' : ($vis >= 20 ? 'badge-vis-mid' : 'badge-vis-low');
          @endphp
          <tr class="{{ $idx % 2 === 1 ? 'row-alt' : '' }}">
            <td>{{ $proj['index'] }}</td>
            <td>
              <div class="domain-name">{{ $proj['company'] }}</div>
              <div class="domain-url">{{ $proj['website_url'] }}</div>
            </td>
            <td>
              <div>{{ $proj['name'] }}</div>
              <div class="contact-email">{{ $proj['email'] }}</div>
            </td>
            <td>
              <span class="badge {{ $planClass }}">{{ $proj['subscription'] }}</span>
            </td>
            <td class="text-right">
              <strong>{{ $proj['promptsCount'] }}</strong>
              <span style="color: #6B6979; font-size: 7.4pt;">/ {{ $proj['promptsLimit'] }}</span>
            </td>
            <td class="text-right">{{ $proj['keywordsCount'] }}</td>
            <td class="text-right">
              @if($proj['has_live_measurement'])
                <span class="badge {{ $visClass }}">{{ $vis }}%</span>
              @else
                <span style="color: #8C8A99;">&mdash;</span>
              @endif
            </td>
            <td>
              @if($proj['auto_sync'])
                <div class="sync-active">Actief</div>
                @if(!empty($proj['auto_sync_owner']))
                  <div class="sync-owner">door {{ $proj['auto_sync_owner'] }}</div>
                @endif
              @else
                <span class="sync-off">Uitgeschakeld</span>
              @endif
            </td>
          </tr>
        @endforeach
      </tbody>
      <tfoot>
        <tr>
          <td></td>
          <td>Totaal ({{ $counts['total'] }} {{ $counts['total'] === 1 ? 'project' : 'projecten' }})</td>
          <td>Starter: {{ $counts['ai_starter'] }} · Pro: {{ $counts['ai_pro'] }} · Enterprise: {{ $counts['ai_enterprise'] }}</td>
          <td></td>
          <td class="text-right">{{ $counts['total_prompts'] }}</td>
          <td class="text-right">{{ $counts['total_keywords'] }}</td>
          <td class="text-right">Gem. {{ $counts['avg_visibility'] }}%</td>
          <td>{{ $counts['auto_sync_active'] }} actief</td>
        </tr>
      </tfoot>
    </table>
  @endif

</body>
</html>
