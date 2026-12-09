<!DOCTYPE html>
<html lang="nl">
<head>
  <meta charset="UTF-8">
  <title>SalesWizard GEO Wizard — Help en legenda</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 26pt 34pt 32pt 34pt;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0;
      font-family: 'DejaVu Sans', sans-serif;
      color: #1C1B22;
      font-size: 9pt;
      line-height: 1.46;
      background-color: #ffffff;
    }
    .header-banner {
      background-color: #3E008D;
      color: #ffffff;
      padding: 18pt 22pt 16pt 22pt;
      border-radius: 8pt;
      margin-bottom: 14pt;
    }
    .header-top {
      margin-bottom: 9pt;
    }
    .header-title {
      font-size: 16.5pt;
      font-weight: bold;
      color: #ffffff;
      margin: 0;
      line-height: 1.2;
    }
    .header-accent {
      width: 48pt;
      height: 3pt;
      background-color: #3CC896;
      margin: 7pt 0 7pt 0;
    }
    .header-subtitle {
      font-size: 9.2pt;
      color: #F3EEFA;
      margin: 0;
    }
    .section-heading {
      font-size: 9.5pt;
      font-weight: bold;
      color: #440099;
      margin: 12pt 0 6pt 0;
      padding-bottom: 3.5pt;
      border-bottom: 1.2pt solid #E6E5EE;
    }
    .legend-box {
      background-color: #FAFAFC;
      border: 1pt solid #DCD7FA;
      border-radius: 7pt;
      padding: 8pt 11pt;
      margin-bottom: 9pt;
      page-break-inside: avoid;
    }
    .legend-table {
      width: 100%;
      border-collapse: collapse;
    }
    .legend-table td {
      padding: 4.5pt 4pt;
      vertical-align: top;
      border-bottom: 0.5pt solid #EEEDF3;
      font-size: 8.6pt;
      color: #5E5C6E;
    }
    .legend-table tr:last-child td {
      border-bottom: none;
    }
    .chip {
      display: inline-block;
      padding: 2pt 6.5pt;
      border-radius: 4pt;
      font-size: 8pt;
      font-weight: bold;
      border: 0.8pt solid #E6E5EE;
      background-color: #ffffff;
      color: #1C1B22;
      white-space: nowrap;
    }
    .chip-green {
      background-color: #EAF6F0;
      border-color: #12805C;
      color: #0B5E43;
    }
    .chip-amber {
      background-color: #FFF7E8;
      border-color: #D97706;
      color: #92400E;
    }
    .chip-red {
      background-color: #FEF2F2;
      border-color: #B42318;
      color: #B42318;
    }
    .chip-purple {
      background-color: #F4F1FD;
      border-color: #DCD7FA;
      color: #440099;
    }
    .term-card {
      border: 0.8pt solid #E6E5EE;
      border-radius: 6pt;
      padding: 6.5pt 10pt;
      margin-bottom: 5pt;
      background-color: #ffffff;
      page-break-inside: avoid;
    }
    .term-title {
      font-size: 9.2pt;
      font-weight: bold;
      color: #1C1B22;
      margin: 0 0 1.5pt 0;
    }
    .term-desc {
      font-size: 8.6pt;
      color: #5E5C6E;
      margin: 0;
    }
    .footer {
      position: fixed;
      bottom: -18pt;
      left: 0;
      right: 0;
      border-top: 0.8pt solid #E6E5EE;
      padding-top: 5pt;
      font-size: 7.8pt;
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
@endphp

  <div class="footer">
    <table class="footer-table">
      <tr>
        <td align="left">SalesWizard · GEO Wizard — Help en legenda</td>
        <td align="right">www.saleswizard.nl</td>
      </tr>
    </table>
  </div>

  <!-- Header -->
  <div class="header-banner">
    <div class="header-top">
      <img src="{{ $whiteLogoUri }}" width="138" height="28" alt="SalesWizard"/>
    </div>
    <h1 class="header-title">GEO Wizard — Help en legenda</h1>
    <div class="header-accent"></div>
    <p class="header-subtitle">
      Heldere uitleg van de 6 AI-iconen, kleurringen, kerncijfers, Source tracker en begrippen in jouw AI-zichtbaarheidsdashboard.
    </p>
  </div>

  <!-- Visuele Legenda -->
  <div class="section-heading">Visuele legenda (AI-iconen, kleuren en symbolen)</div>
  <div class="legend-box">
    <table class="legend-table">
      <tr>
        <td width="34%"><span class="chip">6 AI-iconen (Vermeld per AI)</span></td>
        <td width="66%">Elk icoon staat voor één AI-zoekmachine (<strong>ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude</strong>). In kleur = genoemd; grijs/gedimd = niet genoemd; gestreepte cirkel = niet gemeten (telt niet negatief mee).</td>
      </tr>
      <tr>
        <td>
          <span class="chip chip-green">&ge;60%</span>
          <span class="chip chip-amber">30&ndash;59%</span>
          <span class="chip chip-red">&lt;30%</span>
        </td>
        <td><strong>Groene, oranje of rode ring bij Vermeld per AI</strong>: alleen AI&rsquo;s waarin jouw merk genoemd wordt krijgen een gekleurde ring (niet-genoemde AI&rsquo;s zijn grijs). Alle genoemde bolletjes op dezelfde rij krijgen dezelfde kleur op basis van de totaalscore van die prompt: <strong>groen</strong> = sterk (&ge;60%, bijv. 4&ndash;6 van 6 AI&rsquo;s), <strong>oranje</strong> = matig (30&ndash;59%, bijv. 2&ndash;3 van 6), <strong>rood</strong> = beperkt (&lt;30%, bijv. 1 van 6).</td>
      </tr>
      <tr>
        <td><span class="chip">#2,8 &amp; Verloop</span></td>
        <td>Positie (altijd met 1 decimaal) toont jouw gemiddelde aanbevelingsplek in het AI-antwoord (<strong>#1,0</strong> = helemaal bovenaan). Het lijntje ernaast toont het verloop over de meetmomenten.</td>
      </tr>
      <tr>
        <td>
          <span class="chip chip-green">&blacktriangle; 2 &rarr; 4 AI&rsquo;s</span>
          <span class="chip chip-red">&blacktriangledown; 5 &rarr; 3 AI&rsquo;s</span>
        </td>
        <td><strong>t.o.v. 0-meting</strong>: laat direct zien of jouw merk door meer (&blacktriangle; groen), minder (&blacktriangledown; rood) of evenveel (= gelijk) AI-zoekmachines wordt genoemd als bij de start.</td>
      </tr>
      <tr>
        <td><span class="chip chip-purple">Uitklaprij (3 kolommen)</span></td>
        <td>Klik op een prompt-rij voor het resultaat en volledige antwoord per AI, de top 3 concurrenten die in plaats van jou genoemd worden, en de bronwebsites die de AI gebruikt.</td>
      </tr>
    </table>
  </div>

  <!-- 1. Kerncijfers -->
  <div class="section-heading">1. Kerncijfers bovenaan het dashboard</div>

  <div class="term-card">
    <p class="term-title">AI-zichtbaarheid (%)</p>
    <p class="term-desc">Het percentage van alle uitgevoerde AI-metingen waarin jouw merk wordt genoemd (totaal aantal vermeldingen gedeeld door totaal aantal metingen over alle 6 AI-zoekmachines), inclusief het verschil in % t.o.v. de 0-meting.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Gemiddelde positie (bijv. #1,0 of #3,2)</p>
    <p class="term-desc">De gemiddelde plek binnen de AI-antwoorden op de momenten dat jouw merk genoemd wordt. #1,0 betekent altijd als allereerste aanbevolen; hoe lager het getal, hoe beter.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Prompts met vermelding (bijv. 5 van 6)</p>
    <p class="term-desc">Bij hoeveel van de gemonitorde klantvragen jouw merk door minimaal één van de 6 AI-zoekmachines wordt genoemd.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Andere merken genoemd</p>
    <p class="term-desc">Het gemiddeld aantal andere bedrijven en concurrenten dat per zoekvraag door de AI-zoekmachines in hun antwoorden wordt genoemd.</p>
  </div>

  <!-- 2. Prompts, zoektermen & 0-meting -->
  <div class="section-heading">2. Prompts, zoektermen en 0-meting</div>

  <div class="term-card">
    <p class="term-title">Prompt</p>
    <p class="term-desc">Een volledige, natuurlijke vraag zoals een klant die stelt aan ChatGPT of Google AI (bijv. &ldquo;Welke hovenier in Velp heeft goede recensies?&rdquo;). Prompts vormen de kern van elke AI-meting.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Zoekterm &amp; Plek in ranglijst</p>
    <p class="term-desc">Het onderwerp waaronder bijbehorende prompts in een eigen tabelkaart worden gegroepeerd. Op het tabblad <em>Zoektermen en concurrenten</em> zie je bovendien jouw plek op de concurrentieranglijst (#1 = het vaakst genoemd door AI) en het maandelijkse Google-zoekvolume.</p>
  </div>

  <div class="term-card">
    <p class="term-title">0-meting &amp; Ontwikkeling over tijd</p>
    <p class="term-desc">De allereerste meting wordt bewaard als vast startpunt (0-meting). In de grafiek <em>Ontwikkeling over tijd</em> en in de PDF-rapportage zie je precies hoe de zichtbaarheid en positie sindsdien zijn gegroeid.</p>
  </div>

  <!-- 3. Concurrentie & Bronnen -->
  <div class="section-heading">3. Concurrenten en gebruikte bronnen</div>

  <div class="term-card">
    <p class="term-title">Vaakst genoemd in plaats van jou</p>
    <p class="term-desc">De top 3 concurrerende bedrijven die bij een prompt het vaakst door de AI-zoekmachines worden aanbevolen wanneer jouw rij is uitgeklapt.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Bronnen die de AI gebruikt</p>
    <p class="term-desc">De specifieke webpagina&rsquo;s, gidsen en reviewsites die AI-zoekmachines raadplegen en citeren om hun antwoord te onderbouwen (inclusief hoe vaak een bron terugkomt, bijv. 4&times;).</p>
  </div>

  <!-- 4. Source tracker -->
  <div class="section-heading">4. Source tracker (bronnen en citaties)</div>

  <div class="term-card">
    <p class="term-title">Source tracker</p>
    <p class="term-desc">Overzicht van alle websites (domeinen) en specifieke webpagina&rsquo;s waar AI-zoekmachines in hun antwoorden naar verwijzen als bron, inclusief verdeling per AI, broncategorie en contenttype.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Keer geciteerd en aandeel (%)</p>
    <p class="term-desc">Hoe vaak een domein als bron-URL in gemeten AI-antwoorden is aangehaald en welk percentage dat is van alle citaties. E&eacute;n AI-antwoord kan meerdere pagina&rsquo;s van hetzelfde domein tegelijk citeren (bijvoorbeeld meerdere overzichtspagina&rsquo;s op Werkspot).</p>
  </div>

  <div class="term-card">
    <p class="term-title">Geciteerd door</p>
    <p class="term-desc">Laat met AI-iconen zien welke AI-zoekmachines (zoals ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude) dit domein als bron hebben aangehaald.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Jouw merk in antwoord (%)</p>
    <p class="term-desc">In hoeveel van de unieke AI-antwoorden met deze bron jouw merk ook wordt genoemd (bijvoorbeeld 41% (7/17)). Let op: dit betekent niet automatisch dat jouw merk op die bronwebsite zelf staat &mdash; een AI kan bijvoorbeeld een overzicht of prijsindicatie van Werkspot citeren en in datzelfde antwoord jouw bedrijf aanbevelen op basis van je Google-reviews of eigen website. Klik op een domein om de detailpagina te openen en per prompt het volledige AI-antwoord te lezen.</p>
  </div>

  <div class="term-card">
    <p class="term-title">Aandeel eigen website en broncategorie&euml;n</p>
    <p class="term-desc">Welk deel van alle AI-citaties rechtstreeks naar jouw eigen domein verwijst versus externe bronnen zoals gidsen &amp; reviewplatformen, concurrenten, redactionele sites of webshops. Categorie&euml;n worden automatisch herkend en zijn per domein aan te passen.</p>
  </div>

</body>
</html>
