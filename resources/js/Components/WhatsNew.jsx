import React from 'react';

const RELEASES = [
  {
    version: 'v2.9.4',
    date: '30 december 2026',
    nieuw: [
      'Project- en pakkettellingen boven het projectenoverzicht: zie in één oogopslag het totaal aantal projecten én het aantal projecten met AI Starter, AI Pro en AI Enterprise (inclusief klikbare pakketfilter en teller in het zijmenu).',
      'Excel- (.xlsx) en PDF-export van het projectenoverzicht: download met één klik een compleet Excel-werkboek (inclusief pakketverdeling-tabblad) of een PDF-rapport in SalesWizard-huisstijl.'
    ],
    verbeterd: [
      'Zoekbalk in het projectenoverzicht filtert nu ook op contactpersoon en e-mailadres, en zowel de Excel- als PDF-export nemen actieve zoek- en pakketfilters netjes over.'
    ],
    opgelost: []
  },
  {
    version: 'v2.9.3',
    date: '28 december 2026',
    nieuw: [
      'Eigenaarsbeveiliging op Auto-sync: wanneer je wekelijkse Auto-sync voor een project aanzet, wordt vastgelegd wie deze heeft ingeschakeld en kan alleen die gebruiker óf een beheerder (admin) Auto-sync weer uitschakelen.'
    ],
    verbeterd: [
      'Direct zichtbaar wie Auto-sync heeft aangezet: zowel op elke projectkaart in het projectenoverzicht ("Auto-sync · door ..."), op de pagina "Project bewerken" als bovenin het projectdashboard zie je meteen welke medewerker of beheerder Auto-sync heeft ingeschakeld.',
      'Vergrendelde Auto-sync status voor andere medewerkers met slot-icoon en duidelijke toelichting in de ?-tooltip, terwijl overige projectgegevens gewoon bewerkbaar blijven.'
    ],
    opgelost: [
      'Auto-sync status en metadata blijven nu ook direct behouden na het verversen van de projectenlijst op de achtergrond.'
    ]
  },
  {
    version: 'v2.9.2',
    date: '17 december 2026',
    nieuw: [
      'Volledig mobiel- en tabletvriendelijke applicatie: GEO Wizard past zich nu automatisch aan op smartphones (vanaf 320px) en tablets, terwijl de vertrouwde desktopweergave boven 1024px behouden blijft.',
      'Uitschuifbaar mobiel navigatiemenu (drawer): op kleinere schermen klapt de zijbalk in en open je deze via de nieuwe hamburger-knop linksboven, compleet met backdrop-overlay, sluitknop en automatisch sluiten bij het kiezen van een pagina of project.',
      'Proportioneel meeschalende 16:9 rapportage-slides: de presentatieslides in de Rapportage-weergave schalen nu automatisch in beeldverhouding mee zodat ze ook op een telefoon als strakke 16:9-slides worden getoond.'
    ],
    verbeterd: [
      'Gestapelde mobiele kaarten voor prompts en projecten: brede promptrijen en projectkaarten schakelen op smalle schermen automatisch over naar overzichtelijke kaarten zonder dat kolommen tegen elkaar drukken.',
      'Dynamische SVG-grafieken en aanraakvriendelijke tooltips: de grafieken "Ontwikkeling over tijd" passen hun canvas en X-aslabels aan op mobiel voor scherpe leesbaarheid, en alle ?-tooltips openen nu ook bij aantikken (tap).',
      'Compacte topbar, horizontaal scrollbare subtabs/datatabellen en geoptimaliseerde modals, rondleiding-popups en inlog-/uitnodigingsschermen (inclusief iOS-zoombeveiliging op invoervelden).'
    ],
    opgelost: [
      'Scrollprobleem op mobiele inlog- en wachtwoord-instelschermen bij geopend schermtoetsenbord opgelost (via 100dvh en verbeterde pagina-overflow).'
    ]
  },
  {
    version: 'v2.9.1',
    date: '16 december 2026',
    nieuw: [
      'Wekelijkse Auto-sync per project: schakel per project met één simpele switch in dat alle actieve prompts en zoektermen automatisch 1× per week (elke 7 dagen) opnieuw worden gescrapet, met behoud van de 0-meting en historie.',
      'Eigen pagina voor "Project bewerken": het aanpassen van een project (domein, pakket, klantlogin/uitnodigingsmail en Auto-sync) opent nu op een volledige, overzichtelijke pagina in plaats van in een popup-modal.',
      'Volledige detailpagina per bron in de Source tracker: klik op een geciteerd domein om op een eigen pagina alle geciteerde URL\'s, bijbehorende prompts en de volledige AI-antwoorden met merkmarkering te bekijken.'
    ],
    verbeterd: [
      'Duidelijkere Source tracker-tabel: de verwarrende kolom "Merken genoemd" en het categorie-schuifje zijn vervangen door "Geciteerd door" (AI-iconen) en "Jouw merk in antwoord" (bijv. 41% · 7/17).',
      'Uniforme paarse grafiekstijl: de grafiek "Ontwikkeling over tijd" bij zowel Prompts en zoektermen als Brand rankings gebruikt nu dezelfde rustige SalesWizard-paarse weergave.',
      'Overzichtelijker projectenoverzicht zonder contactpersoon, maar mét een direct klikbare websitelink (opent in een nieuw tabblad) en een ?-tooltip bij Auto-sync.',
      'Uitgebreide uitleg over de Source tracker en de groene, oranje en rode AI-ringkleuren toegevoegd aan de inline legenda, Help & legenda en de downloadbare Begrippenlijst-PDF.',
      'AI Prompt Research is voorlopig uit het menu gehaald voor een rustigere navigatie.'
    ],
    opgelost: [
      'Dubbel pijltje bij de categorie-dropdown in de Source tracker opgelost.'
    ]
  },
  {
    version: 'v2.9',
    date: '9 december 2026',
    nieuw: [
      'Source tracker: een nieuwe pagina in het menu die laat zien welke websites en pagina\'s ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude als bron gebruiken in hun antwoorden.',
      'Per bron zie je precies waar hij vandaan komt: welke AI hem citeert, via welke prompts, welke pagina\'s worden aangehaald, welke merken in die antwoorden genoemd worden en in hoeveel % van die antwoorden jouw merk ook genoemd wordt.',
      'Overzicht van broncategorieën (o.a. eigen website, concurrenten, gidsen & reviewplatformen, social media, nieuws) en contenttypes (landingspagina, lijst/vergelijking, gids, reviews, bedrijfsprofiel).',
      'Herkomst per AI-zoekmachine met de meest gebruikte domeinen per AI, plus filters op periode, AI-zoekmachine en zoekterm en een CSV-export.'
    ],
    verbeterd: [
      'Categorieën worden automatisch herkend; medewerkers kunnen de categorie per domein handmatig aanpassen en met één schakelaar tussen eigen en automatische indeling wisselen.'
    ],
    opgelost: []
  },
  {
    version: 'v2.8',
    date: '9 december 2026',
    nieuw: [
      'Wachtwoord vergeten & uitnodigingsmails: gebruikers kunnen op het inlogscherm zelf een wachtwoordreset aanvragen, en bij het aanmaken of bijwerken van klanten en medewerkers kun je een uitnodigingsmail sturen zodat zij zelf hun wachtwoord instellen.',
      'Projectbrede grafiek "Ontwikkeling over tijd" en samenvattingsbalk: zie boven het promptoverzicht direct het verloop van je AI-zichtbaarheid en gemiddelde positie ten opzichte van de 0-meting, inclusief een korte toelichting op de grootste verschuiving.',
      '6 LLM-iconen per AI-zoekmachine en verloop-sparkline per prompt: zie aan de icoontjes (ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude) direct in welke AI\'s het merk in kleur oplicht, waar het niet wordt genoemd (grijs) en of er een meting ontbreekt (gestreept).',
      'Uitklapbaar 3-koloms detailpaneel per prompt: bekijk met één klik de status en het volledige antwoord per AI, de top 3 vaakst genoemde concurrenten en de bronnen die de AI raadpleegt.'
    ],
    verbeterd: [
      'Volledig vernieuwd, rustig dashboardontwerp: een strakke witte sidebar op een lichte achtergrond met vlakke kaarten, waarbij het Saleswizard-paars terugkomt in iconen, knoppen en actieve accenten.',
      'Betekenisvollere kerncijfers: het oude "Vermeld in AI"-getal en "Losse prompts" zijn vervangen door AI-zichtbaarheid (%), Gemiddelde positie, Prompts met vermelding en Andere merken genoemd — elk vergeleken met de 0-meting.',
      'Prompts gegroepeerd in losse tabelkaarten per zoekterm met een eigen subtotaal, gemiddelde positie en duidelijke trendindicatie (▲ groen, ▼ rood, = gelijk) in plaats van dubbele breuken.',
      'Score-afhankelijke randkleuren rond de genoemde AI-iconen (sterk, matig of beperkt) en uniforme weergave van alle posities met één decimaal (bijv. #3,0 en #2,8).'
    ],
    opgelost: [
      'Bij het aanmaken van een klantaccount wordt niet langer automatisch het eerste project vooraf aangevinkt.',
      'Dubbele legendaknoppen verwijderd en pakketlabels (AI Starter, AI Pro en AI Enterprise) overal in de bovenbalk en projectweergave gelijkgetrokken.'
    ]
  },
  {
    version: 'v2.7',
    date: '1 december 2026',
    nieuw: [
      'Duidelijke visuele grafiek bij Nulmeting & resultaten historie: zie zowel per prompt als per zoekterm in één oogopslag het verloop van je AI-zichtbaarheid (%) en gemiddelde AI-positie.',
      'Uitleg-tooltips bij alle begrippen en tabelkolommen: ga met je muis op het ?-icoontje staan bij Keyword, Rank, Share of Voice, Position, Search Volume, Top Brands en Citations voor directe uitleg.',
      'Uitgebreide Legenda & Begrippenlijst toegevoegd: bekijk direct in de tool een heldere uitleg van alle termen, scores en statusbolletjes.',
      'Downloadbare Begrippenlijst-PDF in SalesWizard-huisstijl: download met één klik een nette PDF om mee te sturen naar klanten, of kopieer de tekst direct naar je klembord.'
    ],
    verbeterd: [
      'Duidelijkere Vermeld-status op prompts: het label toont nu los van elkaar in hoeveel AI-zoekmachines je voorkomt én op welke plek (bijv. "Vermeld · 1/6 AI (Pos. #3)" in plaats van het verwarrende "Vermeld (3)").',
      'Live Nederlandse Google-zoekvolumes gekoppeld: bij zowel nieuwe als bestaande zoektermen wordt nu automatisch het echte maandelijkse zoekvolume in Nederland getoond (of "< 10" bij hele specifieke nichetermen).',
      'Zuiverdere Google-zoekresultaten en concurrentiedata: vertekende of generieke bot-resultaten (zoals irrelevante webwarenhuizen) worden nu automatisch uitgefilterd en vervangen door échte Nederlandse zoekresultaten.',
      'De hele applicatie sluit nu aan op de SalesWizard-huisstijl (diep paars en mintgroen) in combinatie met rustige, overzichtelijke witte schermen en een ruimere bovenbalk.'
    ],
    opgelost: [
      'Opgelost dat Search Volume bij zoektermen altijd vaststond op de standaardwaarde 100.',
      'Opgelost dat bij samengestelde domeinnamen (zoals met "loodgieter" of "parket") ook andere generieke domeinen per ongeluk als eigen merk werden gemarkeerd in de concurrentielijst.'
    ]
  },
  {
    version: 'v2.6',
    date: '26 november 2026',
    nieuw: [
      'Gebruikersbeheer toegevoegd: je kunt nu zelf collega\'s (medewerkers) én klantaccounts aanmaken en uitnodigen.',
      'Eigen klantomgeving: klanten die inloggen zien alleen hun eigen project en resultaten, nooit die van andere klanten.',
      'Knop "Alle prompts opnieuw scrapen" toegevoegd: meet in één klik alle prompts van een klant opnieuw door, terwijl de 0-meting en historie gewoon bewaard blijven.',
      'Deze What\'s New-pagina toegevoegd zodat het team direct ziet wat er nieuw is in de tool.'
    ],
    verbeterd: [
      'Rustigere vormgeving door de hele tool heen: minder felle kleuren en drukke blokjes, zodat cijfers en merkvermeldingen prettiger lezen.',
      'Overzichtelijkere historie bij de nulmeting: je ziet nu op één rustige tijdlijn hoe de zichtbaarheid zich per meetmoment ontwikkelt.',
      'Duidelijker kostenoverzicht: je ziet nu precies wat de AI-metingen kosten per klantproject en per AI-kanaal, inclusief het actuele tegoed.'
    ],
    opgelost: [
      'Oude, niet meer gebruikte AI-kostenposten zijn verwijderd uit het kostenoverzicht zodat bedragen weer één-op-één kloppen.'
    ]
  },
  {
    version: 'v2.5',
    date: '26 november 2026',
    nieuw: [
      'Duidelijke voortgangsbalk bij metingen: zodra je prompts laat meten, zie je nu zowel bovenin als per prompt hoe ver de meting is (in procenten).'
    ],
    verbeterd: [
      'Resultaten verversen nu vanzelf op het scherm zolang een meting loopt — je hoeft de pagina tussendoor niet meer zelf te herladen.'
    ],
    opgelost: [
      'Metingen in ChatGPT en Google Gemini lopen niet meer vast bij langere of complexere zoekvragen.',
      'Bij het opnieuw meten van bestaande prompts blijft de voortgangsindicator nu netjes zichtbaar tot alle AI-zoekmachines klaar zijn.'
    ]
  },
  {
    version: 'v2.4',
    date: '24 november 2026',
    nieuw: [
      'Klantklare PDF-rapportage (presentatieformaat): download direct een strakke rapportage met groeicijfers t.o.v. de 0-meting, resultaten per AI-zoekmachine en concurrentievergelijking.'
    ],
    verbeterd: [
      'Het projectenoverzicht toont nu direct hoeveel actieve prompts een klant heeft lopen.',
      'Flexibeler werken met prompts: je kunt nu losse vragen toevoegen zonder verplichte zoekterm en ook boven het standaardpakket doorwerken.'
    ],
    opgelost: [
      'Genoemde bronnen en websites in AI-antwoorden zijn nu direct klikbaar en concurrenten worden nauwkeuriger herkend.'
    ]
  }
];

const SectionBlock = ({ label, items }) => {
  if (!items || items.length === 0) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <div style={{
        fontSize: '12px',
        fontWeight: 600,
        color: '#18181b',
        letterSpacing: '0.1px'
      }}>
        {label}
      </div>
      <ul style={{
        margin: 0,
        paddingLeft: '18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
        color: '#475569',
        fontSize: '13.5px',
        lineHeight: 1.6
      }}>
        {items.map((text, idx) => (
          <li key={idx}>{text}</li>
        ))}
      </ul>
    </div>
  );
};

export default function WhatsNew({ currentUser }) {
  const isStaff = currentUser?.role === 'medewerker' || currentUser?.role === 'admin';

  if (!isStaff) {
    return (
      <div style={{ padding: '64px 24px', textAlign: 'center', color: '#64748b' }}>
        Deze pagina is uitsluitend beschikbaar voor medewerkers.
      </div>
    );
  }

  return (
    <div className="fade-in page-shell" style={{ padding: '32px 36px 64px', backgroundColor: '#F6F6F9', minHeight: '100%' }}>
      <div style={{ maxWidth: '820px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>

        <div>
          <h2 style={{ fontSize: 'clamp(22px, 4vw, 28px)', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.02em', margin: 0 }}>
            What&apos;s new
          </h2>
          <p style={{ fontSize: '14px', color: '#5E5C6E', margin: '6px 0 0 0' }}>
            Overzicht van nieuwe functies, verbeteringen en opgeloste punten in GEO Wizard.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {RELEASES.map((rel) => (
            <div
              key={rel.version}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                borderRadius: '12px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E6E5EE'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{
                  fontSize: '13px',
                  fontWeight: 600,
                  color: '#440099',
                  backgroundColor: '#F4F1FD',
                  border: '1px solid #DCD7FA',
                  padding: '2px 10px',
                  borderRadius: '999px'
                }}>
                  {rel.version}
                </span>
                <span style={{ fontSize: '13px', color: '#6B6979' }}>
                  {rel.date}
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <SectionBlock label="Nieuw" items={rel.nieuw} />
                <SectionBlock label="Verbeterd" items={rel.verbeterd} />
                <SectionBlock label="Opgelost" items={rel.opgelost} />
              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
