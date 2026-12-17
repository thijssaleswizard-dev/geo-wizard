import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen, X, ChevronRight, ChevronLeft,
  Play, CheckCircle2, Sparkles, Copy, Check, Download
} from 'lucide-react';

const MINI_AI_DOMAINS = [
  { id: 'chatgpt', name: 'ChatGPT', domain: 'openai.com' },
  { id: 'gemini', name: 'Gemini', domain: 'gemini.google.com' },
  { id: 'aioverviews', name: 'AI Overviews', domain: 'google.com' },
  { id: 'aimode', name: 'AI Mode', domain: null },
  { id: 'perplexity', name: 'Perplexity', domain: 'perplexity.ai' },
  { id: 'claude', name: 'Claude', domain: 'claude.ai' }
];

const renderMiniAiIcon = (id, domain, size = 12, muted = false) => {
  if (id === 'aimode') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        style={{
          display: 'block',
          filter: muted ? 'grayscale(100%)' : 'none',
          opacity: muted ? 0.3 : 1
        }}
      >
        <circle cx="10.5" cy="10.5" r="7" stroke="#4285F4" strokeWidth="2.4" />
        <line x1="15.7" y1="15.7" x2="21" y2="21" stroke="#34A853" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M10.5 6.3L11.65 9.35L14.7 10.5L11.65 11.65L10.5 14.7L9.35 11.65L6.3 10.5L9.35 9.35L10.5 6.3Z"
          fill="#FBBC05"
        />
      </svg>
    );
  }
  return (
    <img
      src={`https://www.google.com/s2/favicons?domain=${domain}&sz=48`}
      alt=""
      style={{
        width: size,
        height: size,
        borderRadius: '3px',
        objectFit: 'contain',
        display: 'block',
        filter: muted ? 'grayscale(100%)' : 'none',
        opacity: muted ? 0.34 : 1
      }}
    />
  );
};

const LEGEND_STATUS_ITEMS = [
  {
    badge: (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        {MINI_AI_DOMAINS.map((eng, idx) => {
          const isMentioned = idx < 4;
          const isUnmeasured = idx === 5;
          return (
            <span
              key={eng.id}
              title={eng.name}
              style={{
                width: '21px',
                height: '21px',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isUnmeasured ? 'transparent' : (isMentioned ? '#EAF6F0' : '#F8F8FB'),
                border: isUnmeasured
                  ? '1.5px dashed #C9C7D4'
                  : (isMentioned ? '1.5px solid #12805C' : '1px solid #E2E0EC'),
                boxSizing: 'border-box'
              }}
            >
              {renderMiniAiIcon(eng.id, eng.domain, 12, !isMentioned)}
            </span>
          );
        })}
      </span>
    ),
    plainLabel: '6 AI-iconen (Vermeld per AI)',
    meaning: 'Elk icoon staat voor één AI-zoekmachine (ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude). In kleur met gekleurde rand = genoemd; grijs/gedimd = niet genoemd; gestreepte cirkel = niet gemeten (telt niet negatief mee).'
  },
  {
    badge: (
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', fontWeight: 500 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#0B5E43' }}>
          <span style={{ width: '20px', height: '20px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#EAF6F0', border: '1.5px solid #12805C', boxSizing: 'border-box' }}>
            {renderMiniAiIcon('chatgpt', 'openai.com', 11, false)}
          </span>
          ≥60%
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#92400E' }}>
          <span style={{ width: '20px', height: '20px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF7E8', border: '1.5px solid #D97706', boxSizing: 'border-box' }}>
            {renderMiniAiIcon('chatgpt', 'openai.com', 11, false)}
          </span>
          30–59%
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#B42318' }}>
          <span style={{ width: '20px', height: '20px', borderRadius: '50%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FEF2F2', border: '1.5px solid #B42318', boxSizing: 'border-box' }}>
            {renderMiniAiIcon('chatgpt', 'openai.com', 11, false)}
          </span>
          &lt;30%
        </span>
      </span>
    ),
    plainLabel: 'Groene, oranje of rode ring bij Vermeld per AI',
    meaning: 'Alleen AI\'s waarin jouw merk genoemd wordt krijgen een gekleurde ring (niet-genoemde AI\'s zijn grijs). Alle genoemde AI-bolletjes op dezelfde rij krijgen dezelfde kleur op basis van hoe sterk die hele prompt scoort: groen = sterk (genoemd in ≥60% van de gemeten AI\'s, bijv. 4–6 van 6), oranje = matig (30–59%, bijv. 2–3 van 6), rood = beperkt (<30%, bijv. 1 van 6).'
  },
  {
    badge: (
      <span style={{
        fontSize: '12px',
        fontWeight: 500,
        color: '#1C1B22',
        backgroundColor: '#FFFFFF',
        border: '1px solid #E6E5EE',
        padding: '3px 10px',
        borderRadius: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        whiteSpace: 'nowrap'
      }}>
        <span>#2,8</span>
        <svg width="38" height="14" viewBox="0 0 38 14" aria-hidden="true">
          <polyline fill="none" stroke="#12805C" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" points="1,11 13,9 25,6 37,3" />
        </svg>
      </span>
    ),
    plainLabel: 'Positie (#2,8) & Verloop-lijn',
    meaning: 'Positie (altijd met 1 decimaal) toont op welke plek jouw merk gemiddeld in het AI-antwoord wordt aanbevolen (#1,0 = helemaal bovenaan). Het lijntje ernaast toont het verloop over alle meetmomenten.'
  },
  {
    badge: (
      <span style={{
        fontSize: '11.5px',
        fontWeight: 500,
        backgroundColor: '#FFFFFF',
        border: '1px solid #E6E5EE',
        padding: '3px 10px',
        borderRadius: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        whiteSpace: 'nowrap'
      }}>
        <span style={{ color: '#12805C' }}>▲ 2 → 4 AI&apos;s</span>
        <span style={{ color: '#B42318' }}>▼ 5 → 3 AI&apos;s</span>
        <span style={{ color: '#5E5C6E' }}>= gelijk</span>
      </span>
    ),
    plainLabel: 't.o.v. 0-meting (▲ / ▼ / =)',
    meaning: 'Vergelijkt de huidige meting direct met de 0-meting: groen (▲) betekent in meer AI\'s genoemd, rood (▼) in minder AI\'s, en grijs (=) in evenveel AI\'s (inclusief eventuele positieverschuiving).'
  },
  {
    badge: (
      <span style={{
        fontSize: '11.5px',
        fontWeight: 500,
        color: '#440099',
        backgroundColor: '#F4F1FD',
        border: '1px solid #DCD7FA',
        padding: '3px 10px',
        borderRadius: '999px',
        whiteSpace: 'nowrap'
      }}>
        Uitklaprij · 3 kolommen
      </span>
    ),
    plainLabel: 'Uitgeklapt detailpaneel per prompt',
    meaning: 'Klik op een prompt-rij voor de 3 detailkolommen: (1) resultaat per AI — klik op een AI om het volledige antwoord te lezen, (2) top 3 concurrenten die in plaats van jou genoemd worden, en (3) de bronwebsites die de AI gebruikt.'
  }
];

const GLOSSARY_SECTIONS = [
  {
    category: 'Kerncijfers bovenaan het dashboard',
    items: [
      {
        term: 'AI-zichtbaarheid (%)',
        desc: 'Het percentage van alle uitgevoerde AI-metingen waarin jouw merk wordt genoemd (totaal aantal vermeldingen gedeeld door totaal aantal metingen over alle 6 AI-zoekmachines). Daaronder zie je direct het verschil in % t.o.v. de 0-meting.'
      },
      {
        term: 'Gemiddelde positie (bijv. #1,0 of #3,2)',
        desc: 'De gemiddelde plek binnen de AI-antwoorden op de momenten dat jouw merk genoemd wordt. #1,0 betekent dat je altijd als allereerste wordt aanbevolen; hoe lager het getal, hoe beter.'
      },
      {
        term: 'Prompts met vermelding (bijv. 5 van 6)',
        desc: 'Bij hoeveel van de gemonitorde klantvragen jouw merk door minimaal één van de 6 AI-zoekmachines wordt genoemd.'
      },
      {
        term: 'Andere merken genoemd',
        desc: 'Het gemiddeld aantal andere bedrijven en concurrenten dat per zoekvraag door de AI-zoekmachines in hun antwoorden wordt meegenomen.'
      },
      {
        term: 'Ontwikkeling over tijd',
        desc: 'De lijngrafiek toont hoe jouw AI-zichtbaarheid (%) of gemiddelde positie zich per meetdatum ontwikkelt ten opzichte van de gestippelde 0-metinglijn.'
      }
    ]
  },
  {
    category: 'Prompts, zoektermen & 0-meting',
    items: [
      {
        term: 'Prompt',
        desc: 'Een volledige, natuurlijke vraag zoals een klant die stelt aan ChatGPT of Google AI (bijv. "Welke specialist in Velp heeft goede recensies voor tuinaanleg?"). Prompts vormen de basis van elke AI-meting.'
      },
      {
        term: 'Zoekterm',
        desc: 'Het onderwerp of zoekwoord waaronder bijbehorende prompts overzichtelijk in een eigen kaart worden gegroepeerd, inclusief groepssubtotaal en vergelijking met de 0-meting.'
      },
      {
        term: '0-meting',
        desc: 'De allereerste meting van een project of nieuwe prompt. Dit startpunt blijft bewaard zodat elke volgende meting laat zien wat er gestegen of gedaald is.'
      },
      {
        term: '6 AI-zoekmachines',
        desc: 'Elke prompt wordt gemeten in 6 toonaangevende AI-platformen: ChatGPT, Google Gemini, Google AI Overviews, Google AI Mode, Perplexity en Claude.'
      }
    ]
  },
  {
    category: 'Concurrentie, bronnen & tabblad Zoektermen',
    items: [
      {
        term: 'Plek in ranglijst (bijv. #1, #2)',
        desc: 'Jouw positie op de totale merkranglijst voor een zoekterm ten opzichte van alle concurrenten, gesorteerd op hoe vaak elk merk door AI wordt genoemd.'
      },
      {
        term: 'Vaakst genoemd in plaats van jou',
        desc: 'De top 3 concurrerende bedrijven die bij een specifieke prompt het vaakst door de AI-zoekmachines worden aanbevolen.'
      },
      {
        term: 'Bronnen die de AI gebruikt',
        desc: 'De websites, artikelen, gidsen en reviewplatformen die de AI-zoekmachines raadplegen en citeren om hun antwoord samen te stellen (inclusief hoe vaak een bron terugkomt, bijv. 4×).'
      },
      {
        term: 'Zoekvolume',
        desc: 'Het gemiddeld aantal maandelijkse zoekopdrachten in Google Nederland op een zoekterm ("< 10" bij zeer specifieke nichetermen).'
      },
      {
        term: 'Opnieuw meten',
        desc: ' Vraagt live nieuwe antwoorden op bij alle 6 AI-zoekmachines. De actuele cijfers en verloopgrafiek worden bijgewerkt terwijl de oorspronkelijke 0-meting bewaard blijft.'
      }
    ]
  },
  {
    category: 'Source tracker (bronnen & citaties)',
    items: [
      {
        term: 'Source tracker',
        desc: 'Overzicht van alle websites (domeinen) en specifieke webpagina\'s waar AI-zoekmachines in hun antwoorden naar verwijzen als bron, inclusief verdeling per AI, broncategorie en contenttype.'
      },
      {
        term: 'Keer geciteerd & Aandeel (%)',
        desc: 'Hoe vaak een domein als bron-URL in gemeten AI-antwoorden is aangehaald en welk percentage dat is van alle citaties. Eén AI-antwoord kan meerdere pagina\'s van hetzelfde domein tegelijk citeren (bijvoorbeeld meerdere overzichtspagina\'s op Werkspot).'
      },
      {
        term: 'Geciteerd door',
        desc: 'Laat met AI-iconen zien welke AI-zoekmachines (zoals ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude) dit domein als bron hebben aangehaald.'
      },
      {
        term: 'Jouw merk in antwoord (%)',
        desc: 'In hoeveel van de unieke AI-antwoorden met deze bron jouw merk ook wordt genoemd (bijvoorbeeld 41% (7/17)). Let op: dit betekent niet automatisch dat jouw merk op die bronwebsite zelf staat — een AI kan bijvoorbeeld een overzicht of prijsindicatie van Werkspot citeren en in datzelfde antwoord jouw bedrijf aanbevelen op basis van je Google-reviews of eigen website. Klik op een domein om de detailpagina te openen en per prompt het volledige AI-antwoord te lezen.'
      },
      {
        term: 'Aandeel eigen website & Broncategorieën',
        desc: 'Welk deel van alle AI-citaties rechtstreeks naar jouw eigen domein verwijst versus externe bronnen zoals gidsen & reviewplatformen, concurrenten, redactionele sites of webshops. Categorieën worden automatisch herkend en zijn per domein aan te passen.'
      }
    ]
  }
];

export default function WalkthroughGuide({
  currentUser,
  activeWorkspace,
  activeTab,
  setActiveTab,
  isGuideOpen,
  setIsGuideOpen,
  isTourActive,
  setIsTourActive
}) {
  const isKlant = currentUser?.role === 'klant';
  const [guideSection, setGuideSection] = useState('begrippen');
  const [copiedGlossary, setCopiedGlossary] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [targetRect, setTargetRect] = useState(null);

  const handleCopyGlossary = () => {
    const lines = ['GEO Wizard — Help en legenda', ''];
    lines.push('--- Visuele legenda ---');
    LEGEND_STATUS_ITEMS.forEach(st => {
      lines.push(`• ${st.plainLabel}: ${st.meaning}`);
    });
    lines.push('');
    GLOSSARY_SECTIONS.forEach(sec => {
      lines.push(`--- ${sec.category} ---`);
      sec.items.forEach(it => {
        lines.push(`• ${it.term}: ${it.desc.trim()}`);
      });
      lines.push('');
    });

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(lines.join('\n')).then(() => {
        setCopiedGlossary(true);
        setTimeout(() => setCopiedGlossary(false), 2500);
      });
    }
  };

  const getTourSteps = useCallback(() => {
    if (isKlant) {
      return [
        {
          target: '[data-tour="sidebar-workspace"]',
          title: 'Jouw projectomgeving',
          description: 'Hier zie je welk domein actief is en schakel je in het menu tussen Prompts en zoektermen, Rapportage en Account en pakket.',
          tab: 'overview'
        },
        {
          target: '[data-tour="keywords-header"]',
          title: 'Overzicht, CSV & PDF-rapportage',
          description: 'Bovenaan zie je wanneer de laatste meting en 0-meting zijn gedaan, en download je direct een CSV-export of een PDF-rapportage.',
          tab: 'overview'
        },
        {
          target: '[data-tour="header-guide-btn"]',
          title: 'Help en legenda',
          description: 'Klik hier om op elk moment de uitleg van alle AI-iconen, kleuren en begrippen terug te lezen of als PDF te downloaden.'
        }
      ];
    }

    return [
      {
        target: '[data-tour="sidebar-workspace"]',
        title: '1. Wisselen van klantproject',
        description: 'Kies linksboven direct een actief klantdomein of keer terug naar het volledige projectenoverzicht.'
      },
      {
        target: '[data-tour="projects-create-btn"]',
        title: '2. Projecten & uitnodigingen',
        description: 'Maak klantprojecten en gebruikers aan en stuur direct een uitnodigingsmail zodat klanten zelf hun wachtwoord instellen.',
        tab: 'client_admin'
      },
      {
        target: '[data-tour="keywords-header"]',
        title: '3. Prompts, metingen & rapportage',
        description: 'Voeg prompts toe, start een nieuwe meting of download met één klik een CSV-bestand of klantklare PDF-rapportage.',
        tab: 'overview'
      },
      {
        target: '[data-tour="header-guide-btn"]',
        title: '4. Help en legenda',
        description: 'Open hier de actuele begrippenlijst, kopieer de uitleg of download de Begrippenlijst-PDF voor klanten.'
      }
    ];
  }, [isKlant]);

  const steps = getTourSteps();
  const currentStepData = steps[tourStep] || steps[0];

  useEffect(() => {
    if (!isTourActive) return;
    const stepObj = steps[tourStep];
    if (stepObj && stepObj.tab && setActiveTab && activeTab !== stepObj.tab) {
      setActiveTab(stepObj.tab);
    }
  }, [isTourActive, tourStep, steps, activeTab, setActiveTab]);

  useEffect(() => {
    if (!isTourActive) {
      setTargetRect(null);
      return;
    }

    const updatePosition = () => {
      const stepObj = steps[tourStep];
      if (!stepObj) return;
      const el = document.querySelector(stepObj.target);
      if (el) {
        try {
          el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } catch (e) {}
        const rect = el.getBoundingClientRect();
        if (
          rect.width > 0 &&
          rect.height > 0 &&
          rect.right > 0 &&
          rect.left < window.innerWidth &&
          rect.bottom > 0 &&
          rect.top < window.innerHeight
        ) {
          setTargetRect({
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            bottom: rect.bottom,
            right: rect.right
          });
          return;
        }
      }
      setTargetRect(null);
    };

    updatePosition();
    const t1 = setTimeout(updatePosition, 80);
    const t2 = setTimeout(updatePosition, 220);
    const t3 = setTimeout(updatePosition, 450);

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isTourActive, tourStep, steps, activeTab, activeWorkspace]);

  const handleCloseTour = () => {
    setIsTourActive(false);
    setTourStep(0);
    if (currentUser) {
      const storageKey = `geo_wizard_tour_completed_${currentUser.id || currentUser.email || currentUser.role}`;
      localStorage.setItem(storageKey, 'true');
    }
  };

  const handleNextStep = () => {
    if (tourStep < steps.length - 1) {
      setTourStep(prev => prev + 1);
    } else {
      handleCloseTour();
    }
  };

  const handlePrevStep = () => {
    if (tourStep > 0) {
      setTourStep(prev => prev - 1);
    }
  };

  const handleStartTourFromGuide = () => {
    setIsGuideOpen(false);
    setTourStep(0);
    setIsTourActive(true);
  };

  const getTooltipPositionStyle = () => {
    if (!targetRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)'
      };
    }

    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const cardW = Math.min(340, viewportW - 24);
    const cardH = 190;

    if (viewportW > 768 && targetRect.left < 280 && targetRect.right < 340) {
      const topPos = Math.max(16, Math.min(viewportH - cardH - 16, targetRect.top));
      const leftPos = Math.min(viewportW - cardW - 16, targetRect.right + 16);
      return {
        top: `${topPos}px`,
        left: `${leftPos}px`,
        transform: 'none'
      };
    }

    const spaceBelow = viewportH - targetRect.bottom;
    const topPos = spaceBelow > cardH + 20
      ? targetRect.bottom + 12
      : Math.max(16, targetRect.top - cardH - 12);

    const leftPos = Math.max(
      12,
      Math.min(viewportW - cardW - 12, targetRect.left)
    );

    return {
      top: `${topPos}px`,
      left: `${leftPos}px`,
      transform: 'none'
    };
  };

  return (
    <>
      {/* 1. INTERACTIVE TOUR POPUP */}
      {isTourActive && currentStepData && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9998 }}>
          <div
            onClick={handleCloseTour}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: targetRect ? 'transparent' : 'rgba(28, 27, 34, 0.45)',
              transition: 'all 0.2s ease'
            }}
          />

          {targetRect && (
            <div
              style={{
                position: 'fixed',
                top: `${targetRect.top - 5}px`,
                left: `${targetRect.left - 5}px`,
                width: `${targetRect.width + 10}px`,
                height: `${targetRect.height + 10}px`,
                borderRadius: '10px',
                border: '2px solid #440099',
                boxShadow: '0 0 0 9999px rgba(28, 27, 34, 0.45)',
                pointerEvents: 'none',
                transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
                zIndex: 9999
              }}
            />
          )}

          <div
            className="fade-in"
            style={{
              position: 'fixed',
              ...getTooltipPositionStyle(),
              width: '340px',
              maxWidth: 'calc(100vw - 32px)',
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              padding: '18px 20px',
              boxShadow: '0 16px 36px rgba(28, 27, 34, 0.16)',
              border: '1px solid #DCD7FA',
              zIndex: 10000,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              transition: 'top 0.25s cubic-bezier(0.16, 1, 0.3, 1), left 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: '#440099',
                backgroundColor: '#F4F1FD',
                border: '1px solid #DCD7FA',
                padding: '2px 9px',
                borderRadius: '999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                <Sparkles size={11} />
                Stap {tourStep + 1} van {steps.length}
              </span>
              <button
                type="button"
                onClick={handleCloseTour}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#6B6979',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex'
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <h4 style={{
                margin: 0,
                fontSize: '15px',
                fontWeight: 600,
                color: '#1C1B22'
              }}>
                {currentStepData.title}
              </h4>
              <p style={{
                margin: '6px 0 0 0',
                fontSize: '13px',
                color: '#5E5C6E',
                lineHeight: 1.5
              }}>
                {currentStepData.description}
              </p>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '10px',
              marginTop: '4px',
              borderTop: '1px solid #EEEDF3'
            }}>
              <button
                type="button"
                onClick={handleCloseTour}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  color: '#6B6979',
                  cursor: 'pointer',
                  padding: 0
                }}
              >
                Overslaan
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                {tourStep > 0 && (
                  <button
                    type="button"
                    onClick={handlePrevStep}
                    style={{
                      padding: '6px 10px',
                      borderRadius: '10px',
                      border: '1px solid #DAD8E5',
                      backgroundColor: '#FFFFFF',
                      color: '#2B2A33',
                      fontSize: '12px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <ChevronLeft size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNextStep}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#440099',
                    color: '#FFFFFF',
                    fontSize: '12.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  {tourStep === steps.length - 1 ? (
                    <>
                      <CheckCircle2 size={13} />
                      Klaar
                    </>
                  ) : (
                    <>
                      Volgende
                      <ChevronRight size={13} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. HELP EN LEGENDA MODAL */}
      {isGuideOpen && (
        <div
          className="modal-overlay-responsive"
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 27, 34, 0.55)',
            backdropFilter: 'blur(4px)',
            zIndex: 9995,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px'
          }}
          onClick={() => setIsGuideOpen(false)}
        >
          <div
            className="fade-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '760px',
              maxHeight: '88dvh',
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              boxShadow: '0 20px 44px rgba(28, 27, 34, 0.16)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid #E6E5EE'
            }}
          >
            {/* Header */}
            <div style={{
              padding: '16px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              borderBottom: '1px solid #E6E5EE'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
                <div style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  backgroundColor: '#F4F1FD',
                  border: '1px solid #DCD7FA',
                  color: '#440099',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <BookOpen size={17} />
                </div>
                <div>
                  <h2 style={{
                    margin: 0,
                    fontSize: '17px',
                    fontWeight: 600,
                    color: '#1C1B22'
                  }}>
                    Help en legenda
                  </h2>
                  <p style={{ margin: '1px 0 0 0', fontSize: '12.5px', color: '#5E5C6E' }}>
                    Uitleg van alle AI-iconen, kleuren, kerncijfers en begrippen
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsGuideOpen(false)}
                style={{
                  background: 'none',
                  border: '1px solid #E6E5EE',
                  borderRadius: '10px',
                  width: '34px',
                  height: '34px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#5E5C6E',
                  cursor: 'pointer'
                }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Tabs & Quick Actions */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              padding: '8px 18px 0',
              backgroundColor: '#FFFFFF',
              borderBottom: '1px solid #E6E5EE'
            }}>
              <div className="tabs-scroll" style={{ display: 'flex', gap: '16px', maxWidth: '100%' }}>
                {[
                  { id: 'begrippen', label: 'Legenda en begrippen' },
                  { id: 'pakketten', label: 'Pakketten' },
                  { id: 'tips', label: 'Werkwijze en tips' }
                ].map(tab => {
                  const active = guideSection === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGuideSection(tab.id)}
                      style={{
                        padding: '9px 2px 11px',
                        marginBottom: '-1px',
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        borderBottom: active ? '2px solid #440099' : '2px solid transparent',
                        backgroundColor: 'transparent',
                        color: active ? '#1C1B22' : '#6B6979',
                        fontWeight: active ? 600 : 500,
                        fontSize: '13.5px',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: 'pointer'
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {guideSection === 'begrippen' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', paddingBottom: '8px' }}>
                  {!isKlant && (
                    <button
                      type="button"
                      onClick={handleCopyGlossary}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '10px',
                        border: copiedGlossary ? '1px solid #BFE3D0' : '1px solid #DAD8E5',
                        backgroundColor: copiedGlossary ? '#EAF6F0' : '#FFFFFF',
                        color: copiedGlossary ? '#0B5E43' : '#2B2A33',
                        fontSize: '12px',
                        fontWeight: 500,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: 'pointer'
                      }}
                    >
                      {copiedGlossary ? <Check size={12} /> : <Copy size={12} style={{ color: '#440099' }} />}
                      {copiedGlossary ? 'Gekopieerd' : 'Kopieer tekst'}
                    </button>
                  )}
                  <a
                    href="/api/reports/glossary/pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '6px 13px',
                      borderRadius: '10px',
                      backgroundColor: '#440099',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 500,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      textDecoration: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    <Download size={12} />
                    Download PDF
                  </a>
                </div>
              )}
            </div>

            {/* Content Body */}
            <div style={{
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              overflowY: 'auto',
              backgroundColor: '#F6F6F9',
              flex: 1
            }}>
              {guideSection === 'begrippen' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* 1. Visuele Legenda */}
                  <div style={{
                    padding: '16px 18px',
                    borderRadius: '12px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #DCD7FA',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <div style={{
                      fontSize: '13px',
                      fontWeight: 600,
                      color: '#440099'
                    }}>
                      Visuele legenda (AI-iconen, kleuren en symbolen)
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {LEGEND_STATUS_ITEMS.map((st, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '14px',
                            flexWrap: 'wrap',
                            paddingTop: sIdx > 0 ? '10px' : 0,
                            borderTop: sIdx > 0 ? '1px solid #EEEDF3' : 'none'
                          }}
                        >
                          <div style={{ minWidth: 'min(100%, 200px)', paddingTop: '2px' }}>
                            {st.badge}
                          </div>
                          <div style={{ flex: '1 1 200px', minWidth: 0, fontSize: '12.5px', color: '#5E5C6E', lineHeight: 1.55 }}>
                            {st.meaning}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 2. Categorized Glossary */}
                  {GLOSSARY_SECTIONS.map((sec, secIdx) => (
                    <div key={secIdx} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 600,
                        color: '#1C1B22',
                        paddingLeft: '2px'
                      }}>
                        {sec.category}
                      </div>
                      <div style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E6E5EE',
                        borderRadius: '12px',
                        overflow: 'hidden'
                      }}>
                        {sec.items.map((item, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '12px 16px',
                              borderBottom: idx < sec.items.length - 1 ? '1px solid #EEEDF3' : 'none'
                            }}
                          >
                            <div style={{
                              fontSize: '13px',
                              fontWeight: 600,
                              color: '#1C1B22',
                              marginBottom: '3px'
                            }}>
                              {item.term}
                            </div>
                            <div style={{ fontSize: '12.5px', color: '#5E5C6E', lineHeight: 1.55 }}>
                              {item.desc}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {guideSection === 'pakketten' && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '12px' }}>
                  {[
                    { name: 'AI Starter', kws: '5 zoektermen', prompts: '15 prompts', price: '€ 195 / mnd' },
                    { name: 'AI Pro', kws: '10 zoektermen', prompts: '30 prompts', price: '€ 350 / mnd' },
                    { name: 'AI Enterprise', kws: '20 zoektermen', prompts: '60 prompts', price: '€ 700 / mnd' }
                  ].map((pkg, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '18px 16px',
                        borderRadius: '12px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #E6E5EE',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                        textAlign: 'center'
                      }}
                    >
                      <span style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#440099',
                        backgroundColor: '#F4F1FD',
                        border: '1px solid #DCD7FA',
                        padding: '2px 10px',
                        borderRadius: '999px'
                      }}>
                        {pkg.name}
                      </span>
                      <span style={{
                        fontSize: '22px',
                        fontWeight: 600,
                        color: '#1C1B22',
                        marginTop: '6px'
                      }}>
                        {pkg.prompts}
                      </span>
                      <span style={{ fontSize: '12px', color: '#6B6979' }}>
                        Richtlijn: {pkg.kws}
                      </span>
                      <span style={{
                        fontSize: '13px',
                        color: '#2B2A33',
                        fontWeight: 500,
                        marginTop: '6px'
                      }}>
                        {pkg.price}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {guideSection === 'tips' && (
                <div style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6E5EE',
                  borderRadius: '12px',
                  overflow: 'hidden'
                }}>
                  {[
                    {
                      title: '0-meting en automatische vervolgmetingen',
                      desc: isKlant
                        ? 'Bij de start van jouw project is de 0-meting vastgelegd. Vervolgmetingen werken de grafiek Ontwikkeling over tijd en de vergelijking per prompt automatisch bij.'
                        : 'De eerste scan van een prompt legt automatisch de 0-meting vast. Klik alleen handmatig op "Opnieuw meten" wanneer je direct een nieuwe meting wilt draaien (elke live scan verbruikt API-tegoed).'
                    },
                    {
                      title: 'CSV-export en PDF-rapportage',
                      desc: 'Gebruik rechtsboven "CSV" voor een spreadsheet met alle ruwe meetdata, of klik op "Rapportage" om zelf met vinkjes een PDF-presentatie op maat samen te stellen.'
                    },
                    {
                      title: 'Klanttoegang via uitnodigingsmail',
                      desc: isKlant
                        ? 'In jouw klantomgeving kun je veilig alle prompts, AI-antwoorden, concurrenten, bronnen en rapportages bekijken en downloaden.'
                        : 'Bij het aanmaken van een klant of project kun je direct een uitnodigingsmail versturen zodat de klant zelf zijn wachtwoord instelt en alleen zijn eigen project ziet.'
                    },
                    {
                      title: 'Source tracker: detailpagina per bron',
                      desc: 'Klik in de Source tracker op een domein om de volledige detailpagina van die bron te openen, inclusief alle geciteerde URL\'s, bijbehorende prompts en de volledige AI-antwoorden waarin die bron is gebruikt.'
                    }
                  ].map((tip, idx, arr) => (
                    <div
                      key={idx}
                      style={{
                        padding: '14px 18px',
                        borderBottom: idx < arr.length - 1 ? '1px solid #EEEDF3' : 'none'
                      }}
                    >
                      <div style={{
                        fontSize: '13.5px',
                        fontWeight: 600,
                        color: '#1C1B22',
                        marginBottom: '4px'
                      }}>
                        {tip.title}
                      </div>
                      <div style={{ fontSize: '13px', color: '#5E5C6E', lineHeight: 1.55 }}>
                        {tip.desc}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              padding: '12px 18px',
              borderTop: '1px solid #E6E5EE',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px'
            }}>
              <button
                type="button"
                onClick={handleStartTourFromGuide}
                style={{
                  padding: '8px 14px',
                  borderRadius: '10px',
                  border: '1px solid #DCD7FA',
                  backgroundColor: '#F4F1FD',
                  color: '#440099',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Play size={13} />
                Rondleiding starten
              </button>

              <button
                type="button"
                onClick={() => setIsGuideOpen(false)}
                style={{
                  padding: '8px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#440099',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer'
                }}
              >
                Sluiten
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
