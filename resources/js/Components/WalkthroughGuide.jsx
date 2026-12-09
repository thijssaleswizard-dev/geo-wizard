import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpen, X, ChevronRight, ChevronLeft,
  Play, CheckCircle2, Sparkles, Copy, Check, Download
} from 'lucide-react';

const LEGEND_STATUS_ITEMS = [
  {
    badge: (
      <span style={{
        fontSize: '11px',
        fontWeight: 600,
        color: '#0f172a',
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        padding: '4px 10px',
        borderRadius: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        whiteSpace: 'nowrap'
      }}>
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16a34a' }} />
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16a34a' }} />
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16a34a' }} />
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16a34a' }} />
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
        <span style={{ width: '8px', height: '8px', borderRadius: '50%', border: '1.5px dashed #cbd5e1', boxSizing: 'border-box' }} />
      </span>
    ),
    meaning: 'De 6 AI-bolletjes (ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude). De kleur toont de score: groen = sterk (≥60%), oranje = matig (30–59%), rood = beperkt (<30%). Grijs = niet vermeld; open cirkel = geen meting.'
  },
  {
    badge: (
      <span style={{
        fontSize: '11.5px',
        fontWeight: 700,
        color: '#0f172a',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        padding: '2px 9px',
        borderRadius: '6px',
        whiteSpace: 'nowrap'
      }}>
        #2,8
      </span>
    ),
    meaning: 'Uw gemiddelde plek in het AI-antwoord op de momenten dat uw merk genoemd wordt (#1,0 = helemaal bovenaan als eerste aanbevolen).'
  },
  {
    badge: (
      <span style={{
        fontSize: '11.5px',
        fontWeight: 700,
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        padding: '2px 9px',
        borderRadius: '6px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        whiteSpace: 'nowrap'
      }}>
        <span style={{ color: '#15803d' }}>▲ 2→4</span>
        <span style={{ color: '#dc2626' }}>▼ 5→3</span>
        <span style={{ color: '#64748b', fontWeight: 500 }}>= 3→3</span>
      </span>
    ),
    meaning: 'Trend ten opzichte van de 0-meting: toont in één oogopslag of uw merk door meer (▲ groen), minder (▼ rood) of evenveel (= grijs) AI-zoekmachines wordt genoemd.'
  },
  {
    badge: (
      <span style={{
        fontSize: '11px',
        fontWeight: 600,
        color: '#475569',
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        padding: '2px 9px',
        borderRadius: '999px',
        whiteSpace: 'nowrap'
      }}>
        Top 3 concurrenten &amp; bronnen
      </span>
    ),
    meaning: 'Klik een prompt-rij open om direct het antwoord per AI, de top 3 genoemde concurrenten en alle gebruikte bronwebsites te bekijken.'
  }
];

const GLOSSARY_SECTIONS = [
  {
    category: 'Basisbegrippen',
    items: [
      {
        term: 'GEO (Generative Engine Optimization)',
        desc: 'Het optimaliseren van uw online zichtbaarheid zodat AI-zoekmachines (zoals ChatGPT, Google Gemini en Perplexity) uw bedrijf actief aanbevelen en citeren.'
      },
      {
        term: 'Prompt',
        desc: 'Een volledige, natuurlijke vraag zoals een klant die stelt aan een AI-assistent (bijv. "Welke specialist in duurzame ventilatie is geschikt voor hoogbouw?"). Prompts vormen de basis van elke meting.'
      },
      {
        term: 'Losse prompt',
        desc: 'Een losstaande AI-zoekvraag die zelfstandig wordt gemonitord, zonder dat deze gekoppeld hoeft te zijn aan een klassiek Google-zoekwoord.'
      },
      {
        term: 'Zoekterm (Keyword)',
        desc: 'Een traditioneel Google-zoekwoord (bijv. "ventilatieroosters hoogbouw"). Hiermee volgen we uw klassieke Google-positie en zoekvolume, en groeperen we bijbehorende prompts.'
      },
      {
        term: 'AI-zoekmachines (AI Engines)',
        desc: 'Elke prompt wordt getest in 6 toonaangevende AI-platformen: ChatGPT, Google Gemini, Google AI Overviews, Google AI Mode, Perplexity en Claude.'
      }
    ]
  },
  {
    category: 'Scores & Posities',
    items: [
      {
        term: '0-meting (Nulmeting)',
        desc: 'De allereerste meting van uw project of prompt. Dit startpunt blijft bewaard zodat u in grafieken en rapportages precies ziet hoeveel uw zichtbaarheid groeit.'
      },
      {
        term: 'Share of Voice (SoV %)',
        desc: 'Het aandeel van de gemeten AI-antwoorden waarin uw merk wordt genoemd. Bevelen 3 van de 6 AI-zoekmachines uw bedrijf aan? Dan is uw Share of Voice 50%.'
      },
      {
        term: 'Rank ( bijv. #1, #2 )',
        desc: 'Uw plek op de totale concurrentieranglijst voor een zoekterm, gesorteerd op Share of Voice. Rank #1 betekent dat uw merk van alle concurrenten het vaakst door AI wordt genoemd.'
      },
      {
        term: 'Position ( bijv. 1.0, 2.5 )',
        desc: 'De gemiddelde plek bínnen een AI-antwoord op de momenten dat uw merk genoemd wordt (1.0 = altijd helemaal bovenaan in de tekst aanbevolen). U kunt bijvoorbeeld Rank #3 staan qua aantal vermeldingen, maar Position 1.0 hebben zodra u wél genoemd wordt.'
      },
      {
        term: 'Search Volume (Zoekvolume)',
        desc: 'Schatting van het gemiddeld aantal maandelijkse zoekopdrachten in Google Nederland op die zoekterm.'
      }
    ]
  },
  {
    category: 'Bronnen, Concurrentie & Metingen',
    items: [
      {
        term: 'Merken / Top Brands',
        desc: 'Alle bedrijven en concurrenten die door de AI-zoekmachines in dezelfde antwoorden worden genoemd of vergeleken met uw merk.'
      },
      {
        term: 'Bronnen (Citations / Sources)',
        desc: 'De specifieke webpagina\'s, artikelen en reviewsites die een AI-zoekmachine raadpleegt en als klikbare bronvermelding meestuurt om haar antwoord te onderbouwen.'
      },
      {
        term: 'Scrapen / Opnieuw scrapen',
        desc: 'Het live opvragen van de nieuwste antwoorden bij alle AI-zoekmachines. Bij opnieuw scrapen worden de actuele cijfers ververst terwijl uw 0-meting en historie bewaard blijven.'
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
    const lines = ['GEO Wizard — Legenda & Begrippenlijst', ''];
    GLOSSARY_SECTIONS.forEach(sec => {
      lines.push(`--- ${sec.category} ---`);
      sec.items.forEach(it => {
        lines.push(`• ${it.term}: ${it.desc}`);
      });
      lines.push('');
    });
    lines.push('--- Status-indicatoren ---');
    lines.push('• Vermeld (#1): Uw merk wordt genoemd in het AI-antwoord (#1 = als eerste aanbevolen).');
    lines.push('• Niet vermeld: De AI-zoekmachine gaf wel antwoord, maar noemde uw merk niet.');
    lines.push('• 0-meting: Uw startpositie bij de eerste meting, ter vergelijking met nu.');
    lines.push('• Niet gemeten / Mislukt: Een AI-zoekmachine reageerde tijdelijk niet (telt niet negatief mee).');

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
          title: 'Uw GEO Dashboard',
          description: 'Hier volgt u hoe vaak en op welke plek uw merk wordt aanbevolen door ChatGPT, Gemini en Perplexity.',
          tab: 'keywords'
        },
        {
          target: '[data-tour="keywords-header"]',
          title: 'Pakket & Export',
          description: 'Bekijk uw actieve prompts en download met één klik een Excel-rapport met uw Nulmeting en actuele cijfers.',
          tab: 'keywords'
        },
        {
          target: '[data-tour="keywords-table"]',
          title: 'Zoekwoorden & Resultaten',
          description: 'Klik op een zoekwoord voor de Nulmeting-grafiek, merkposities en de exacte AI-antwoorden.',
          tab: 'keywords'
        },
        {
          target: '[data-tour="header-guide-btn"]',
          title: 'Uitleg & Begrippen',
          description: 'Klik op "Handleiding" om altijd een korte toelichting op de begrippen en berekeningen te bekijken.'
        }
      ];
    }

    return [
      {
        target: '[data-tour="sidebar-workspace"]',
        title: '1. Klantproject selecteren',
        description: 'Schakel hierboven direct tussen actieve projecten of ga terug naar het algemene overzicht.'
      },
      {
        target: '[data-tour="projects-create-btn"]',
        title: '2. Projecten & Klantaccounts',
        description: 'Beheer pakketten (15, 30 of 60 prompts) en geef klanten direct veilige read-only toegang met een wachtwoord.',
        tab: 'client_admin'
      },
      {
        target: '[data-tour="keywords-header"]',
        title: '3. Prompts & CSV Export',
        description: 'Elk zoekwoord genereert 3 AI-prompts. Rechtsboven zie je het live verbruik en exporteer je alles naar CSV.',
        tab: 'keywords'
      },
      {
        target: '[data-tour="keywords-table"]',
        title: '4. Nulmeting & Grafieken',
        description: 'Klik op een zoekwoord voor de Nulmeting-vergelijking, concurrentierankings en antwoorden per AI-model.',
        tab: 'keywords'
      },
      {
        target: '[data-tour="header-guide-btn"]',
        title: '5. Handleiding & Rondleiding',
        description: 'Gebruik deze knop om begrippen na te slaan of de rondleiding opnieuw te starten.'
      }
    ];
  }, [isKlant]);

  const steps = getTourSteps();
  const currentStepData = steps[tourStep] || steps[0];

  // Auto-switch tab if step requires a specific view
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
        if (rect.width > 0 && rect.height > 0) {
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
    const cardW = 340;
    const cardH = 180;

    if (targetRect.left < 280 && targetRect.right < 340) {
      const topPos = Math.max(20, Math.min(viewportH - cardH - 20, targetRect.top));
      const leftPos = Math.min(viewportW - cardW - 20, targetRect.right + 16);
      return {
        top: `${topPos}px`,
        left: `${leftPos}px`,
        transform: 'none'
      };
    }

    const spaceBelow = viewportH - targetRect.bottom;
    const topPos = spaceBelow > cardH + 20
      ? targetRect.bottom + 12
      : Math.max(20, targetRect.top - cardH - 12);

    const leftPos = Math.max(
      20,
      Math.min(viewportW - cardW - 20, targetRect.left)
    );

    return {
      top: `${topPos}px`,
      left: `${leftPos}px`,
      transform: 'none'
    };
  };

  return (
    <>
      {/* 1. INTERACTIVE TOUR POPUP (HUISSTIJL SALESWIZARD) */}
      {isTourActive && currentStepData && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 9998 }}>
          <div
            onClick={handleCloseTour}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: targetRect ? 'transparent' : 'rgba(15, 10, 28, 0.45)',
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
                borderRadius: '8px',
                border: '2px solid var(--brand-accent, #8b5cf6)',
                boxShadow: '0 0 0 9999px rgba(15, 10, 28, 0.45)',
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
              backgroundColor: '#ffffff',
              borderRadius: 'var(--border-radius-md, 10px)',
              padding: '18px 20px',
              boxShadow: 'var(--shadow-premium, 0 20px 25px -5px rgba(68, 0, 153, 0.08))',
              border: '1px solid var(--brand-light-border, #e8d9ff)',
              zIndex: 10000,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              transition: 'top 0.25s cubic-bezier(0.16, 1, 0.3, 1), left 0.25s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{
                fontSize: '11px',
                fontWeight: 700,
                color: 'var(--brand-primary, #440099)',
                backgroundColor: 'var(--brand-light, #f5f0ff)',
                padding: '2px 8px',
                borderRadius: '12px',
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
                  color: 'var(--text-muted, #94a3b8)',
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
                fontWeight: 800,
                color: 'var(--text-primary, #0f172a)',
                fontFamily: "'Outfit', sans-serif"
              }}>
                {currentStepData.title}
              </h4>
              <p style={{
                margin: '6px 0 0 0',
                fontSize: '13px',
                color: 'var(--text-secondary, #475569)',
                lineHeight: 1.5
              }}>
                {currentStepData.description}
              </p>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              paddingTop: '8px',
              marginTop: '4px',
              borderTop: '1px solid var(--border-light, #f1f5f9)'
            }}>
              <button
                type="button"
                onClick={handleCloseTour}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: 'var(--text-muted, #94a3b8)',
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
                      borderRadius: 'var(--border-radius-sm, 6px)',
                      border: '1px solid var(--border-medium, #e2e8f0)',
                      backgroundColor: '#ffffff',
                      color: 'var(--text-secondary, #475569)',
                      fontSize: '12px',
                      fontWeight: 600,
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
                    padding: '6px 14px',
                    borderRadius: 'var(--border-radius-sm, 6px)',
                    border: 'none',
                    backgroundColor: 'var(--brand-primary, #440099)',
                    color: '#ffffff',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'background-color 0.15s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--brand-primary-hover, #350077)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--brand-primary, #440099)'; }}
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

      {/* 2. RUSTIGE HANDLEIDING MODAL (HUISSTIJL SALESWIZARD) */}
      {isGuideOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 10, 28, 0.55)',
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
            className="card fade-in"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '720px',
              maxHeight: '86vh',
              backgroundColor: 'var(--bg-card, #ffffff)',
              borderRadius: 'var(--border-radius-lg, 16px)',
              boxShadow: 'var(--shadow-premium, 0 20px 25px -5px rgba(68, 0, 153, 0.08))',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              border: '1px solid var(--border-medium, #e2e8f0)'
            }}
          >
            {/* Header: Saleswizard Brand Header */}
            <div style={{
              padding: '20px 24px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '1px solid var(--border-light, #f1f5f9)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: 'var(--border-radius-sm, 6px)',
                  backgroundColor: 'var(--brand-light, #f5f0ff)',
                  color: 'var(--brand-primary, #440099)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <BookOpen size={18} />
                </div>
                <div>
                  <h2 style={{
                    margin: 0,
                    fontSize: '17px',
                    fontWeight: 800,
                    fontFamily: "'Outfit', sans-serif",
                    color: 'var(--text-primary, #0f172a)'
                  }}>
                    GEO Wizard — Legenda &amp; Handleiding
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsGuideOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  borderRadius: 'var(--border-radius-sm, 6px)',
                  padding: '6px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--text-muted, #94a3b8)',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--text-primary, #0f172a)'; e.currentTarget.style.backgroundColor = 'var(--border-light, #f1f5f9)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--text-muted, #94a3b8)'; e.currentTarget.style.backgroundColor = 'transparent'; }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Saleswizard Tabs */}
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '8px',
              padding: '10px 24px 0',
              backgroundColor: '#ffffff',
              borderBottom: '1px solid var(--border-light, #f1f5f9)'
            }}>
              <div style={{ display: 'flex', gap: '6px' }}>
                {[
                  { id: 'begrippen', label: 'Legenda & Begrippen' },
                  { id: 'pakketten', label: 'Pakketten & Limieten' },
                  { id: 'tips', label: 'Tips & Rapportage' }
                ].map(tab => {
                  const active = guideSection === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setGuideSection(tab.id)}
                      style={{
                        padding: '8px 14px',
                        borderTop: 'none',
                        borderLeft: 'none',
                        borderRight: 'none',
                        borderBottom: active ? '2px solid var(--brand-primary, #440099)' : '2px solid transparent',
                        backgroundColor: 'transparent',
                        color: active ? 'var(--brand-primary, #440099)' : 'var(--text-secondary, #475569)',
                        fontWeight: active ? 700 : 500,
                        fontSize: '13px',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {guideSection === 'begrippen' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                  {!isKlant && (
                    <button
                      type="button"
                      onClick={handleCopyGlossary}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '6px',
                        border: '1px solid #e2e8f0',
                        backgroundColor: copiedGlossary ? '#e8f8f2' : '#f8fafc',
                        color: copiedGlossary ? '#1f7a5c' : '#334155',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        cursor: 'pointer'
                      }}
                    >
                      {copiedGlossary ? <Check size={12} /> : <Copy size={12} />}
                      {copiedGlossary ? 'Gekopieerd!' : 'Kopieer tekst'}
                    </button>
                  )}
                  <a
                    href="/api/reports/glossary/pdf"
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      padding: '5px 12px',
                      borderRadius: '6px',
                      backgroundColor: '#440099',
                      color: '#ffffff',
                      fontSize: '11.5px',
                      fontWeight: 600,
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
              padding: '20px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              overflowY: 'auto',
              flex: 1
            }}>
              {guideSection === 'begrippen' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {/* 1. Visuele Status Legenda */}
                  <div style={{
                    padding: '14px 16px',
                    borderRadius: '8px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px'
                  }}>
                    <div style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                      color: '#440099'
                    }}>
                      Visuele Legenda (Labels &amp; Kleuren)
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {LEGEND_STATUS_ITEMS.map((st, sIdx) => (
                        <div
                          key={sIdx}
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '12px',
                            flexWrap: 'wrap'
                          }}
                        >
                          <div style={{ minWidth: '185px', paddingTop: '1px' }}>
                            {st.badge}
                          </div>
                          <div style={{ flex: 1, minWidth: '220px', fontSize: '12.5px', color: '#475569', lineHeight: 1.5 }}>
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
                        fontSize: '11.5px',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        color: '#64748b'
                      }}>
                        {sec.category}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        {sec.items.map((item, idx) => (
                          <div
                            key={idx}
                            style={{
                              padding: '10px 14px',
                              borderRadius: '6px',
                              backgroundColor: '#ffffff',
                              border: '1px solid #e2e8f0'
                            }}
                          >
                            <div style={{
                              fontSize: '13px',
                              fontWeight: 700,
                              color: '#0f172a',
                              marginBottom: '2px',
                              fontFamily: "'Outfit', sans-serif"
                            }}>
                              {item.term}
                            </div>
                            <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.5 }}>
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
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
                  {[
                    { name: 'AI Starter', kws: '5 keywords', prompts: '15 prompts', price: '€195/mnd' },
                    { name: 'AI Pro', kws: '10 keywords', prompts: '30 prompts', price: '€350/mnd' },
                    { name: 'AI Enterprise', kws: '20 keywords', prompts: '60 prompts', price: '€700/mnd' }
                  ].map((pkg, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '16px 14px',
                        borderRadius: 'var(--border-radius-md, 10px)',
                        backgroundColor: 'var(--bg-app, #f8fafc)',
                        border: '1px solid var(--border-medium, #e2e8f0)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '4px',
                        textAlign: 'center'
                      }}
                    >
                      <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--brand-primary, #440099)' }}>
                        {pkg.name}
                      </span>
                      <span style={{
                        fontSize: '20px',
                        fontWeight: 800,
                        color: 'var(--text-primary, #0f172a)',
                        fontFamily: "'Outfit', sans-serif",
                        marginTop: '2px'
                      }}>
                        {pkg.prompts}
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--text-muted, #94a3b8)', fontWeight: 600 }}>
                        Max. {pkg.kws}
                      </span>
                      <span style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary, #475569)',
                        fontWeight: 700,
                        marginTop: '4px'
                      }}>
                        {pkg.price}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {guideSection === 'tips' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    {
                      title: 'Metingen & Crawlen',
                      desc: isKlant
                        ? 'De Nulmeting is bij de start vastgelegd. Dagelijkse automatische scans houden uw grafiek en merkaanbevelingen actueel.'
                        : 'De eerste scan is de Nulmeting. Handmatig op "Opnieuw Scrapen" klikken kost AI-tegoed. Afspraak: scan alleen handmatig opnieuw bij de status "Mislukt". Wijzigingen op de website worden vanzelf meegenomen in de eerstvolgende dagelijkse scan.'
                    },
                    {
                      title: 'Excel / CSV Rapportage',
                      desc: 'Klik rechtsboven op "Export CSV" om een overzichtelijke spreadsheet te downloaden met de Nulmeting en alle actuele scores.'
                    },
                    {
                      title: 'Klanttoegang (Read-only)',
                      desc: isKlant
                        ? 'In uw omgeving kunt u alle resultaten, grafieken en AI-antwoorden veilig inzien en exporteren zonder instellingen te wijzigen.'
                        : 'Vul bij Projects een e-mail en wachtwoord in om de klant direct read-only toegang te geven tot zijn eigen dashboard.'
                    }
                  ].map((tip, idx) => (
                    <div
                      key={idx}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 'var(--border-radius-sm, 6px)',
                        backgroundColor: 'var(--bg-app, #f8fafc)',
                        border: '1px solid var(--border-light, #f1f5f9)'
                      }}
                    >
                      <div style={{
                        fontSize: '13px',
                        fontWeight: 700,
                        color: 'var(--brand-primary, #440099)',
                        marginBottom: '2px',
                        fontFamily: "'Outfit', sans-serif"
                      }}>
                        {tip.title}
                      </div>
                      <div style={{ fontSize: '13px', color: 'var(--text-secondary, #475569)', lineHeight: 1.5 }}>
                        {tip.desc}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{
              padding: '14px 24px',
              borderTop: '1px solid var(--border-light, #f1f5f9)',
              backgroundColor: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <button
                type="button"
                onClick={handleStartTourFromGuide}
                style={{
                  padding: '7px 14px',
                  borderRadius: '20px',
                  border: '1px solid var(--brand-light-border, #e8d9ff)',
                  backgroundColor: 'var(--brand-light, #f5f0ff)',
                  color: 'var(--brand-primary, #440099)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <Play size={12} />
                Rondleiding starten
              </button>

              <button
                type="button"
                onClick={() => setIsGuideOpen(false)}
                style={{
                  padding: '8px 20px',
                  borderRadius: '20px',
                  border: 'none',
                  backgroundColor: 'var(--brand-primary, #440099)',
                  color: '#ffffff',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'background-color 0.15s ease'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'var(--brand-primary-hover, #350077)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--brand-primary, #440099)'; }}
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
