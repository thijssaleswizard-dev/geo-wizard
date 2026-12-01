<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <title>SalesWizard GEO Wizard — Begrippenlijst &amp; Legenda</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 28pt 36pt 34pt 36pt;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'DejaVu Sans', sans-serif;
      color: #0f172a;
      font-size: 9.4pt;
      line-height: 1.48;
      background-color: #ffffff;
    }
    .header-banner {
      background-color: #14002d;
      color: #ffffff;
      padding: 20pt 24pt 18pt 24pt;
      border-radius: 8pt;
      margin-bottom: 16pt;
    }
    .header-top {
      margin-bottom: 10pt;
    }
    .header-title {
      font-size: 18pt;
      font-weight: bold;
      color: #ffffff;
      margin: 0;
      line-height: 1.2;
    }
    .header-accent {
      width: 48pt;
      height: 3pt;
      background-color: #47ca9b;
      margin: 8pt 0 8pt 0;
    }
    .header-subtitle {
      font-size: 9.5pt;
      color: #e2dcf0;
      margin: 0;
    }
    .section-heading {
      font-size: 9.5pt;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.6pt;
      color: #440099;
      margin: 14pt 0 7pt 0;
      padding-bottom: 4pt;
      border-bottom: 1.5pt solid #ede5fa;
    }
    .legend-box {
      background-color: #f8fafc;
      border: 1pt solid #e2e8f0;
      border-radius: 6pt;
      padding: 10pt 12pt;
      margin-bottom: 10pt;
      page-break-inside: avoid;
    }
    .legend-table {
      width: 100%;
      border-collapse: collapse;
    }
    .legend-table td {
      padding: 5pt 4pt;
      vertical-align: middle;
      border-bottom: 0.5pt solid #eef2f6;
      font-size: 8.8pt;
      color: #334155;
    }
    .legend-table tr:last-child td {
      border-bottom: none;
    }
    .chip {
      display: inline-block;
      padding: 2.5pt 7pt;
      border-radius: 4pt;
      font-size: 8.2pt;
      font-weight: bold;
      border: 0.8pt solid #dce3ec;
      background-color: #ffffff;
      color: #0f172a;
      white-space: nowrap;
    }
    .chip-muted {
      background-color: #f1f5f9;
      color: #64748b;
      font-weight: normal;
    }
    .dot-green {
      display: inline-block;
      width: 5.5pt;
      height: 5.5pt;
      border-radius: 3pt;
      background-color: #47ca9b;
      margin-right: 4pt;
      vertical-align: middle;
    }
    .dot-red {
      display: inline-block;
      width: 5.5pt;
      height: 5.5pt;
      border-radius: 3pt;
      background-color: #ef4444;
      margin-right: 4pt;
      vertical-align: middle;
    }
    .term-card {
      border: 0.8pt solid #e2e8f0;
      border-radius: 5pt;
      padding: 7.5pt 11pt;
      margin-bottom: 6pt;
      background-color: #ffffff;
      page-break-inside: avoid;
    }
    .term-title {
      font-size: 9.6pt;
      font-weight: bold;
      color: #14002d;
      margin: 0 0 2pt 0;
    }
    .term-desc {
      font-size: 8.9pt;
      color: #475569;
      margin: 0;
    }
    .footer {
      position: fixed;
      bottom: -18pt;
      left: 0;
      right: 0;
      border-top: 0.8pt solid #e2e8f0;
      padding-top: 6pt;
      font-size: 8pt;
      color: #64748b;
    }
    .footer-table {
      width: 100%;
      border-collapse: collapse;
    }
  </style>
</head>
<body>
@php
  $whiteLogoSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="165" height="28" viewBox="0 0 180 32">
    <path d="M11 4 L17 19 L23 16 L18 3 Z" fill="#ffffff"/>
    <path d="M5 17 C6 24, 15 27, 23 23 C25 22, 26 19, 25 17 C22 21, 14 23, 9 18 Z" fill="#47ca9b"/>
    <path d="M23 4 L24 7 L27 8 L24 9 L23 12 L22 9 L19 8 L22 7 Z" fill="#47ca9b"/>
    <text x="33" y="22" font-family="DejaVu Sans, sans-serif" font-size="18" font-weight="bold" fill="#ffffff">SalesWizard</text>
  </svg>';
  $whiteLogoB64 = base64_encode($whiteLogoSvg);
@endphp

  <div class="footer">
    <table class="footer-table">
      <tr>
        <td align="left">SalesWizard · GEO Wizard Begrippenlijst &amp; Legenda</td>
        <td align="right">www.saleswizard.nl</td>
      </tr>
    </table>
  </div>

  <!-- Header -->
  <div class="header-banner">
    <div class="header-top">
      <img src="data:image/svg+xml;base64,{{ $whiteLogoB64 }}" width="150" height="26" alt="SalesWizard"/>
    </div>
    <h1 class="header-title">GEO Wizard — Begrippenlijst &amp; Legenda</h1>
    <div class="header-accent"></div>
    <p class="header-subtitle">
      Heldere uitleg van alle termen, scores en statuslabels in uw AI-zichtbaarheidsdashboard.
    </p>
  </div>

  <!-- Visuele Legenda -->
  <div class="section-heading">Visuele Legenda (Labels &amp; Statussen)</div>
  <div class="legend-box">
    <table class="legend-table">
      <tr>
        <td width="34%"><span class="chip"><span class="dot-green"></span>Vermeld (#1)</span></td>
        <td width="66%">Uw merk wordt genoemd in het AI-antwoord. Het getal toont uw plek in de aanbevelingsvolgorde (#1 = als eerste genoemd).</td>
      </tr>
      <tr>
        <td><span class="chip chip-muted">Niet vermeld</span></td>
        <td>De AI-zoekmachine heeft de vraag beantwoord, maar uw bedrijfsnaam of website komt niet voor in het antwoord.</td>
      </tr>
      <tr>
        <td><span class="chip chip-muted">0-meting: #2 · 4 merken · 6 bronnen</span></td>
        <td>Toont uw startpositie bij de nulmeting, het aantal genoemde bedrijven en het aantal geraadpleegde bronwebsites.</td>
      </tr>
      <tr>
        <td><span class="chip"><span class="dot-red"></span>Niet gemeten / Mislukt</span></td>
        <td>Een AI-zoekmachine reageerde tijdelijk niet tijdens de meting. Dit telt <strong>niet</strong> negatief mee in uw score.</td>
      </tr>
    </table>
  </div>

  <!-- 1. Basisbegrippen -->
  <div class="section-heading">1. Basisbegrippen</div>

  <div class="term-card">
    <p class="term-title">GEO (Generative Engine Optimization)</p>
    <p class="term-desc">Het optimaliseren van uw online zichtbaarheid zodat AI-zoekmachines (zoals ChatGPT, Google Gemini en Perplexity) uw bedrijf actief aanbevelen en als betrouwbare bron citeren.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Prompt</p>
    <p class="term-desc">Een volledige, natuurlijke vraag zoals een potentiële klant die stelt aan een AI-assistent (bijv. &ldquo;Welke specialist is een betrouwbare keuze voor duurzame ventilatie?&rdquo;). Prompts vormen de kern van elke AI-meting.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Losse prompt</p>
    <p class="term-desc">Een zelfstandige AI-zoekvraag die los wordt gemonitord, zonder dat deze gekoppeld hoeft te zijn aan een klassiek Google-zoekwoord.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Zoekterm (Keyword)</p>
    <p class="term-desc">Een traditioneel zoekwoord uit Google. Hiermee volgen we uw organische Google-positie en het maandelijkse zoekvolume, en kunnen we bijbehorende AI-prompts overzichtelijk groeperen.</p>
  </div>

  <div class="term-card">
    <p class="term-title">AI-zoekmachines (AI Engines)</p>
    <p class="term-desc">Elke prompt wordt getest in 6 toonaangevende AI-platformen: <strong>ChatGPT</strong>, <strong>Google Gemini</strong>, <strong>Google AI Overviews</strong>, <strong>Google AI Mode</strong>, <strong>Perplexity</strong> en <strong>Claude</strong>.</p>
  </div>

  <!-- 2. Scores & Posities -->
  <div class="section-heading">2. Scores &amp; Posities</div>

  <div class="term-card">
    <p class="term-title">0-meting (Nulmeting)</p>
    <p class="term-desc">De allereerste meting van uw project of prompt. Dit startpunt blijft altijd bewaard zodat u in de tijdlijn en rapportages direct ziet hoeveel uw zichtbaarheid groeit.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Share of Voice (SoV %)</p>
    <p class="term-desc">Het percentage van de gemeten AI-antwoorden waarin uw merk wordt genoemd. Bevelen 3 van de 6 AI-zoekmachines uw bedrijf aan? Dan bedraagt uw Share of Voice 50%.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Rank (bijv. #1, #2)</p>
    <p class="term-desc">Uw plek op de totale merkranglijst ten opzichte van concurrenten voor die zoekterm, gesorteerd op Share of Voice. Rank #1 betekent dat uw bedrijf van alle partijen het vaakst door de AI-zoekmachines wordt genoemd.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Position (bijv. 1.0, 2.5)</p>
    <p class="term-desc">De gemiddelde plek <strong>binnen</strong> een AI-antwoord op de momenten dat uw merk wordt genoemd (1.0 = altijd als allereerste in het antwoord aanbevolen). U kunt dus bijvoorbeeld Rank #3 staan qua totaal aantal vermeldingen, maar wél Position 1.0 hebben wanneer een AI u noemt.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Search Volume (Zoekvolume)</p>
    <p class="term-desc">Schatting van het gemiddeld aantal maandelijkse zoekopdrachten in Google Nederland op een zoekterm.</p>
  </div>

  <!-- 3. Bronnen & Metingen -->
  <div class="section-heading">3. Bronnen, Concurrentie &amp; Metingen</div>

  <div class="term-card">
    <p class="term-title">Merken / Top Brands</p>
    <p class="term-desc">Alle bedrijven en concurrenten die door de AI-zoekmachines in dezelfde antwoorden worden genoemd of vergeleken met uw merk.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Bronnen (Citations / Sources)</p>
    <p class="term-desc">De specifieke webpagina&rsquo;s, artikelen en reviewsites die een AI-zoekmachine raadpleegt en als klikbare bronvermelding meestuurt om haar antwoord te onderbouwen.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Scrapen / Opnieuw scrapen</p>
    <p class="term-desc">Het live opvragen van actuele antwoorden en merkposities bij alle AI-zoekmachines. Bij opnieuw scrapen worden alle actuele scores ververst terwijl uw 0-meting en historie bewaard blijven.</p>
  </div>

</body>
</html>
