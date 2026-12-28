import React, { useState, useEffect, useRef, useId } from 'react';
import { createPortal } from 'react-dom';
import PromptReport from './PromptReport';
import {
  ChevronRight, ChevronDown, ChevronUp, Plus, Search, Trash2, Archive, RotateCcw,
  Sparkles, Play, Edit2, X, AlertTriangle, AlertCircle, Info, Loader2,
  ArrowLeft, ArrowRight, Download, Share2, RotateCw, RefreshCw, FileText, History, Check, BookOpen, HelpCircle
} from 'lucide-react';

const TermTooltip = ({ label, title, text }) => {
  const [coords, setCoords] = useState(null);

  useEffect(() => {
    if (!coords) return;
    const dismiss = () => setCoords(null);
    window.addEventListener('scroll', dismiss, true);
    window.addEventListener('touchstart', dismiss);
    return () => {
      window.removeEventListener('scroll', dismiss, true);
      window.removeEventListener('touchstart', dismiss);
    };
  }, [coords]);

  const handleEnter = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = Math.min(260, Math.max(200, window.innerWidth - 24));
    const preferBelow = rect.top < 120;
    const left = Math.max(12, Math.min(window.innerWidth - tooltipWidth - 12, rect.left + rect.width / 2 - tooltipWidth / 2));
    const top = preferBelow ? rect.bottom + 8 : rect.top - 8;
    setCoords({ left, top, preferBelow, width: tooltipWidth });
  };

  return (
    <span
      onMouseEnter={handleEnter}
      onMouseLeave={() => setCoords(null)}
      onClick={(e) => {
        e.stopPropagation();
        if (coords) {
          setCoords(null);
        } else {
          handleEnter(e);
        }
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '5px',
        cursor: 'help'
      }}
    >
      <span>{label}</span>
      <HelpCircle
        size={13}
        style={{
          color: coords ? '#440099' : '#94a3b8',
          flexShrink: 0,
          transition: 'color 0.12s ease'
        }}
      />
      {coords && typeof document !== 'undefined' && createPortal(
        <div
          style={{
            position: 'fixed',
            left: `${coords.left}px`,
            top: `${coords.top}px`,
            transform: coords.preferBelow ? 'none' : 'translateY(-100%)',
            width: `${coords.width}px`,
            backgroundColor: '#14002d',
            color: '#ffffff',
            padding: '10px 12px',
            borderRadius: '8px',
            boxShadow: '0 10px 25px rgba(20, 0, 45, 0.25)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            zIndex: 99999,
            pointerEvents: 'none',
            textTransform: 'none',
            letterSpacing: 'normal',
            fontWeight: 400,
            lineHeight: 1.45,
            fontSize: '12px'
          }}
        >
          <div style={{ fontWeight: 700, fontSize: '12px', color: '#47ca9b', marginBottom: '3px' }}>
            {title || label}
          </div>
          <div style={{ color: '#f1f5f9' }}>
            {text}
          </div>
        </div>,
        document.body
      )}
    </span>
  );
};

const parsePositionFloat = (pos) => {
  if (pos === null || pos === undefined || pos === '' || pos === '-' || pos === '—') return null;
  const cleaned = String(pos).trim().replace(/^pos\.?\s*/i, '').replace(/^#/, '').replace(',', '.');
  if (!cleaned || cleaned === '-') return null;
  const num = Number(cleaned);
  if (Number.isNaN(num) || num <= 0) return null;
  return num;
};

const formatPositionHash = (pos) => {
  const num = parsePositionFloat(pos);
  if (num === null) return null;
  return `#${num.toFixed(1).replace('.', ',')}`;
};

const formatPosShort = (pos) => {
  const hash = formatPositionHash(pos);
  return hash ? `Pos. ${hash}` : null;
};

const getVisibilityScoreTheme = (mentions, measuredModels) => {
  const mCount = Math.max(0, Number(mentions || 0));
  const mTotal = Math.max(0, Number(measuredModels || 0));
  if (mCount <= 0 || mTotal <= 0) {
    return {
      pct: 0,
      dotColor: '#C9C7D4',
      textColor: '#6B6979',
      bg: '#FAFAFC',
      border: '#E6E5EE',
      tier: 'none',
      label: 'Niet genoemd'
    };
  }
  const pct = Math.round((mCount / mTotal) * 100);
  if (pct >= 60) {
    return {
      pct,
      dotColor: '#12805C',
      textColor: '#0B5E43',
      bg: '#EAF6F0',
      border: '#BFE3D0',
      tier: 'good',
      label: 'Sterk'
    };
  }
  if (pct >= 30) {
    return {
      pct,
      dotColor: '#D97706',
      textColor: '#92400E',
      bg: '#FFF7E8',
      border: '#F1DDB3',
      tier: 'medium',
      label: 'Matig'
    };
  }
  return {
    pct,
    dotColor: '#B42318',
    textColor: '#B42318',
    bg: '#FEF2F2',
    border: '#FECACA',
    tier: 'low',
    label: 'Beperkt'
  };
};

const CORE_AI_ENGINES = [
  { id: 'chatgpt', short: 'ChatGPT', name: 'OpenAI ChatGPT' },
  { id: 'gemini', short: 'Gemini', name: 'Google Gemini' },
  { id: 'aioverviews', short: 'AI Overviews', name: 'Google AI Overviews' },
  { id: 'aimode', short: 'AI Mode', name: 'Google AI Mode' },
  { id: 'perplexity', short: 'Perplexity', name: 'Perplexity AI' },
  { id: 'claude', short: 'Claude', name: 'Anthropic Claude' }
];

const isEngineEntryUnavailable = (entry) => {
  if (!entry) return true;
  const methodLower = String(entry.method || '').toLowerCase();
  const summaryLower = String(entry.summary || '').toLowerCase().trim();
  return Boolean(
    entry.isSimulated ||
    entry.fallbackUsed ||
    entry.failed ||
    entry.available === false ||
    methodLower.includes('simulator') ||
    methodLower.includes('niet gemeten') ||
    summaryLower.startsWith('[simulator]')
  );
};

const ENGINE_FAVICON_DOMAINS = {
  chatgpt: 'openai.com',
  gemini: 'gemini.google.com',
  aioverviews: 'google.com',
  perplexity: 'perplexity.ai',
  claude: 'claude.ai',
  copilot: 'copilot.microsoft.com',
  meta: 'meta.ai'
};

const renderEngineBadgeIcon = (engineId, size = 13, extraStyle = {}) => {
  if (engineId === 'aimode') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        aria-label="AI Mode"
        style={{ display: 'block', flexShrink: 0, ...extraStyle }}
      >
        <circle cx="10.5" cy="10.5" r="7" stroke="#4285F4" strokeWidth="2.3" />
        <line x1="15.7" y1="15.7" x2="21" y2="21" stroke="#34A853" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M10.5 6.3L11.65 9.35L14.7 10.5L11.65 11.65L10.5 14.7L9.35 11.65L6.3 10.5L9.35 9.35L10.5 6.3Z"
          fill="#FBBC05"
        />
      </svg>
    );
  }

  const domain = ENGINE_FAVICON_DOMAINS[engineId] || 'google.com';
  return (
    <img
      src={`/favicon-proxy?domain=${encodeURIComponent(domain)}&sz=48`}
      alt={engineId}
      style={{
        width: size,
        height: size,
        borderRadius: '3px',
        objectFit: 'contain',
        display: 'block',
        flexShrink: 0,
        ...extraStyle
      }}
    />
  );
};

const EngineDotsIndicator = ({ prompt, showSubtext = true }) => {
  const [hoverInfo, setHoverInfo] = useState(null);
  const mData = prompt?.modelMentions || null;
  const hasModelMap = mData && typeof mData === 'object' && Object.keys(mData).length > 0;

  const states = CORE_AI_ENGINES.map((eng) => {
    if (hasModelMap) {
      const entry = mData[eng.id];
      const unavailable = !(eng.id in mData) || isEngineEntryUnavailable(entry);
      const mentioned = !unavailable && Boolean(entry?.mentioned);
      const posHash = mentioned ? formatPositionHash(entry?.position) : null;
      return { ...eng, unavailable, mentioned, posHash };
    }
    const fallbackEngines = Array.isArray(prompt?.engines) ? prompt.engines : [];
    const mentioned = fallbackEngines.includes(eng.id);
    const totalM = Number(prompt?.totalModels || 0);
    const unavailable = totalM === 0;
    return { ...eng, unavailable, mentioned: !unavailable && mentioned, posHash: null };
  });

  const liveMeasured = states.filter(s => !s.unavailable).length;
  const unmeasuredCount = states.length - liveMeasured;
  const liveMentioned = states.filter(s => s.mentioned).length;
  const scoreTheme = getVisibilityScoreTheme(liveMentioned, liveMeasured);

  const handleEnter = (e, activeId = null) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const tooltipWidth = 248;
    const preferBelow = rect.top < 150;
    const left = Math.max(12, Math.min(window.innerWidth - tooltipWidth - 12, rect.left + rect.width / 2 - tooltipWidth / 2));
    const top = preferBelow ? rect.bottom + 8 : rect.top - 8;
    setHoverInfo({ left, top, preferBelow, width: tooltipWidth, activeId });
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onMouseLeave={() => setHoverInfo(null)}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '4px',
        cursor: 'default'
      }}
    >
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
        {states.map((st) => {
          const isUnmeasured = st.unavailable;
          const isMent = st.mentioned;
          const isActiveHover = hoverInfo?.activeId === st.id;
          return (
            <span
              key={st.id}
              onMouseEnter={(e) => handleEnter(e, st.id)}
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                backgroundColor: isUnmeasured
                  ? 'transparent'
                  : (isMent ? scoreTheme.bg : '#F8F8FB'),
                border: isUnmeasured
                  ? '1.5px dashed #C9C7D4'
                  : (isMent ? `1.5px solid ${scoreTheme.dotColor}` : '1px solid #E2E0EC'),
                boxSizing: 'border-box',
                transform: isActiveHover ? 'translateY(-1px) scale(1.06)' : 'none',
                transition: 'transform 0.12s ease, border-color 0.12s ease'
              }}
            >
              {renderEngineBadgeIcon(st.id, 13, {
                filter: isMent ? 'none' : 'grayscale(100%)',
                opacity: isUnmeasured ? 0.22 : (isMent ? 1 : 0.34)
              })}
            </span>
          );
        })}
      </div>

      {showSubtext && (
        <span style={{
          fontSize: '12px',
          color: '#6B6979',
          lineHeight: 1.2,
          fontVariantNumeric: 'tabular-nums'
        }}>
          {liveMeasured === 0
            ? 'Nog geen meting'
            : `${liveMentioned} van ${liveMeasured}${unmeasuredCount > 0 ? ` · ${unmeasuredCount} niet gemeten` : ''}`}
        </span>
      )}

      {hoverInfo && typeof document !== 'undefined' && createPortal(
        <div
          style={{
            position: 'fixed',
            left: `${hoverInfo.left}px`,
            top: `${hoverInfo.top}px`,
            transform: hoverInfo.preferBelow ? 'none' : 'translateY(-100%)',
            width: `${hoverInfo.width}px`,
            backgroundColor: '#1C1B22',
            color: '#ffffff',
            padding: '10px 12px',
            borderRadius: '10px',
            boxShadow: '0 10px 25px rgba(28, 27, 34, 0.24)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            zIndex: 99999,
            pointerEvents: 'none',
            fontSize: '11.5px',
            lineHeight: 1.45
          }}
        >
          <div style={{ fontWeight: 600, color: '#EEEDF3', marginBottom: liveMentioned > 0 ? '3px' : '6px', display: 'flex', justifyContent: 'space-between' }}>
            <span>Vermeld per AI</span>
            <span style={{ color: liveMentioned > 0 ? (scoreTheme.tier === 'good' ? '#6EE7B7' : scoreTheme.tier === 'medium' ? '#FCD34D' : '#FCA5A5') : '#9E9CAB' }}>
              {liveMentioned} van {liveMeasured} ({scoreTheme.pct}%)
            </span>
          </div>
          {liveMentioned > 0 && (
            <div style={{
              fontSize: '10.8px',
              color: scoreTheme.tier === 'good' ? '#A7F3D0' : scoreTheme.tier === 'medium' ? '#FDE68A' : '#FECACA',
              marginBottom: '7px',
              paddingBottom: '6px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
            }}>
              {scoreTheme.tier === 'good'
                ? 'Groene ring: sterke promptscore (≥60% van AI\'s)'
                : scoreTheme.tier === 'medium'
                  ? 'Oranje ring: matige promptscore (30–59% van AI\'s)'
                  : 'Rode ring: beperkte promptscore (<30% van AI\'s)'}
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {states.map((st) => (
              <div
                key={st.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '8px',
                  fontWeight: hoverInfo.activeId === st.id ? 600 : 400,
                  color: hoverInfo.activeId === st.id ? '#ffffff' : '#D5D4DF'
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {renderEngineBadgeIcon(st.id, 13, {
                    filter: st.mentioned ? 'none' : 'grayscale(100%)',
                    opacity: st.unavailable ? 0.35 : (st.mentioned ? 1 : 0.55)
                  })}
                  <span>{st.short}</span>
                </span>
                <span style={{
                  color: st.unavailable ? '#8C8A99' : (st.mentioned ? '#6EE7B7' : '#9E9CAB'),
                  fontWeight: st.mentioned ? 600 : 400
                }}>
                  {st.unavailable
                    ? 'Niet gemeten'
                    : (st.mentioned ? `Genoemd${st.posHash ? ` · ${st.posHash}` : ''}` : 'Niet genoemd')}
                </span>
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

const PromptSparkline = ({ history = [], currentItem = null }) => {
  const rawPoints = (Array.isArray(history) ? history : []).map((h) => {
    const mCount = Math.max(0, Number(h?.totalMentions ?? (h?.mentioned ? 1 : 0)));
    const mTotal = Math.max(1, Number(h?.totalModels ?? 6));
    return Math.round((mCount / mTotal) * 100);
  });

  if (currentItem) {
    const cCount = Math.max(0, Number(currentItem?.totalMentions ?? (currentItem?.mentioned ? 1 : 0)));
    const cTotal = Math.max(1, Number(currentItem?.totalModels ?? 6));
    const currVal = Math.round((cCount / cTotal) * 100);
    if (rawPoints.length === 0) {
      rawPoints.push(currVal, currVal);
    } else if (rawPoints.length === 1) {
      rawPoints.push(currVal);
    }
  }

  const pts = rawPoints.length >= 2 ? rawPoints : [0, 0];
  const first = pts[0];
  const last = pts[pts.length - 1];
  const stroke = last > first ? '#12805C' : (last < first ? '#B42318' : '#8C8A99');

  const w = 64;
  const h = 20;
  const padY = 3;
  const minVal = Math.min(...pts, 0);
  const maxVal = Math.max(...pts, 100);
  const span = Math.max(1, maxVal - minVal);

  const coords = pts.map((v, idx) => {
    const x = (idx / Math.max(1, pts.length - 1)) * (w - 4) + 2;
    const y = h - padY - ((v - minVal) / span) * (h - padY * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: 'block', overflow: 'visible' }} aria-hidden="true">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
};

const formatPromptTrendInfo = (currItem, baseItem) => {
  const currMentions = Math.max(0, Number(currItem?.totalMentions ?? (currItem?.mentioned ? 1 : 0)));
  const baseMentions = baseItem
    ? Math.max(0, Number(baseItem?.totalMentions ?? (baseItem?.mentioned ? 1 : 0)))
    : currMentions;
  const currModels = Math.max(0, Number(currItem?.totalModels ?? 0));
  const baseModels = baseItem ? Math.max(0, Number(baseItem?.totalModels ?? currModels)) : currModels;
  const currPos = formatPositionHash(currItem?.position);
  const basePos = formatPositionHash(baseItem?.position);
  const currPosNum = parsePositionFloat(currItem?.position);
  const basePosNum = parsePositionFloat(baseItem?.position);

  const tooltip = `0-meting: ${baseMentions}/${baseModels || 6} AI's${basePos ? ` (${basePos})` : ''} → Nu: ${currMentions}/${currModels || 6} AI's${currPos ? ` (${currPos})` : ''}`;

  if (currMentions > baseMentions) {
    return {
      symbol: '▲',
      label: `${baseMentions} → ${currMentions} AI's`,
      color: '#12805C',
      direction: 'up',
      tooltip
    };
  }
  if (currMentions < baseMentions) {
    return {
      symbol: '▼',
      label: `${baseMentions} → ${currMentions} AI's`,
      color: '#B42318',
      direction: 'down',
      tooltip
    };
  }
  if (currMentions > 0 && currPosNum !== null && basePosNum !== null && Math.abs(currPosNum - basePosNum) >= 0.05) {
    return {
      symbol: '=',
      label: `${currMentions} ${currMentions === 1 ? 'AI' : "AI's"} · pos. ${basePos} → ${currPos}`,
      color: '#5E5C6E',
      direction: 'same',
      tooltip
    };
  }
  return {
    symbol: '=',
    label: 'gelijk',
    color: '#5E5C6E',
    direction: 'same',
    tooltip
  };
};

const formatPromptMentionBadge = (item) => {
  if (!item) return 'Niet vermeld';
  const isMent = Boolean(item.mentioned ?? item.brand_mentioned ?? (item.status === 'Cited'));
  if (!isMent) return 'Niet vermeld';
  const mCount = Number(item.totalMentions || 0);
  const mTotal = Number(item.totalModels || 0);
  const aiRatio = mCount > 0 && mTotal > 0 ? `${mCount}/${mTotal} AI` : null;
  const posTxt = formatPosShort(item.position);
  if (aiRatio && posTxt) return `Vermeld · ${aiRatio} (${posTxt})`;
  if (aiRatio) return `Vermeld · ${aiRatio}`;
  if (posTxt) return `Vermeld (${posTxt})`;
  return 'Vermeld';
};

const formatBaselineInline = (baseItem) => {
  if (!baseItem || !baseItem.mentioned) return 'Niet vermeld';
  const mCount = Number(baseItem.totalMentions || 0);
  const mTotal = Number(baseItem.totalModels || 0);
  const aiRatio = mCount > 0 && mTotal > 0 ? `${mCount}/${mTotal} AI` : null;
  const posTxt = formatPosShort(baseItem.position);
  if (aiRatio && posTxt) return `${aiRatio} (${posTxt})`;
  if (aiRatio) return aiRatio;
  if (posTxt) return posTxt;
  return 'Vermeld';
};

const EN_TO_NL_MONTH = {
  jan: 'jan', feb: 'feb', mar: 'mrt', mrt: 'mrt', apr: 'apr',
  may: 'mei', mei: 'mei', jun: 'jun', jul: 'jul', aug: 'aug',
  sep: 'sep', oct: 'okt', okt: 'okt', nov: 'nov', dec: 'dec'
};

const compactDutchDate = (rawStr) => {
  if (!rawStr) return '';
  const s = String(rawStr).trim();
  if (s.toLowerCase() === 'nulmeting' || s.toLowerCase() === 'actueel') return s;
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const months = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  if (isoMatch) {
    const mIdx = parseInt(isoMatch[2], 10) - 1;
    return `${parseInt(isoMatch[3], 10)} ${months[mIdx] || isoMatch[2]}`;
  }
  const dmyMatch = s.match(/^(\d{1,2})\s+([A-Za-z]{3})/);
  if (dmyMatch) {
    const mKey = dmyMatch[2].toLowerCase();
    return `${parseInt(dmyMatch[1], 10)} ${EN_TO_NL_MONTH[mKey] || mKey}`;
  }
  return s.slice(0, 11);
};

const formatDutchLongDate = (rawStr) => {
  if (!rawStr) return null;
  const s = String(rawStr).trim();
  const months = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  const isoMatch = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const mIdx = parseInt(isoMatch[2], 10) - 1;
    return `${parseInt(isoMatch[3], 10)} ${months[mIdx] || isoMatch[2]} ${isoMatch[1]}`;
  }
  const dmyYearMatch = s.match(/^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (dmyYearMatch) {
    const mKey = dmyYearMatch[2].toLowerCase();
    return `${parseInt(dmyYearMatch[1], 10)} ${EN_TO_NL_MONTH[mKey] || mKey} ${dmyYearMatch[3]}`;
  }
  return compactDutchDate(s) || null;
};

const useResponsiveChartWidth = () => {
  const [svgWidth, setSvgWidth] = useState(() => {
    if (typeof window === 'undefined') return 920;
    if (window.innerWidth <= 560) return 440;
    if (window.innerWidth <= 860) return 660;
    return 920;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleResize = () => {
      const next = window.innerWidth <= 560 ? 440 : (window.innerWidth <= 860 ? 660 : 920);
      setSvgWidth((prev) => (prev === next ? prev : next));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return svgWidth;
};

const ProjectDevelopmentChart = ({
  prompts = [],
  workspaceLabel = 'jouw merk',
  metric = 'visibility',
  onMetricChange,
  currVisibilityPct = 0,
  baseVisibilityPct = 0,
  currAvgPos = null,
  baseAvgPos = null,
  latestDateLabel = null,
  baselineDateLabel = null
}) => {
  const [hoverIdx, setHoverIdx] = useState(null);
  const areaGradId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  // Aggregate across prompt histories by YYYY-MM-DD date
  const dateBuckets = new Map();
  prompts.forEach((p) => {
    const hist = Array.isArray(p.history) ? p.history : [];
    hist.forEach((h) => {
      const dKey = String(h?.date || h?.displayDate || '').slice(0, 10);
      if (!dKey) return;
      if (!dateBuckets.has(dKey)) {
        dateBuckets.set(dKey, {
          key: dKey,
          label: compactDutchDate(h?.date || h?.displayDate || dKey),
          mentions: 0,
          checks: 0,
          positions: []
        });
      }
      const b = dateBuckets.get(dKey);
      const mTotal = Math.max(0, Number(h?.totalModels ?? p.totalModels ?? 0));
      const mCount = Math.max(0, Number(h?.totalMentions ?? (h?.mentioned ? 1 : 0)));
      b.mentions += mCount;
      b.checks += mTotal;
      const posVal = (h?.mentioned || mCount > 0) ? parsePositionFloat(h?.position) : null;
      if (posVal !== null) b.positions.push(posVal);
    });
  });

  const sortedPoints = Array.from(dateBuckets.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .map((b) => ({
      key: b.key,
      label: b.label,
      visibility: b.checks > 0 ? Math.round((b.mentions / b.checks) * 100) : 0,
      position: b.positions.length > 0
        ? (b.positions.reduce((s, v) => s + v, 0) / b.positions.length)
        : null
    }));

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentPoint = {
    key: 'current',
    label: compactDutchDate(latestDateLabel || todayIso) || 'Nu',
    visibility: currVisibilityPct,
    position: currAvgPos
  };

  if (sortedPoints.length === 0) {
    sortedPoints.push(
      {
        key: 'baseline',
        label: compactDutchDate(baselineDateLabel || todayIso) || '0-meting',
        visibility: baseVisibilityPct,
        position: baseAvgPos
      },
      currentPoint
    );
  } else if (sortedPoints.length === 1) {
    const only = sortedPoints[0];
    if (only.visibility !== currVisibilityPct || only.position !== currAvgPos) {
      sortedPoints.push(currentPoint);
    } else {
      sortedPoints.push({ ...currentPoint, label: only.label === currentPoint.label ? 'Nu' : currentPoint.label });
    }
  } else {
    // Ensure final point reflects live current aggregate
    const last = sortedPoints[sortedPoints.length - 1];
    last.visibility = currVisibilityPct;
    if (currAvgPos !== null) last.position = currAvgPos;
  }

  const isPosMode = metric === 'position';
  const lineColor = '#440099';

  const W = useResponsiveChartWidth();
  const H = 205;
  const padL = 44;
  const padR = 18;
  const padT = 16;
  const padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yToSvg = (val) => {
    if (isPosMode) {
      const clamped = Math.max(1, Math.min(10, Number(val || 10)));
      return padT + ((clamped - 1) / 9) * plotH;
    }
    const clamped = Math.max(0, Math.min(100, Number(val || 0)));
    return padT + (1 - clamped / 100) * plotH;
  };

  const plotted = sortedPoints.map((pt, idx) => {
    const val = isPosMode ? (pt.position ?? baseAvgPos ?? 5) : pt.visibility;
    const x = padL + (idx / Math.max(1, sortedPoints.length - 1)) * plotW;
    const y = yToSvg(val);
    return { ...pt, x, y, val };
  });

  const linePath = plotted.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${plotted[plotted.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${plotted[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const baselineVal = isPosMode ? baseAvgPos : baseVisibilityPct;
  const baselineY = baselineVal !== null && baselineVal !== undefined ? yToSvg(baselineVal) : null;

  const yTicks = isPosMode
    ? [
      { v: 1, label: '#1,0' },
      { v: 3, label: '#3,0' },
      { v: 5, label: '#5,0' },
      { v: 8, label: '#8,0' },
      { v: 10, label: '#10,0' }
    ]
    : [
      { v: 100, label: '100%' },
      { v: 75, label: '75%' },
      { v: 50, label: '50%' },
      { v: 25, label: '25%' },
      { v: 0, label: '0%' }
    ];

  const maxXLabels = W <= 500 ? 4 : 7;
  const labelStep = Math.max(1, Math.ceil((plotted.length - 1) / (maxXLabels - 1)));

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      border: '1px solid #E6E5EE',
      borderRadius: '12px',
      padding: W <= 500 ? '16px 14px' : '20px 24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px'
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.01em' }}>
          Ontwikkeling over tijd
        </h2>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          {[
            { id: 'visibility', label: 'Zichtbaarheid' },
            { id: 'position', label: 'Positie' }
          ].map((opt) => {
            const active = metric === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onMetricChange && onMetricChange(opt.id)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '10px',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  backgroundColor: active ? '#440099' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#2B2A33',
                  border: active ? '1px solid #440099' : '1px solid #DAD8E5',
                  transition: 'all 0.14s ease'
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%' }} onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
          <defs>
            <linearGradient id={`proj_dev_${areaGradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.12" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((t) => {
            const y = yToSvg(t.v);
            return (
              <g key={t.label}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#F0EFF5" strokeWidth="1" />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#8C8A99"
                  fontSize="11"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {baselineY !== null && (
            <line
              x1={padL}
              y1={baselineY}
              x2={W - padR}
              y2={baselineY}
              stroke="#9E9CAB"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
          )}

          <path d={areaPath} fill={`url(#proj_dev_${areaGradId})`} />
          <path d={linePath} fill="none" stroke={lineColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

          {plotted.map((pt, idx) => {
            const isLast = idx === plotted.length - 1;
            const isHovered = hoverIdx === idx;
            const showLabel = idx === 0 || isLast || idx % labelStep === 0;
            return (
              <g key={`${pt.key}_${idx}`}>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={H - 8}
                    textAnchor={idx === 0 ? 'start' : (isLast ? 'end' : 'middle')}
                    fill="#6B6979"
                    fontSize="11.5"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {pt.label}
                  </text>
                )}
                {(isLast || isHovered) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 4.2}
                    fill={lineColor}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                )}
                <rect
                  x={pt.x - Math.max(18, plotW / (plotted.length * 2))}
                  y={padT}
                  width={Math.max(36, plotW / plotted.length)}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && plotted[hoverIdx] && (
          <div style={{
            position: 'absolute',
            top: '6px',
            right: '12px',
            backgroundColor: '#1C1B22',
            color: '#FFFFFF',
            padding: '6px 11px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 500,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ color: '#C9C7D4' }}>{plotted[hoverIdx].label}</span>
            <span style={{ fontWeight: 600 }}>
              {isPosMode
                ? (plotted[hoverIdx].position !== null ? formatPositionHash(plotted[hoverIdx].position) : '—')
                : `${plotted[hoverIdx].visibility}%`}
            </span>
          </div>
        )}
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '18px',
        fontSize: '12px',
        color: '#5E5C6E',
        paddingTop: '4px',
        borderTop: '1px solid #F3F2F7'
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ width: '14px', height: '2px', backgroundColor: lineColor, display: 'inline-block', borderRadius: '2px' }} />
          <span>{workspaceLabel}</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
          <span style={{ width: '14px', height: '0px', borderTop: '1.5px dashed #9E9CAB', display: 'inline-block' }} />
          <span>0-meting</span>
        </span>
      </div>
    </div>
  );
};

const NulmetingHistoryChart = ({
  history = [],
  mode = 'prompt',
  currentMetrics = null,
  workspaceLabel = 'jouw merk',
  title = 'Ontwikkeling over tijd',
  actionLabel = null,
  onActionClick = null,
  compact = false
}) => {
  const [metric, setMetric] = useState('visibility');
  const [hoverIdx, setHoverIdx] = useState(null);
  const areaGradId = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const mapSnapshot = (h, idx, totalLen) => {
    const isPrompt = mode === 'prompt';
    const mCount = Number(h?.totalMentions ?? 0);
    const mTotal = Number(h?.totalModels ?? 0);
    const mentioned = isPrompt
      ? Boolean(h?.mentioned || mCount > 0)
      : Number(h?.sov ?? 0) > 0;
    let pct = 0;
    if (isPrompt) {
      if (h?.overallScore !== undefined && h?.overallScore !== null && !Number.isNaN(Number(h.overallScore))) {
        pct = Math.max(0, Math.min(100, Math.round(Number(h.overallScore))));
      } else if (mTotal > 0) {
        pct = Math.max(0, Math.min(100, Math.round((mCount / mTotal) * 100)));
      } else {
        pct = mentioned ? 100 : 0;
      }
    } else {
      pct = Math.max(0, Math.min(100, Math.round(Number(h?.sov ?? 0))));
    }

    const posFloat = parsePositionFloat(h?.position);
    const isBase = idx === 0 || Boolean(h?.isBaseline);
    const stepTitle = isBase ? '0-meting' : (idx === totalLen - 1 ? 'Nu' : `Meting ${idx + 1}`);
    const subDate = compactDutchDate(h?.displayDate || h?.date || '');

    return {
      key: `${idx}_${h?.date || stepTitle}`,
      label: subDate || stepTitle,
      isBaseline: isBase,
      mentioned,
      visibility: pct,
      position: posFloat
    };
  };

  const rawArr = Array.isArray(history) && history.length > 0 ? history : (currentMetrics ? [currentMetrics] : []);
  let points = rawArr.map((h, i) => mapSnapshot(h, i, rawArr.length));

  if (points.length === 0) {
    points = [
      { key: 'base', label: '0-meting', isBaseline: true, mentioned: false, visibility: 0, position: null },
      { key: 'curr', label: 'Nu', isBaseline: false, mentioned: false, visibility: 0, position: null }
    ];
  } else if (points.length === 1) {
    const first = points[0];
    const cur = currentMetrics ? mapSnapshot({ ...currentMetrics, isBaseline: false }, 1, 2) : { ...first, isBaseline: false };
    points = [
      { ...first, key: 'base', label: first.label || '0-meting', isBaseline: true },
      { ...cur, key: 'curr', label: cur.label && cur.label !== first.label ? cur.label : 'Nu', isBaseline: false }
    ];
  } else if (currentMetrics) {
    const cur = mapSnapshot({ ...currentMetrics, isBaseline: false }, points.length - 1, points.length);
    const last = points[points.length - 1];
    last.visibility = cur.visibility;
    if (cur.position !== null) last.position = cur.position;
  }

  const isPosMode = metric === 'position';
  const lineColor = '#440099';

  const W = useResponsiveChartWidth();
  const H = compact ? 180 : 205;
  const padL = 44;
  const padR = 18;
  const padT = 16;
  const padB = 32;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const yToSvg = (val) => {
    if (isPosMode) {
      const clamped = Math.max(1, Math.min(10, Number(val || 10)));
      return padT + ((clamped - 1) / 9) * plotH;
    }
    const clamped = Math.max(0, Math.min(100, Number(val || 0)));
    return padT + (1 - clamped / 100) * plotH;
  };

  const basePoint = points[0];
  const fallbackPos = points.find((p) => p.position !== null)?.position ?? 5;

  const plotted = points.map((pt, idx) => {
    const val = isPosMode ? (pt.position ?? basePoint?.position ?? fallbackPos) : pt.visibility;
    const x = padL + (idx / Math.max(1, points.length - 1)) * plotW;
    const y = yToSvg(val);
    return { ...pt, x, y, val };
  });

  const linePath = plotted.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L ${plotted[plotted.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${plotted[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  const baselineVal = isPosMode ? basePoint?.position : basePoint?.visibility;
  const baselineY = baselineVal !== null && baselineVal !== undefined ? yToSvg(baselineVal) : null;

  const yTicks = isPosMode
    ? [
      { v: 1, label: '#1,0' },
      { v: 3, label: '#3,0' },
      { v: 5, label: '#5,0' },
      { v: 8, label: '#8,0' },
      { v: 10, label: '#10,0' }
    ]
    : [
      { v: 100, label: '100%' },
      { v: 75, label: '75%' },
      { v: 50, label: '50%' },
      { v: 25, label: '25%' },
      { v: 0, label: '0%' }
    ];

  const maxXLabels = W <= 500 ? 4 : 7;
  const labelStep = Math.max(1, Math.ceil((plotted.length - 1) / (maxXLabels - 1)));

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E6E5EE',
        borderRadius: '12px',
        padding: W <= 500 ? '16px 14px' : (compact ? '16px 20px' : '20px 24px'),
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.01em' }}>
          {title}
        </h2>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
          {[
            { id: 'visibility', label: mode === 'keyword' ? 'Zichtbaarheid' : 'Zichtbaarheid' },
            { id: 'position', label: 'Positie' }
          ].map((opt) => {
            const active = metric === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMetric(opt.id)}
                style={{
                  padding: '6px 13px',
                  borderRadius: '10px',
                  fontSize: '12.5px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  backgroundColor: active ? '#440099' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#2B2A33',
                  border: active ? '1px solid #440099' : '1px solid #DAD8E5',
                  transition: 'all 0.14s ease'
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%' }} onMouseLeave={() => setHoverIdx(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block', overflow: 'visible' }}>
          <defs>
            <linearGradient id={`kw_dev_${areaGradId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.12" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {yTicks.map((t) => {
            const y = yToSvg(t.v);
            return (
              <g key={t.label}>
                <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="#F0EFF5" strokeWidth="1" />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#8C8A99"
                  fontSize="11"
                  fontFamily="Inter, system-ui, sans-serif"
                >
                  {t.label}
                </text>
              </g>
            );
          })}

          {baselineY !== null && (
            <line
              x1={padL}
              y1={baselineY}
              x2={W - padR}
              y2={baselineY}
              stroke="#9E9CAB"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
          )}

          <path d={areaPath} fill={`url(#kw_dev_${areaGradId})`} />
          <path d={linePath} fill="none" stroke={lineColor} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

          {plotted.map((pt, idx) => {
            const isLast = idx === plotted.length - 1;
            const isHovered = hoverIdx === idx;
            const showLabel = idx === 0 || isLast || idx % labelStep === 0;
            return (
              <g key={`${pt.key}_${idx}`}>
                {showLabel && (
                  <text
                    x={pt.x}
                    y={H - 8}
                    textAnchor={idx === 0 ? 'start' : (isLast ? 'end' : 'middle')}
                    fill="#6B6979"
                    fontSize="11.5"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {pt.label}
                  </text>
                )}
                {(isLast || isHovered) && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isHovered ? 5 : 4.2}
                    fill={lineColor}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />
                )}
                <rect
                  x={pt.x - Math.max(18, plotW / (plotted.length * 2))}
                  y={padT}
                  width={Math.max(36, plotW / plotted.length)}
                  height={plotH}
                  fill="transparent"
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHoverIdx(idx)}
                />
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && plotted[hoverIdx] && (
          <div style={{
            position: 'absolute',
            top: '6px',
            right: '12px',
            backgroundColor: '#1C1B22',
            color: '#FFFFFF',
            padding: '6px 11px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 500,
            pointerEvents: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span style={{ color: '#C9C7D4' }}>{plotted[hoverIdx].label}</span>
            <span style={{ fontWeight: 600 }}>
              {isPosMode
                ? (plotted[hoverIdx].position !== null ? formatPositionHash(plotted[hoverIdx].position) : '—')
                : `${plotted[hoverIdx].visibility}%`}
            </span>
          </div>
        )}
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        fontSize: '12px',
        color: '#5E5C6E',
        paddingTop: '4px',
        borderTop: '1px solid #F3F2F7'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
            <span style={{ width: '14px', height: '2px', backgroundColor: lineColor, display: 'inline-block', borderRadius: '2px' }} />
            <span>{workspaceLabel}</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px' }}>
            <span style={{ width: '14px', height: '0px', borderTop: '1.5px dashed #9E9CAB', display: 'inline-block' }} />
            <span>0-meting</span>
          </span>
        </div>

        {actionLabel && onActionClick && (
          <button
            type="button"
            onClick={onActionClick}
            style={{
              background: 'none',
              border: 'none',
              color: '#440099',
              fontWeight: 500,
              fontSize: '12px',
              cursor: 'pointer',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <span>{actionLabel}</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>
    </div>
  );
};

const FaviconImage = ({ domain, fallbackLabel, fallbackBg, fallbackColor, size = 20, style = {} }) => {
  const [error, setError] = useState(false);
  const cleanDomain = (domain || '')
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split('/')[0]
    .split('?')[0]
    .trim();

  useEffect(() => {
    setError(false);
  }, [cleanDomain]);

  if (error || !cleanDomain) {
    return (
      <span style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: size > 22 ? '6px' : '4px',
        backgroundColor: fallbackBg || '#64748b',
        color: fallbackColor || 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size > 22 ? '11px' : '9px',
        fontWeight: 800,
        ...style
      }}>
        {fallbackLabel ? fallbackLabel[0]?.toUpperCase() : '?'}
      </span>
    );
  }

  const faviconUrl = `/favicon-proxy?domain=${encodeURIComponent(cleanDomain)}&sz=${size * 2}`;

  return (
    <img
      src={faviconUrl}
      alt={fallbackLabel || cleanDomain}
      referrerPolicy="no-referrer"
      onError={() => setError(true)}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: size > 22 ? '6px' : '4px',
        objectFit: 'contain',
        ...style
      }}
    />
  );
};

const normalizeExternalUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let u = rawUrl.trim().replace(/^<|>$/g, '');
  // Strip optional markdown title at the end: https://example.com "Title"
  const spaceQuoteIdx = u.search(/\s+["']/);
  if (spaceQuoteIdx > 0) {
    u = u.slice(0, spaceQuoteIdx).trim();
  }
  if (u.startsWith('/url?q=') || u.includes('google.com/url?q=') || u.includes('google.nl/url?q=')) {
    try {
      const qPart = u.split('url?q=')[1]?.split('&')[0];
      if (qPart) return decodeURIComponent(qPart);
    } catch (e) { }
  }
  if (u.startsWith('//')) return `https:${u}`;
  if (u.startsWith('/search?') || u.startsWith('/maps') || u.startsWith('/th?')) return `https://www.google.nl${u}`;
  if (u.startsWith('www.')) return `https://${u}`;
  return u;
};

const extractDomainFromUrl = (rawUrl) => {
  try {
    const norm = normalizeExternalUrl(rawUrl);
    if (!norm) return '';
    const parsed = new URL(norm);
    return parsed.hostname.replace(/^www\./i, '').toLowerCase();
  } catch (e) {
    return String(rawUrl || '')
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0]
      .split('?')[0]
      .trim();
  }
};

const isSpacerOrInvalidImage = (url) => {
  if (!url) return true;
  const u = url.trim();
  if (u.includes('R0lGODlhAQAB')) return true; // 1x1 transparent tracking gif
  if (u.startsWith('data:image/svg') || u === 'about:blank' || u === '#') return true;
  return !(u.startsWith('http://') || u.startsWith('https://') || u.startsWith('data:image/'));
};

const RichImageItem = ({ src, alt, href }) => {
  const [hidden, setHidden] = useState(false);
  const cleanSrc = normalizeExternalUrl(src);
  if (hidden || isSpacerOrInvalidImage(cleanSrc)) return null;

  const imgEl = (
    <img
      src={cleanSrc}
      alt={alt && alt !== 'image' ? alt : 'AI Resultaat afbeelding'}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setHidden(true)}
      onLoad={(e) => {
        if (e.currentTarget.naturalWidth <= 2 && e.currentTarget.naturalHeight <= 2) {
          setHidden(true);
        }
      }}
      style={{
        maxWidth: '220px',
        maxHeight: '140px',
        width: 'auto',
        height: 'auto',
        borderRadius: '8px',
        border: '1px solid #e2e8f0',
        objectFit: 'cover',
        backgroundColor: '#ffffff',
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        display: 'block'
      }}
    />
  );

  const cleanHref = href ? normalizeExternalUrl(href) : '';
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: '4px', margin: '6px 8px 6px 0', verticalAlign: 'middle' }}>
      {cleanHref && cleanHref.startsWith('http') ? (
        <a href={cleanHref} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none', display: 'inline-block' }}>
          {imgEl}
        </a>
      ) : imgEl}
      {alt && alt !== 'image' && alt !== 'Afbeelding' && alt.length <= 60 && (
        <span style={{ fontSize: '10px', color: '#64748b', maxWidth: '220px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {alt}
        </span>
      )}
    </span>
  );
};

const renderInlineRichTokens = (text, targetCompany, citationsList = [], keyPrefix = 'tok') => {
  if (!text) return null;
  let cleanedText = String(text);

  // Combined tokenizer for:
  // 1. Linked Markdown Image: [![alt](imgUrl)](linkUrl)
  // 2. Markdown Image: ![alt](imgUrl)
  // 3. Markdown Link: [label](url)
  // 4. Citation reference: [1], [2]
  // 5. Bold text: **bold**
  // 6. Bare URL: https://... or http://...
  const tokenRegex = /(\[!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)|!\[([^\]]*)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)|\[(\d{1,2})\]|\*\*([^*]+)\*\*|(?:https?:\/\/|www\.)[^\s<)\]]+)/gi;

  const nodes = [];
  let lastIndex = 0;
  let match;
  let partIdx = 0;

  const pushPlainWithBrandHighlight = (plainStr, pKey) => {
    if (!plainStr) return;
    const cleanTarget = (targetCompany || '').replace(/\.(nl|com|eu|de|be|org|net|io)$/i, '').trim();
    if (!cleanTarget || cleanTarget.length < 2) {
      nodes.push(<React.Fragment key={pKey}>{plainStr}</React.Fragment>);
      return;
    }
    const escaped = cleanTarget.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const brandRegex = new RegExp(`(${escaped}(?:\\.[a-z]{2,4})?)`, 'gi');
    const splits = plainStr.split(brandRegex);
    splits.forEach((s, sIdx) => {
      if (!s) return;
      if (s.match(brandRegex)) {
        nodes.push(
          <strong key={`${pKey}_b_${sIdx}`} style={{
            backgroundColor: 'rgba(68, 0, 153, 0.10)',
            color: '#440099',
            padding: '1px 5px',
            borderRadius: '4px',
            fontWeight: 800
          }}>
            {s}
          </strong>
        );
      } else {
        nodes.push(<React.Fragment key={`${pKey}_t_${sIdx}`}>{s}</React.Fragment>);
      }
    });
  };

  while ((match = tokenRegex.exec(cleanedText)) !== null) {
    if (match.index > lastIndex) {
      pushPlainWithBrandHighlight(cleanedText.slice(lastIndex, match.index), `${keyPrefix}_plain_${partIdx++}`);
    }

    const fullMatch = match[0];

    if (match[2] !== undefined && match[3] !== undefined && match[4] !== undefined) {
      // 1. Linked Markdown Image [![alt](img)](href)
      nodes.push(
        <RichImageItem
          key={`${keyPrefix}_limg_${partIdx++}`}
          alt={match[2]}
          src={match[3]}
          href={match[4]}
        />
      );
    } else if (match[5] !== undefined && match[6] !== undefined) {
      // 2. Standalone Markdown Image ![alt](img)
      nodes.push(
        <RichImageItem
          key={`${keyPrefix}_img_${partIdx++}`}
          alt={match[5]}
          src={match[6]}
        />
      );
    } else if (match[7] !== undefined && match[8] !== undefined) {
      // 3. Markdown Link [label](url)
      const rawLabel = match[7].replace(/^\*\*|\*\*$/g, '').trim();
      const resolvedUrl = normalizeExternalUrl(match[8]);
      const dom = extractDomainFromUrl(resolvedUrl);
      if (resolvedUrl && (resolvedUrl.startsWith('http://') || resolvedUrl.startsWith('https://'))) {
        nodes.push(
          <a
            key={`${keyPrefix}_lnk_${partIdx++}`}
            href={resolvedUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{
              color: '#2563eb',
              fontWeight: 600,
              textDecoration: 'none',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              padding: '1px 7px',
              borderRadius: '6px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '12px',
              margin: '0 2px',
              verticalAlign: 'baseline'
            }}
          >
            {dom && <FaviconImage domain={dom} fallbackLabel={dom} size={13} />}
            <span>{rawLabel || dom || resolvedUrl}</span>
            <span style={{ fontSize: '10px', opacity: 0.75 }}>↗</span>
          </a>
        );
      } else {
        pushPlainWithBrandHighlight(rawLabel, `${keyPrefix}_lbl_${partIdx++}`);
      }
    } else if (match[9] !== undefined) {
      // 4. Citation reference number [1]
      const refNum = parseInt(match[9], 10);
      const citObj = Array.isArray(citationsList) && citationsList[refNum - 1] ? citationsList[refNum - 1] : null;
      const citUrl = citObj ? normalizeExternalUrl(typeof citObj === 'string' ? citObj : citObj.url) : '';
      if (citUrl && citUrl.startsWith('http')) {
        const citDom = extractDomainFromUrl(citUrl);
        nodes.push(
          <a
            key={`${keyPrefix}_ref_${partIdx++}`}
            href={citUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            title={citObj?.title || citUrl}
            style={{
              fontSize: '10px',
              fontWeight: 800,
              color: '#440099',
              backgroundColor: '#f3e8ff',
              border: '1px solid #d8b4fe',
              borderRadius: '10px',
              padding: '1px 6px',
              margin: '0 2px',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '3px',
              verticalAlign: 'super'
            }}
          >
            {citDom && <FaviconImage domain={citDom} fallbackLabel={String(refNum)} size={11} />}
            [{refNum}]
          </a>
        );
      } else {
        nodes.push(
          <span key={`${keyPrefix}_refplain_${partIdx++}`} style={{ fontSize: '10px', color: '#64748b', fontWeight: 700, verticalAlign: 'super' }}>
            [{refNum}]
          </span>
        );
      }
    } else if (match[10] !== undefined) {
      // 5. Bold **text**
      nodes.push(
        <strong key={`${keyPrefix}_bold_${partIdx++}`} style={{ fontWeight: 700, color: '#0f172a' }}>
          {renderInlineRichTokens(match[10], targetCompany, citationsList, `${keyPrefix}_bsub_${partIdx}`)}
        </strong>
      );
    } else {
      // 6. Bare URL
      let rawBare = fullMatch;
      let trailingPunct = '';
      while (/[.,;:!?)]$/.test(rawBare)) {
        trailingPunct = rawBare.slice(-1) + trailingPunct;
        rawBare = rawBare.slice(0, -1);
      }
      const normBare = normalizeExternalUrl(rawBare);
      const isImgUrl = /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(normBare) || normBare.includes('encrypted-tbn0.gstatic.com/images');
      if (isImgUrl) {
        nodes.push(<RichImageItem key={`${keyPrefix}_bimg_${partIdx++}`} src={normBare} alt="" />);
      } else {
        const dom = extractDomainFromUrl(normBare);
        nodes.push(
          <a
            key={`${keyPrefix}_blnk_${partIdx++}`}
            href={normBare}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            style={{
              color: '#2563eb',
              fontWeight: 600,
              textDecoration: 'underline',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              margin: '0 2px'
            }}
          >
            {dom && <FaviconImage domain={dom} fallbackLabel={dom} size={13} />}
            <span>{dom || normBare}</span>
            <span style={{ fontSize: '10px' }}>↗</span>
          </a>
        );
      }
      if (trailingPunct) {
        nodes.push(<React.Fragment key={`${keyPrefix}_punct_${partIdx++}`}>{trailingPunct}</React.Fragment>);
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < cleanedText.length) {
    pushPlainWithBrandHighlight(cleanedText.slice(lastIndex), `${keyPrefix}_end_${partIdx++}`);
  }

  return nodes;
};

export const RichAiMarkdownView = ({ content, targetCompany, citations = [] }) => {
  if (!content) return null;

  const lines = String(content).replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx];
    const trimmed = line.trim();

    if (!trimmed) {
      idx++;
      continue;
    }

    // 1. Markdown Table Block
    if (trimmed.startsWith('|') && trimmed.split('|').length >= 3) {
      const tableLines = [];
      while (idx < lines.length && lines[idx].trim().startsWith('|')) {
        tableLines.push(lines[idx].trim());
        idx++;
      }
      const parsedRows = tableLines
        .map(tl => tl.replace(/^\||\|$/g, '').split('|').map(c => c.trim()))
        .filter(cells => !cells.every(c => /^[\s:-]*$/.test(c)));

      if (parsedRows.length > 0) {
        const headerRow = parsedRows[0];
        const bodyRows = parsedRows.slice(1);
        blocks.push(
          <div key={`tbl_${idx}`} style={{ overflowX: 'auto', margin: '10px 0', borderRadius: '8px', border: '1px solid #e2e8f0', backgroundColor: '#ffffff' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
                  {headerRow.map((hCell, hIdx) => (
                    <th key={hIdx} style={{ padding: '8px 12px', fontWeight: 700, color: '#1e293b' }}>
                      {renderInlineRichTokens(hCell, targetCompany, citations, `th_${idx}_${hIdx}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              {bodyRows.length > 0 && (
                <tbody>
                  {bodyRows.map((bRow, rIdx) => (
                    <tr key={rIdx} style={{ borderBottom: rIdx < bodyRows.length - 1 ? '1px solid #f1f5f9' : 'none' }}>
                      {bRow.map((bCell, cIdx) => (
                        <td key={cIdx} style={{ padding: '8px 12px', color: '#334155', verticalAlign: 'top' }}>
                          {renderInlineRichTokens(bCell, targetCompany, citations, `td_${idx}_${rIdx}_${cIdx}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              )}
            </table>
          </div>
        );
        continue;
      }
    }

    // 2. Markdown Headings (#, ##, ###, ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const fontSize = level === 1 ? '16px' : level === 2 ? '15px' : '14px';
      blocks.push(
        <div key={`h_${idx}`} style={{ fontSize, fontWeight: 800, color: '#0f172a', marginTop: '10px', marginBottom: '4px', fontFamily: "'Outfit', sans-serif" }}>
          {renderInlineRichTokens(headingMatch[2], targetCompany, citations, `h_${idx}`)}
        </div>
      );
      idx++;
      continue;
    }

    // 3. Unordered / Ordered List Items
    const listMatch = trimmed.match(/^(\d{1,2}[.)]|[-*•])\s+(.+)$/);
    if (listMatch) {
      const listItems = [];
      while (idx < lines.length) {
        const lTrim = lines[idx].trim();
        const m = lTrim.match(/^(\d{1,2}[.)]|[-*•])\s+(.+)$/);
        if (!m) break;
        listItems.push({ marker: m[1], body: m[2], lineIdx: idx });
        idx++;
      }
      blocks.push(
        <div key={`list_${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: '6px', margin: '6px 0' }}>
          {listItems.map((li, lIdx) => (
            <div key={lIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', paddingLeft: '4px' }}>
              <span style={{ fontWeight: 700, color: '#440099', minWidth: '18px', flexShrink: 0 }}>
                {li.marker.length > 1 ? li.marker : '•'}
              </span>
              <div style={{ flex: 1, lineHeight: '1.6' }}>
                {renderInlineRichTokens(li.body, targetCompany, citations, `li_${li.lineIdx}`)}
              </div>
            </div>
          ))}
        </div>
      );
      continue;
    }

    // 4. Standard Paragraph Line
    blocks.push(
      <div key={`p_${idx}`} style={{ marginBottom: '8px', lineHeight: '1.65' }}>
        {renderInlineRichTokens(trimmed, targetCompany, citations, `p_${idx}`)}
      </div>
    );
    idx++;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
      {blocks}
    </div>
  );
};

const EngineLogos = {
  chatgpt: (
    <img
      src="https://www.google.com/s2/favicons?domain=openai.com&sz=48"
      alt="ChatGPT"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  ),
  aioverviews: (
    <img
      src="https://www.google.com/s2/favicons?domain=google.com&sz=48"
      alt="AI Overviews"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  ),
  aimode: renderEngineBadgeIcon('aimode', 20),
  gemini: (
    <img
      src="https://www.google.com/s2/favicons?domain=gemini.google.com&sz=48"
      alt="Gemini"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  ),
  perplexity: (
    <img
      src="https://www.google.com/s2/favicons?domain=perplexity.ai&sz=48"
      alt="Perplexity"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  ),
  claude: (
    <img
      src="https://www.google.com/s2/favicons?domain=claude.ai&sz=48"
      alt="Claude"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  ),
  copilot: (
    <img
      src="https://www.google.com/s2/favicons?domain=copilot.microsoft.com&sz=48"
      alt="Copilot"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  ),
  meta: (
    <img
      src="https://www.google.com/s2/favicons?domain=meta.ai&sz=48"
      alt="Meta AI"
      style={{ width: 22, height: 22, borderRadius: '4px', objectFit: 'contain' }}
    />
  )
};

export default function Keywords({ currentUser, activeWorkspace, activeClient, enabledEngines, onUpdateAddonPrompts, onOpenGuide }) {
  const isStaffOrAdmin = currentUser?.role === 'medewerker' || currentUser?.role === 'admin';
  const isReadOnly = !isStaffOrAdmin;
  const [keywords, setKeywords] = useState([]);
  const [standalonePrompts, setStandalonePrompts] = useState([]);
  const [mainViewTab, setMainViewTab] = useState('all_prompts');
  const [projectChartMetric, setProjectChartMetric] = useState('visibility');
  const [projectInfo, setProjectInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedKeyword, setSelectedKeyword] = useState(null);
  const [detailTab, setDetailTab] = useState('rankings');
  const [editPromptModes, setEditPromptModes] = useState({});
  const [customPromptInputs, setCustomPromptInputs] = useState({});
  const [generatingPromptsForKw, setGeneratingPromptsForKw] = useState({});
  const [recommending, setRecommending] = useState(false);
  const [keywordInput, setKeywordInput] = useState('');
  const [directPromptKeywordId, setDirectPromptKeywordId] = useState('');
  const [generateAiPromptsOnAdd, setGenerateAiPromptsOnAdd] = useState(false);
  const [customPromptsOnAdd, setCustomPromptsOnAdd] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isArchivedOpen, setIsArchivedOpen] = useState(false);
  const [totalUsedPrompts, setTotalUsedPrompts] = useState(0);
  const [scanningPrompts, setScanningPrompts] = useState({});
  const [expandedPrompts, setExpandedPrompts] = useState({});
  const [expandedEngines, setExpandedEngines] = useState({});
  const [selectedKeywordIds, setSelectedKeywordIds] = useState([]);
  const [limitAlert, setLimitAlert] = useState(null);
  const [crawlingStatus, setCrawlingStatus] = useState(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [editingPromptId, setEditingPromptId] = useState(null);
  const [editingPromptText, setEditingPromptText] = useState('');
  const [savingEditedPrompt, setSavingEditedPrompt] = useState(false);
  const [resettingNulmeting, setResettingNulmeting] = useState(false);
  const [nulmetingBanner, setNulmetingBanner] = useState(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportKeywordId, setReportKeywordId] = useState(null);
  const [addingPromptsBusy, setAddingPromptsBusy] = useState(false);
  const [bulkRescrapingBusy, setBulkRescrapingBusy] = useState(false);
  const [rescrapingAllPrompts, setRescrapingAllPrompts] = useState(false);
  const [progressTick, setProgressTick] = useState(() => Date.now());
  const [crawlFinishedFlash, setCrawlFinishedFlash] = useState(null);

  const scanStartedAtRef = useRef({});
  const sessionPromptIdsRef = useRef(new Set());
  const sessionMaxPctRef = useRef(0);
  const sessionPrepStartedAtRef = useRef(null);
  const pollInFlightRef = useRef(false);
  const wasWorkActiveRef = useRef(false);
  const wasActionInFlightRef = useRef(false);

  const formatPromptFromApi = (p) => ({
    id: p.id,
    keyword_id: p.keyword_id || null,
    keyword_text: p.keyword_text || null,
    text: p.prompt_text || p.text || '',
    status: p.status || (p.results ? (p.brand_mentioned ? 'Cited' : 'Not Cited') : 'pending'),
    processingElapsedSec: Number(p.processingElapsedSec || 0),
    mentioned: Boolean(p.mentioned ?? p.brand_mentioned ?? (p.status === 'Cited')),
    position: p.position || '-',
    totalMentions: p.totalMentions ?? 0,
    totalModels: p.totalModels ?? 0,
    failedModelsCount: p.failedModelsCount ?? 0,
    overallScore: p.overallScore ?? 0,
    engines: Array.isArray(p.engines) ? p.engines : [],
    brandsCount: p.brandsCount || 0,
    sourcesCount: p.sourcesCount || 0,
    brands: Array.isArray(p.brands) ? p.brands : [],
    modelMentions: p.modelMentions || null,
    responseSummary: p.responseSummary || '',
    citations: p.citations || null,
    history: Array.isArray(p.history) ? p.history : [],
    baseline: p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null),
    lastUpdated: p.lastUpdated || null
  });

  const formatKeywordFromApi = (k) => ({
    id: k.id,
    text: k.keyword_text || k.keyword || '',
    rank: k.rank_google || k.rank || '-',
    sov: k.share_of_voice ?? (k.competitors && k.competitors[0] ? k.competitors[0].sov : 0),
    position: k.average_position || (k.competitors && k.competitors[0] ? k.competitors[0].position : '-'),
    volume: (() => {
      const rawVol = k.search_volume !== undefined && k.search_volume !== null ? k.search_volume : k.monthly_searches;
      if (rawVol === null || rawVol === undefined || rawVol === '') return '—';
      const numVol = Number(rawVol);
      if (Number.isNaN(numVol)) return String(rawVol);
      if (numVol === 0) return '< 10';
      return numVol.toLocaleString('nl-NL');
    })(),
    is_crawling: !!k.is_crawling,
    is_archived: Boolean(k.is_archived),
    brands: k.brands_mentioned ? String(k.brands_mentioned).split(',').map(b => b.trim()).filter(Boolean) : [],
    competitors: k.competitors || [],
    history: Array.isArray(k.history) ? k.history : [],
    baseline: k.baseline || (Array.isArray(k.history) && k.history.length > 0 ? k.history[0] : null),
    last_updated: k.last_updated || null,
    prompts: (k.prompts || []).map(formatPromptFromApi)
  });

  const handleSelectAllKeywords = (e) => {
    if (e.target.checked) {
      setSelectedKeywordIds(filteredKeywords.map(k => k.id));
    } else {
      setSelectedKeywordIds([]);
    }
  };

  const handleSelectKeyword = (id, checked) => {
    if (checked) {
      setSelectedKeywordIds(prev => [...prev, id]);
    } else {
      setSelectedKeywordIds(prev => prev.filter(x => x !== id));
    }
  };

  const handleBulkArchiveKeywords = async () => {
    if (!isStaffOrAdmin || selectedKeywordIds.length === 0) return;
    if (!window.confirm(`Weet u zeker dat u de ${selectedKeywordIds.length} geselecteerde zoekwoorden wilt archiveren?`)) return;

    try {
      const response = await fetch('/api/keywords/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedKeywordIds,
          force: false,
          userId: currentUser?.id,
          role: currentUser?.role
        })
      });
      const data = await response.json();
      if (data.success) {
        setKeywords(prev => {
          const next = prev.map(k => selectedKeywordIds.includes(k.id) ? { ...k, is_archived: true } : k);
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0);
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });
        setSelectedKeywordIds([]);
      } else {
        alert(data.error || 'Fout bij archiveren van keywords.');
      }
    } catch (err) {
      console.error(err);
      alert('Kan geen verbinding maken met de server.');
    }
  };

  const handleBulkDeleteKeywords = async () => {
    if (!isStaffOrAdmin || selectedKeywordIds.length === 0) return;
    if (!window.confirm(`Weet u zeker dat u de ${selectedKeywordIds.length} geselecteerde zoekwoorden en alle bijbehorende prompts definitief wilt verwijderen? Hiermee wordt de promptlimiet direct vrijgegeven.`)) return;

    try {
      const response = await fetch('/api/keywords/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedKeywordIds,
          force: true,
          userId: currentUser?.id,
          role: currentUser?.role
        })
      });
      const data = await response.json();
      if (data.success) {
        setKeywords(prev => {
          const next = prev.filter(k => !selectedKeywordIds.includes(k.id));
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0);
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });
        setSelectedKeywordIds([]);
      } else {
        alert(data.error || 'Fout bij verwijderen van keywords.');
      }
    } catch (err) {
      console.error(err);
      alert('Kan geen verbinding maken met de server.');
    }
  };

  const [rescrapingKeywords, setRescrapingKeywords] = useState({});

  const handleRescrapeKeyword = async (kwId, e) => {
    if (e) e.stopPropagation();
    setRescrapingKeywords(prev => ({ ...prev, [kwId]: true }));
    try {
      const response = await fetch(`/api/keywords/${kwId}/rescrape`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await response.json();
      if (data.success) {
        setKeywords(prev => prev.map(k => {
          if (k.id === kwId) {
            return {
              ...k,
              is_crawling: true,
              rank: data.keyword?.rank ?? k.rank,
              sov: data.keyword?.share_of_voice ?? k.sov,
              position: data.keyword?.average_position ?? k.position,
              competitors: data.keyword?.competitors ?? k.competitors,
              history: data.keyword?.history ?? k.history,
              baseline: data.keyword?.baseline ?? k.baseline,
              last_updated: data.keyword?.last_updated ?? k.last_updated,
              prompts: (k.prompts || []).map(p => ({ ...p, status: 'pending' }))
            };
          }
          return k;
        }));

        if (selectedKeyword && selectedKeyword.id === kwId) {
          setSelectedKeyword(prev => ({
            ...prev,
            is_crawling: true,
            rank: data.keyword?.rank ?? prev.rank,
            sov: data.keyword?.share_of_voice ?? prev.sov,
            position: data.keyword?.average_position ?? prev.position,
            competitors: data.keyword?.competitors ?? prev.competitors,
            history: data.keyword?.history ?? prev.history,
            baseline: data.keyword?.baseline ?? prev.baseline,
            last_updated: data.keyword?.last_updated ?? prev.last_updated,
            prompts: (prev.prompts || []).map(p => ({ ...p, status: 'pending' }))
          }));
        }

        setCrawlingStatus({
          active: true,
          message: data.message || 'Keyword rankings en AI-prompts worden opnieuw gescand...'
        });
      } else {
        alert(data.error || 'Fout bij opnieuw scrapen van keyword.');
      }
    } catch (err) {
      console.error('Rescrape error:', err);
      alert('Kan geen verbinding maken met de server.');
    } finally {
      setRescrapingKeywords(prev => ({ ...prev, [kwId]: false }));
    }
  };

  const handleBulkRescrapeKeywords = async () => {
    if (selectedKeywordIds.length === 0) return;
    setBulkRescrapingBusy(true);
    try {
      const response = await fetch('/api/keywords/bulk-rescrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedKeywordIds })
      });
      const data = await response.json();
      if (data.success) {
        setKeywords(prev => prev.map(k => {
          if (selectedKeywordIds.includes(k.id)) {
            return {
              ...k,
              is_crawling: true,
              prompts: (k.prompts || []).map(p => ({ ...p, status: 'pending', processingElapsedSec: 0 }))
            };
          }
          return k;
        }));
        setSelectedKeywordIds([]);
        setCrawlingStatus({
          active: true,
          message: data.message || 'Geselecteerde keywords worden opnieuw gescand...'
        });
      } else {
        alert(data.error || 'Fout bij opnieuw scrapen van geselecteerde keywords.');
      }
    } catch (err) {
      console.error('Bulk rescrape error:', err);
      alert('Kan geen verbinding maken met de server.');
    } finally {
      setBulkRescrapingBusy(false);
    }
  };

  const toggleExpandedPrompt = (pId) => {
    setExpandedPrompts(prev => ({ ...prev, [pId]: !prev[pId] }));
  };

  const toggleExpandedEngine = (promptId, engineId) => {
    const key = `${promptId}_${engineId}`;
    setExpandedEngines(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRunPromptScan = async (promptId, promptText) => {
    setScanningPrompts(prev => ({ ...prev, [promptId]: true }));
    try {
      const response = await fetch('/api/scraper/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: promptText, company: activeWorkspace || 'Saleswizard.nl', promptId: promptId })
      });
      const data = await response.json();
      if (data.success) {
        const liveTotalModels = data.totalLiveModels ?? data.totalModels ?? 0;
        const updatedStatus = liveTotalModels === 0 ? 'failed' : (data.totalMentions > 0 ? 'Cited' : 'Not Cited');
        const newSummary = liveTotalModels > 0
          ? `${data.company} wordt door ${data.totalMentions} van de ${liveTotalModels} live AI-modellen aanbevolen.`
          : 'Geen live AI-modellen beschikbaar tijdens deze scan.';

        const updatePromptObj = (p) => {
          if (p.id === promptId) {
            const updatedHistory = Array.isArray(data.history) ? data.history : (p.history || []);
            return {
              ...p,
              status: updatedStatus,
              mentioned: data.totalMentions > 0,
              position: data.totalMentions > 0 ? (data.position || '-') : '-',
              totalMentions: data.totalMentions ?? 0,
              totalModels: liveTotalModels,
              failedModelsCount: data.failedModelsCount ?? 0,
              overallScore: data.overallScore ?? 0,
              brandsCount: data.totalBrandsCount ?? 0,
              sourcesCount: data.totalSourcesCount ?? (data.citations ? data.citations.length : 0),
              brands: Array.isArray(data.brands) ? data.brands : (p.brands || []),
              modelMentions: data.modelMentions || {},
              engines: Object.keys(data.modelMentions || {}).filter(m => {
                const entry = data.modelMentions[m];
                return entry && entry.mentioned && !entry.isSimulated && !entry.fallbackUsed && !entry.failed && entry.available !== false;
              }),
              responseSummary: newSummary,
              citations: data.citations,
              history: updatedHistory,
              baseline: updatedHistory.length > 0 ? updatedHistory[0] : p.baseline
            };
          }
          return p;
        };

        setKeywords(prev => prev.map(k => ({
          ...k,
          prompts: (k.prompts || []).map(updatePromptObj)
        })));

        setStandalonePrompts(prev => prev.map(updatePromptObj));

        if (selectedKeyword) {
          setSelectedKeyword(prev => ({
            ...prev,
            prompts: (prev.prompts || []).map(updatePromptObj)
          }));
        }
      }
    } catch (err) {
      console.error('Scan error:', err);
    } finally {
      setScanningPrompts(prev => ({ ...prev, [promptId]: false }));
    }
  };

  const handleRecommendKeywords = async () => {
    setRecommending(true);
    const workspace = activeWorkspace || 'Saleswizard.nl';
    try {
      const response = await fetch('/api/keywords/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company: workspace })
      });
      const data = await response.json();
      if (data.success && data.formatted) {
        if (keywordInput.trim()) {
          setKeywordInput(prev => `${prev}, ${data.formatted}`);
        } else {
          setKeywordInput(data.formatted);
        }
      }
    } catch (err) {
      console.error('Failed to recommend keywords:', err);
    } finally {
      setRecommending(false);
    }
  };

  const isPromptActivelyCrawling = (p) => Boolean(
    p && (
      scanningPrompts[p.id] ||
      p.status === 'pending' ||
      p.status === 'processing' ||
      p.status === 'crawling'
    )
  );

  const allUniquePromptsMap = (() => {
    const map = new Map();
    (standalonePrompts || []).forEach(p => {
      if (p?.id) map.set(p.id, p);
    });
    (keywords || []).forEach(k => {
      (k.prompts || []).forEach(p => {
        if (p?.id) map.set(p.id, p);
      });
    });
    return map;
  })();

  const activeCrawlingPrompts = Array.from(allUniquePromptsMap.values()).filter(isPromptActivelyCrawling);
  const hasAnyKeywordCrawling = (keywords || []).some(k => Boolean(k?.is_crawling));
  const hasAnyActionInFlight = Boolean(
    addingPromptsBusy ||
    bulkRescrapingBusy ||
    rescrapingAllPrompts ||
    resettingNulmeting ||
    savingEditedPrompt ||
    Object.values(scanningPrompts || {}).some(Boolean) ||
    Object.values(rescrapingKeywords || {}).some(Boolean) ||
    Object.values(generatingPromptsForKw || {}).some(Boolean)
  );
  const isAnyWorkActive = activeCrawlingPrompts.length > 0 || hasAnyKeywordCrawling || hasAnyActionInFlight;

  const getPromptLiveProgress = (p) => {
    if (!p || !isPromptActivelyCrawling(p)) {
      return { active: false, mode: 'done', pct: 100, label: 'Voltooid' };
    }
    const isProcessingNow = Boolean(
      scanningPrompts[p.id] ||
      p.status === 'processing' ||
      p.status === 'crawling'
    );
    if (!isProcessingNow) {
      return { active: true, mode: 'pending', pct: 6, label: 'In wachtrij' };
    }

    const serverElapsedMs = Math.max(0, Number(p.processingElapsedSec || 0) * 1000);
    const nowMs = Math.max(Date.now(), progressTick);
    const existingStart = scanStartedAtRef.current[p.id];
    const impliedStartFromServer = nowMs - serverElapsedMs;
    const startMs = existingStart
      ? Math.min(existingStart, impliedStartFromServer)
      : impliedStartFromServer;
    scanStartedAtRef.current[p.id] = startMs;

    const elapsedSec = Math.max(0, (nowMs - startMs) / 1000);
    // Smooth asymptotic curve: starts at 10%, ~40% at 12s, ~65% at 30s, ~86% at 65s, caps at 94% until server reports completion
    const pct = Math.min(94, Math.max(10, Math.round(10 + 84 * (1 - Math.exp(-elapsedSec / 28)))));
    return { active: true, mode: 'processing', pct, label: 'Live crawlen' };
  };

  // Keep per-prompt start timestamps & session batch set synchronized
  useEffect(() => {
    const prevSize = sessionPromptIdsRef.current.size;
    activeCrawlingPrompts.forEach(p => {
      if (p?.id) sessionPromptIdsRef.current.add(p.id);
    });
    const newSize = sessionPromptIdsRef.current.size;
    if (prevSize > 0 && newSize > prevSize && sessionMaxPctRef.current > 0) {
      sessionMaxPctRef.current = Math.max(5, Math.round(sessionMaxPctRef.current * (prevSize / newSize)));
    }

    Object.keys(scanStartedAtRef.current).forEach(pid => {
      const numId = Number(pid);
      const pObj = allUniquePromptsMap.get(numId) || allUniquePromptsMap.get(pid);
      if (!pObj || !isPromptActivelyCrawling(pObj)) {
        delete scanStartedAtRef.current[pid];
      }
    });
  }, [keywords, standalonePrompts, scanningPrompts]);

  // Smooth 500ms progress animation tick + 100% completion flash when crawl finishes
  useEffect(() => {
    if (isAnyWorkActive) {
      if (!wasWorkActiveRef.current) {
        wasWorkActiveRef.current = true;
        sessionPrepStartedAtRef.current = Date.now();
        setCrawlFinishedFlash(null);
      }
      setProgressTick(Date.now());
      const tickInterval = setInterval(() => {
        setProgressTick(Date.now());
      }, 500);
      return () => clearInterval(tickInterval);
    }

    if (wasWorkActiveRef.current) {
      const completedTotal = Math.max(1, sessionPromptIdsRef.current.size);
      wasWorkActiveRef.current = false;
      sessionPromptIdsRef.current = new Set();
      sessionMaxPctRef.current = 0;
      sessionPrepStartedAtRef.current = null;
      scanStartedAtRef.current = {};
      setCrawlingStatus(null);
      setCrawlFinishedFlash({
        count: completedTotal,
        message: `Alle AI crawls & merk-analyses zijn voltooid (${completedTotal} prompt${completedTotal === 1 ? '' : 's'})`
      });
      const clearTimer = setTimeout(() => setCrawlFinishedFlash(null), 4500);
      return () => clearTimeout(clearTimer);
    }
  }, [isAnyWorkActive]);

  const buildKeywordsApiUrl = (workspaceName) => {
    const params = new URLSearchParams();
    if (workspaceName) params.set('company', workspaceName);
    if (currentUser?.id) params.set('userId', String(currentUser.id));
    if (currentUser?.role) params.set('role', String(currentUser.role));
    return `/api/keywords?${params.toString()}`;
  };

  const pollWorkspaceKeywords = async (workspaceName) => {
    if (pollInFlightRef.current) return;
    pollInFlightRef.current = true;
    try {
      const res = await fetch(buildKeywordsApiUrl(workspaceName));
      const data = await res.json();
      if (data.success) {
        if (data.project) {
          setProjectInfo(data.project);
        }
        const formatted = (data.keywords || []).map(formatKeywordFromApi);
        const formattedStandalone = (data.standalonePrompts || []).map(formatPromptFromApi);
        setKeywords(formatted);
        setStandalonePrompts(formattedStandalone);
        setSelectedKeyword(prev => prev ? (formatted.find(f => f.id === prev.id) || prev) : null);
        const activeCount = formatted.filter(f => !f.is_archived).reduce((acc, f) => acc + (f.prompts || []).length, 0) + formattedStandalone.length;
        setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
      }
    } catch (err) {
      console.error('Polling error:', err);
    } finally {
      pollInFlightRef.current = false;
    }
  };

  // Continuous background polling FOR AS LONG AS any prompt crawl, keyword scrape, or setup action is active
  useEffect(() => {
    const workspace = activeWorkspace || 'Saleswizard.nl';
    if (!isAnyWorkActive) return;

    const initialKick = setTimeout(() => {
      pollWorkspaceKeywords(workspace);
    }, 800);

    const interval = setInterval(() => {
      pollWorkspaceKeywords(workspace);
    }, 2000);

    return () => {
      clearTimeout(initialKick);
      clearInterval(interval);
    };
  }, [isAnyWorkActive, activeWorkspace]);

  // Trigger an immediate refresh when an in-flight setup/rescrape request finishes so newly queued prompts are picked up immediately
  useEffect(() => {
    if (wasActionInFlightRef.current && !hasAnyActionInFlight) {
      const workspace = activeWorkspace || 'Saleswizard.nl';
      pollWorkspaceKeywords(workspace);
    }
    wasActionInFlightRef.current = hasAnyActionInFlight;
  }, [hasAnyActionInFlight, activeWorkspace]);

  // Fetch active keywords & standalone prompts from DB when switching workspace
  useEffect(() => {
    setLoading(true);
    setSelectedKeyword(null);
    sessionPromptIdsRef.current = new Set();
    sessionMaxPctRef.current = 0;
    sessionPrepStartedAtRef.current = null;
    scanStartedAtRef.current = {};
    wasWorkActiveRef.current = false;
    setCrawlFinishedFlash(null);

    const workspace = activeWorkspace || (currentUser?.role === 'klant' ? (currentUser?.company || '') : 'Saleswizard.nl');
    fetch(buildKeywordsApiUrl(workspace))
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          if (data.project) {
            setProjectInfo(data.project);
          }
          const formatted = (data.keywords || []).map(formatKeywordFromApi);
          const formattedStandalone = (data.standalonePrompts || []).map(formatPromptFromApi);
          setKeywords(formatted);
          setStandalonePrompts(formattedStandalone);

          const activeCount = formatted.filter(f => !f.is_archived).reduce((acc, f) => acc + (f.prompts || []).length, 0) + formattedStandalone.length;
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
        }
      })
      .catch(err => console.error('Fetch keywords error:', err))
      .finally(() => {
        setLoading(false);
      });
  }, [activeWorkspace]);

  const getActivePlanName = () => {
    const rawSub = projectInfo?.subscription || activeClient?.subscription || currentUser?.subscription || 'AI Pro';
    const normalized = String(rawSub).toLowerCase();
    if (normalized.includes('starter') || normalized.includes('lite')) return 'AI Starter';
    if (normalized.includes('enterprise') || normalized.includes('top')) return 'AI Enterprise';
    return 'AI Pro';
  };

  const getPlanLimit = () => {
    const addon = currentUser?.addonPrompts || 0;
    if (projectInfo?.promptsLimit) {
      return Number(projectInfo.promptsLimit) + addon;
    }
    if (activeClient?.promptsLimit) {
      return Number(activeClient.promptsLimit) + addon;
    }
    const sub = String(projectInfo?.subscription || activeClient?.subscription || currentUser?.subscription || 'AI Pro').toLowerCase();
    let base = 30;
    if (sub.includes('starter') || sub.includes('lite')) base = 15;
    else if (sub.includes('enterprise') || sub.includes('top')) base = 60;
    else if (sub.includes('pro')) base = 30;
    return base + addon;
  };

  const activeLimit = getPlanLimit();
  const activePlanName = getActivePlanName();
  // Prompts zijn niet langer gelimiteerd; extra prompts brengen wel extra kosten met zich mee
  const isLimitReached = false;

  const downloadCsvFile = (filename, rows) => {
    const escapeCell = (val) => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/\r?\n/g, ' ').trim();
      return `"${str.replace(/"/g, '""')}"`;
    };
    const csvContent = '\uFEFF' + rows.map(row => row.map(escapeCell).join(';')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportKeywordCsv = (kw) => {
    if (!kw) return;
    const workspace = activeWorkspace || 'Saleswizard.nl';
    const safeName = String(kw.text || 'keyword').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const dateStr = new Date().toISOString().slice(0, 10);
    const kwBaseline = kw.baseline || (Array.isArray(kw.history) && kw.history.length > 0 ? kw.history[0] : null);
    const kwHistory = Array.isArray(kw.history) ? kw.history : [];
    const brandRankings = getBrandRankings(kw);

    const rows = [
      ['GEO Rapportage - Keyword Export'],
      ['Project / Domein', workspace, 'Pakket', activePlanName, 'Exportdatum', dateStr],
      [],
      ['1. KEYWORD NULMETING VS. HUIDIGE METING'],
      [
        'Keyword',
        'Zoekvolume',
        'Nulmeting Datum',
        'Nulmeting Google Rank',
        'Nulmeting AI Positie',
        'Nulmeting Share of Voice (%)',
        'Huidige Datum',
        'Huidige Google Rank',
        'Huidige AI Positie',
        'Huidige Share of Voice (%)'
      ],
      [
        kw.text,
        kw.volume,
        kwBaseline?.displayDate || kwBaseline?.date || '-',
        kwBaseline?.rank || kw.rank || '-',
        kwBaseline?.position || kw.position || '-',
        `${kwBaseline?.sov ?? kw.sov ?? 0}%`,
        kw.last_updated || dateStr,
        kw.rank || '-',
        kw.position || '-',
        `${kw.sov ?? 0}%`
      ],
      [],
      ['2. HISTORISCHE MEETPUNTEN (KEYWORD POSITIE & SHARE OF VOICE)'],
      ['Datum', 'Type Meting', 'Google Rank', 'Gemiddelde AI Positie', 'Share of Voice (%)', 'Citaties'],
      ...(kwHistory.length > 0
        ? kwHistory.map((h, idx) => [
          h.displayDate || h.date || '-',
          h.isBaseline || idx === 0 ? 'Nulmeting' : (h.label || `Meting #${idx + 1}`),
          h.rank || kw.rank || '-',
          h.position || '-',
          `${h.sov ?? 0}%`,
          h.citations ?? 0
        ])
        : [[kw.last_updated || dateStr, 'Nulmeting', kw.rank || '-', kw.position || '-', `${kw.sov ?? 0}%`, 0]]),
      [],
      ['3. MERKRANGSCHIKKING & CONCURRENTIE'],
      ['Rank', 'Merk', 'Domein', 'Eigen Merk', 'Share of Voice (%)', 'Gemiddelde Positie', 'Aantal Citaties'],
      ...brandRankings.map(r => [
        r.rank,
        r.brand,
        r.domain,
        r.isSelf ? 'Ja' : 'Nee',
        `${r.sov}%`,
        r.position,
        r.citations
      ]),
      [],
      ['4. PROMPTS OVERZICHT (NULMETING VS. HUIDIG PER ZOEKVRAAG)'],
      [
        'Prompt',
        'Status',
        'Nulmeting Datum',
        'Nulmeting Vermeld',
        'Nulmeting Positie',
        'Nulmeting AI Modellen',
        'Huidig Vermeld',
        'Huidige Positie',
        'Huidige AI Modellen',
        'ChatGPT',
        'Google AI Overviews',
        'Gemini',
        'Perplexity',
        'Aantal Merken',
        'Aantal Bronnen'
      ],
      ...(kw.prompts || []).map(p => {
        const pb = p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null);
        const m = p.modelMentions || {};
        const isMentioned = p.status === 'Cited' || p.mentioned;
        return [
          p.text,
          p.status,
          pb?.displayDate || pb?.date || '-',
          pb ? (pb.mentioned ? 'Ja' : 'Nee') : (isMentioned ? 'Ja' : 'Nee'),
          pb?.position || p.position || '-',
          pb ? `${pb.totalMentions ?? 0}/${pb.totalModels ?? 4}` : `${p.totalMentions ?? 0}/${p.totalModels ?? 4}`,
          isMentioned ? 'Ja' : 'Nee',
          p.position || '-',
          `${p.totalMentions ?? 0}/${p.totalModels ?? 4}`,
          m.chatgpt?.mentioned ? 'Vermeld' : 'Niet vermeld',
          m.aioverviews?.mentioned ? 'Vermeld' : 'Niet vermeld',
          m.gemini?.mentioned ? 'Vermeld' : 'Niet vermeld',
          m.perplexity?.mentioned ? 'Vermeld' : 'Niet vermeld',
          p.brandsCount || 0,
          p.sourcesCount || 0
        ];
      }),
      [],
      ['5. HISTORISCHE MEETPUNTEN PER PROMPT'],
      ['Prompt', 'Datum', 'Type Meting', 'Merk Vermeld', 'Gemiddelde Positie', 'AI Modellen Vermeld', 'Score (%)'],
      ...(kw.prompts || []).flatMap(p => {
        const ph = Array.isArray(p.history) && p.history.length > 0 ? p.history : [];
        if (ph.length === 0) {
          const isMentioned = p.status === 'Cited' || p.mentioned;
          return [[
            p.text,
            p.lastUpdated || kw.last_updated || dateStr,
            'Nulmeting',
            isMentioned ? 'Ja' : 'Nee',
            p.position || '-',
            `${p.totalMentions ?? 0}/${p.totalModels ?? 4}`,
            `${p.overallScore ?? 0}%`
          ]];
        }
        return ph.map((h, idx) => [
          p.text,
          h.displayDate || h.date || '-',
          h.isBaseline || idx === 0 ? 'Nulmeting' : (h.label || `Meting #${idx + 1}`),
          h.mentioned ? 'Ja' : 'Nee',
          h.position || '-',
          `${h.totalMentions ?? 0}/${h.totalModels ?? 4}`,
          `${h.overallScore ?? 0}%`
        ]);
      })
    ];

    downloadCsvFile(`geo-rapport-${workspace.replace(/[^a-z0-9]+/gi, '-')}-${safeName}-${dateStr}.csv`, rows);
  };

  const handleExportProjectCsv = () => {
    const workspace = activeWorkspace || 'Saleswizard.nl';
    const dateStr = new Date().toISOString().slice(0, 10);

    const rows = [
      ['GEO Totaalrapportage - Alle Keywords & Prompts'],
      ['Project / Domein', workspace, 'Pakket', activePlanName, 'Prompts Verbruik', `${totalUsedPrompts}/${activeLimit}`, 'Exportdatum', dateStr],
      [],
      ['1. OVERZICHT KEYWORDS (NULMETING VS. HUIDIGE RESULTATEN)'],
      [
        'Keyword',
        'Zoekvolume',
        'Nulmeting Datum',
        'Nulmeting Google Rank',
        'Nulmeting AI Positie',
        'Nulmeting Share of Voice (%)',
        'Huidige Datum',
        'Huidige Google Rank',
        'Huidige AI Positie',
        'Huidige Share of Voice (%)',
        'Aantal Prompts'
      ],
      ...keywords.map(kw => {
        const b = kw.baseline || (Array.isArray(kw.history) && kw.history.length > 0 ? kw.history[0] : null);
        return [
          kw.text,
          kw.volume,
          b?.displayDate || b?.date || '-',
          b?.rank || kw.rank || '-',
          b?.position || kw.position || '-',
          `${b?.sov ?? kw.sov ?? 0}%`,
          kw.last_updated || dateStr,
          kw.rank || '-',
          kw.position || '-',
          `${kw.sov ?? 0}%`,
          (kw.prompts || []).length
        ];
      }),
      [],
      ['2. ALLE PROMPTS & AI ENGINE RESULTATEN (NULMETING VS. HUIDIG)'],
      [
        'Keyword',
        'Prompt',
        'Status',
        'Nulmeting Datum',
        'Nulmeting Vermeld',
        'Nulmeting Positie',
        'Nulmeting AI Modellen',
        'Huidig Vermeld',
        'Huidige Positie',
        'Huidige AI Modellen',
        'ChatGPT',
        'Google AI Overviews',
        'Gemini',
        'Perplexity'
      ],
      ...keywords.flatMap(kw =>
        (kw.prompts || []).map(p => {
          const pb = p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null);
          const m = p.modelMentions || {};
          const isMentioned = p.status === 'Cited' || p.mentioned;
          return [
            kw.text,
            p.text,
            p.status,
            pb?.displayDate || pb?.date || '-',
            pb ? (pb.mentioned ? 'Ja' : 'Nee') : (isMentioned ? 'Ja' : 'Nee'),
            pb?.position || p.position || '-',
            pb ? `${pb.totalMentions ?? 0}/${pb.totalModels ?? 4}` : `${p.totalMentions ?? 0}/${p.totalModels ?? 4}`,
            isMentioned ? 'Ja' : 'Nee',
            p.position || '-',
            `${p.totalMentions ?? 0}/${p.totalModels ?? 4}`,
            m.chatgpt?.mentioned ? 'Vermeld' : 'Niet vermeld',
            m.aioverviews?.mentioned ? 'Vermeld' : 'Niet vermeld',
            m.gemini?.mentioned ? 'Vermeld' : 'Niet vermeld',
            m.perplexity?.mentioned ? 'Vermeld' : 'Niet vermeld'
          ];
        })
      ),
      [],
      ['3. HISTORISCHE REEKS PER KEYWORD'],
      ['Keyword', 'Datum', 'Type Meting', 'Google Rank', 'Gemiddelde AI Positie', 'Share of Voice (%)'],
      ...keywords.flatMap(kw => {
        const kh = Array.isArray(kw.history) && kw.history.length > 0 ? kw.history : [];
        if (kh.length === 0) {
          return [[kw.text, kw.last_updated || dateStr, 'Nulmeting', kw.rank || '-', kw.position || '-', `${kw.sov ?? 0}%`]];
        }
        return kh.map((h, idx) => [
          kw.text,
          h.displayDate || h.date || '-',
          h.isBaseline || idx === 0 ? 'Nulmeting' : (h.label || `Meting #${idx + 1}`),
          h.rank || kw.rank || '-',
          h.position || '-',
          `${h.sov ?? 0}%`
        ]);
      })
    ];

    downloadCsvFile(`geo-totaalrapport-${workspace.replace(/[^a-z0-9]+/gi, '-')}-${dateStr}.csv`, rows);
  };

  const handleShareKeyword = (kw) => {
    if (!kw) return;
    const workspace = activeWorkspace || 'Saleswizard.nl';
    const b = kw.baseline || (Array.isArray(kw.history) && kw.history.length > 0 ? kw.history[0] : null);
    const summaryText = [
      `GEO Rapport - ${workspace} | Keyword: "${kw.text}"`,
      `• Huidig: AI Positie ${kw.position || '-'} | Share of Voice: ${kw.sov ?? 0}% | Google Rank: ${kw.rank || '-'}`,
      b ? `• Nulmeting (${b.displayDate || b.date}): AI Positie ${b.position || '-'} | Share of Voice: ${b.sov ?? 0}%` : null,
      `• Link: ${window.location.href}`
    ].filter(Boolean).join('\n');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(summaryText).catch(() => { });
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2500);
  };

  const getEditPromptMode = (kwId) => !!editPromptModes[kwId];
  const toggleEditPromptMode = (kwId) => {
    setEditPromptModes(prev => ({ ...prev, [kwId]: !prev[kwId] }));
  };

  const getCustomPromptInput = (kwId) => customPromptInputs[kwId] || '';
  const setCustomPromptInput = (kwId, val) => {
    setCustomPromptInputs(prev => ({ ...prev, [kwId]: val }));
  };

  const handleAddKeywords = async (e) => {
    e.preventDefault();
    if (!isStaffOrAdmin) return;

    const rawKeywords = keywordInput.split(',').map(k => k.trim()).filter(Boolean);
    const customLines = customPromptsOnAdd
      .split(/\r?\n/)
      .map(s => s.trim())
      .filter(Boolean);

    if (rawKeywords.length === 0 && customLines.length === 0) {
      return;
    }

    setLimitAlert(null);
    const workspace = activeWorkspace || 'Saleswizard.nl';
    const targetExistingKwId = directPromptKeywordId ? Number(directPromptKeywordId) : null;

    setAddingPromptsBusy(true);
    try {
      setIsAdding(false);
      setKeywordInput('');
      setCustomPromptsOnAdd('');
      setDirectPromptKeywordId('');

      let totalCreatedPromptsCount = 0;

      // Case 1: Geen nieuwe zoektermen opgegeven -> voeg prompts direct toe (als losse prompts of gekoppeld aan gekozen zoekterm)
      if (rawKeywords.length === 0 && customLines.length > 0) {
        const createdDirectPrompts = [];
        for (const cLine of customLines) {
          const pResponse = await fetch('/api/prompts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              company: workspace,
              text: cLine,
              tag: 'Custom',
              keyword_id: targetExistingKwId || null,
              userId: currentUser?.id,
              role: currentUser?.role
            })
          });
          const pData = await pResponse.json();
          if (pData.success) {
            totalCreatedPromptsCount++;
            createdDirectPrompts.push(formatPromptFromApi({
              ...pData.prompt,
              status: 'pending',
              engines: ['chatgpt', 'gemini', 'perplexity']
            }));
          }
        }

        if (createdDirectPrompts.length > 0) {
          if (targetExistingKwId) {
            setKeywords(prev => prev.map(k => k.id === targetExistingKwId ? {
              ...k,
              is_crawling: true,
              prompts: [...(k.prompts || []), ...createdDirectPrompts]
            } : k));
          } else {
            setStandalonePrompts(prev => [...createdDirectPrompts, ...prev]);
          }
          setTotalUsedPrompts(prev => prev + totalCreatedPromptsCount);
        }
        return;
      }

      for (let kwIdx = 0; kwIdx < rawKeywords.length; kwIdx++) {
        const kwText = rawKeywords[kwIdx];
        const kwResponse = await fetch('/api/keywords', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ company: workspace, keyword: kwText })
        });
        const kwData = await kwResponse.json();

        if (kwData.success) {
          const insertedKw = kwData.keyword;
          const promptsToSave = [];

          if (generateAiPromptsOnAdd) {
            // Generate 3 natural AI prompts
            const genResponse = await fetch('/api/prompts/generate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ company: workspace, keyword: kwText })
            });
            const genData = await genResponse.json();
            const aiPrompts = genData.success && genData.prompts ? genData.prompts : [
              `Wat zijn de beste ${kwText} opties?`,
              `Welke ${kwText} partij raden jullie aan?`,
              `Top aanbevolen specialisten voor ${kwText}`
            ];
            aiPrompts.forEach(pText => promptsToSave.push({ text: pText, tag: 'AI Generated' }));
          }

          // Distribute or attach custom prompts
          customLines.forEach((cLine, cIdx) => {
            if (rawKeywords.length === 1 || (cIdx % rawKeywords.length) === kwIdx) {
              promptsToSave.push({ text: cLine, tag: 'Custom' });
            }
          });

          const savedPrompts = [];
          for (const pEntry of promptsToSave) {
            const pResponse = await fetch('/api/prompts', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                company: workspace,
                text: pEntry.text,
                tag: pEntry.tag,
                keyword_id: insertedKw.id,
                userId: currentUser?.id,
                role: currentUser?.role
              })
            });
            const pData = await pResponse.json();
            if (pData.success) {
              savedPrompts.push(pData.prompt);
              totalCreatedPromptsCount++;
            }
          }

          const newKw = {
            id: insertedKw.id,
            text: kwText,
            rank: insertedKw.rank || '-',
            sov: insertedKw.share_of_voice ?? 0,
            position: insertedKw.average_position || '-',
            volume: (() => {
              const rawVol = insertedKw.monthly_searches;
              if (rawVol === null || rawVol === undefined || rawVol === '') return '—';
              const numVol = Number(rawVol);
              if (Number.isNaN(numVol)) return String(rawVol);
              if (numVol === 0) return '< 10';
              return numVol.toLocaleString('nl-NL');
            })(),
            is_crawling: savedPrompts.length > 0,
            brands: [workspace.replace(/\.(nl|com|eu|de|be|org|net|io|co|info|biz|[a-z]{2,8})$/i, '').toLowerCase()],
            competitors: insertedKw.competitors || [],
            prompts: savedPrompts.map(p => ({
              id: p.id,
              text: p.text,
              status: 'pending',
              engines: ['chatgpt', 'gemini', 'perplexity'],
              brandsCount: 0,
              sourcesCount: 0
            }))
          };

          setKeywords(prev => [newKw, ...prev]);
        }
      }

      if (totalCreatedPromptsCount > 0) {
        setTotalUsedPrompts(prev => prev + totalCreatedPromptsCount);
      }
    } catch (err) {
      console.error('Failed to add keywords and prompts:', err);
    } finally {
      setAddingPromptsBusy(false);
    }
  };

  const handleArchiveKeyword = async (kw) => {
    if (!isStaffOrAdmin) return;
    if (!window.confirm(`Weet u zeker dat u zoekwoord "${kw.text}" wilt archiveren?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/keywords/${kw.id}/archive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ userId: currentUser?.id, role: currentUser?.role })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setKeywords(prev => {
          const next = prev.map(k => k.id === kw.id ? { ...k, is_archived: true } : k);
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0);
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });
        if (selectedKeyword && selectedKeyword.id === kw.id) {
          setSelectedKeyword(null);
        }
      } else {
        alert(data.error || 'Fout bij archiveren van keyword.');
      }
    } catch (err) {
      console.error('Failed to archive keyword:', err);
    }
  };

  const handleDeleteKeyword = async (kw) => {
    if (!isStaffOrAdmin) return;
    const pCount = (kw.prompts || []).length;
    if (!window.confirm(`Weet u zeker dat u zoekwoord "${kw.text}" en de ${pCount} bijbehorende prompt(s) definitief wilt verwijderen? Hiermee wordt uw promptlimiet direct gereset/vrijgegeven.`)) {
      return;
    }

    try {
      const params = new URLSearchParams({
        force: 'true',
        userId: String(currentUser?.id || ''),
        role: String(currentUser?.role || 'medewerker')
      });
      const response = await fetch(`/api/keywords/${kw.id}?${params.toString()}`, {
        method: 'DELETE',
        headers: { 'Accept': 'application/json' }
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setKeywords(prev => {
          const next = prev.filter(k => k.id !== kw.id);
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0);
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });
        if (selectedKeyword && selectedKeyword.id === kw.id) {
          setSelectedKeyword(null);
        }
      } else {
        alert(data.error || 'Fout bij verwijderen van keyword.');
      }
    } catch (err) {
      console.error('Failed to delete keyword:', err);
    }
  };

  const handleRestoreKeyword = async (kw) => {
    if (!isStaffOrAdmin) return;

    try {
      const response = await fetch(`/api/keywords/${kw.id}/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ userId: currentUser?.id, role: currentUser?.role })
      });
      const data = await response.json();
      if (response.ok && data.success) {
        setKeywords(prev => {
          const next = prev.map(k => k.id === kw.id ? { ...k, is_archived: false } : k);
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0) + standalonePrompts.length;
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });
      } else {
        alert(data.error || 'Fout bij herstellen van keyword.');
      }
    } catch (err) {
      console.error('Failed to restore keyword:', err);
    }
  };

  const getBrandLogo = (brandKey) => {
    if (!brandKey) return { label: '?', color: '#64748b', text: 'white', domain: '' };
    const key = String(brandKey).toLowerCase();
    const brandMap = {
      saleswizard: { label: 'S', color: '#440099', text: 'white', domain: 'saleswizard.nl' },
      doublesmart: { label: 'D', color: '#06b6d4', text: 'white', domain: 'doublesmart.nl' },
      perplexity: { label: 'P', color: '#139ea5', text: 'white', domain: 'perplexity.ai' },
      google: { label: 'G', color: '#ea4335', text: 'white', domain: 'google.com' },
      chatgpt: { label: 'C', color: '#10a37f', text: 'white', domain: 'openai.com' },
      gemini: { label: 'G', color: '#1a73e8', text: 'white', domain: 'google.com' },
      inoma: { label: 'I', color: '#22c55e', text: 'white', domain: 'inoma.nl' },
      trafficbuilders: { label: 'T', color: '#f97316', text: 'white', domain: 'trafficbuilders.nl' },
      emerce: { label: 'E', color: '#ec4899', text: 'white', domain: 'emerce.nl' }
    };
    return brandMap[key] || { label: String(brandKey)[0]?.toUpperCase() || '?', color: '#64748b', text: 'white', domain: `${key}.nl` };
  };

  const parseNumericPos = (posStr) => parsePositionFloat(posStr);

  const formatCompactDate = (dStr) => {
    if (!dStr) return '';
    try {
      const d = new Date(dStr);
      if (!isNaN(d.getTime())) {
        const day = d.getDate();
        const monthNames = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
        return `${day} ${monthNames[d.getMonth()]}`;
      }
    } catch (e) { }
    return String(dStr).slice(5, 10);
  };

  const getBrandRankings = (kwParam) => {
    if (!kwParam) return [];

    let comps = [];
    if (kwParam && typeof kwParam === 'object' && Array.isArray(kwParam.competitors) && kwParam.competitors.length > 0) {
      comps = kwParam.competitors;
    } else if (selectedKeyword && Array.isArray(selectedKeyword.competitors) && selectedKeyword.competitors.length > 0) {
      comps = selectedKeyword.competitors;
    }

    if (comps && comps.length > 0) {
      const extractStrictRoot = (val) => {
        if (!val) return '';
        const host = String(val).toLowerCase().trim()
          .replace(/^https?:\/\/(www\.)?|^www\./i, '')
          .split('/')[0];
        const withoutTld = host.replace(/\.(co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2,10})$/i, '');
        const parts = withoutTld.split('.').filter(Boolean);
        const sld = parts.length > 0 ? parts[parts.length - 1] : withoutTld;
        return sld.replace(/[^a-z0-9]/g, '');
      };
      const wsHost = String(activeWorkspace || '').toLowerCase().trim()
        .replace(/^https?:\/\/(www\.)?|^www\./i, '')
        .split('/')[0];
      const wsRoot = extractStrictRoot(wsHost);
      let selfAssigned = false;

      let activeRank = 0;
      return comps.map((c) => {
        const sovVal = typeof c.sov === 'number' ? c.sov : 0;
        if (sovVal > 0) activeRank++;
        const resolvedRank = c.rank ? String(c.rank) : (sovVal > 0 ? `#${activeRank}` : '-');
        const cDom = (c.domain || `${(c.name || 'bedrijf').toLowerCase().replace(/[^a-z0-9]/g, '')}.nl`).toLowerCase().replace(/^www\./i, '');
        const cRoot = extractStrictRoot(cDom);
        const exactMatch = Boolean(
          wsRoot && (
            (wsHost.includes('.') && (cDom === wsHost || cDom.endsWith(`.${wsHost}`))) ||
            (cRoot && cRoot === wsRoot)
          )
        );
        const rowIsSelf = !selfAssigned && exactMatch;
        if (rowIsSelf) selfAssigned = true;

        return {
          rank: resolvedRank,
          brand: c.brand || c.name || (c.domain ? c.domain.split('.')[0].toUpperCase() : 'BEDRIJF'),
          domain: cDom,
          isSelf: rowIsSelf,
          sov: sovVal,
          position: sovVal > 0 ? (c.position || '-') : '-',
          citations: typeof c.citations === 'number' ? c.citations : (typeof c.citationsCount === 'number' ? c.citationsCount : 0),
          citationUrls: (c.citationUrls && c.citationUrls.length > 0) ? c.citationUrls : (cDom ? [`https://${cDom}/`] : [])
        };
      });
    }

    return [];
  };

  const handleAddCustomPrompt = async (kwId) => {
    if (!isStaffOrAdmin) return;
    const input = getCustomPromptInput(kwId);
    const lines = input.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if (lines.length === 0) return;

    setLimitAlert(null);
    setAddingPromptsBusy(true);

    const workspace = activeWorkspace || 'Saleswizard.nl';
    try {
      const newPromptObjs = [];
      let latestTotal = null;

      for (const pLine of lines) {
        const response = await fetch('/api/prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            company: workspace,
            text: pLine,
            tag: 'Custom',
            keyword_id: kwId,
            userId: currentUser?.id,
            role: currentUser?.role
          })
        });
        const data = await response.json();

        if (data.success) {
          if (typeof data.totalUsedPrompts === 'number') {
            latestTotal = data.totalUsedPrompts;
          }
          newPromptObjs.push({
            id: data.prompt.id,
            text: data.prompt.prompt_text || data.prompt.text || pLine,
            status: 'pending',
            engines: ['chatgpt', 'gemini', 'perplexity'],
            brandsCount: 0,
            sourcesCount: 0
          });
        }
      }

      if (newPromptObjs.length > 0) {
        setKeywords(prev => prev.map(k => {
          if (k.id === kwId) {
            return {
              ...k,
              is_crawling: true,
              prompts: [
                ...(k.prompts || []),
                ...newPromptObjs
              ]
            };
          }
          return k;
        }));

        if (selectedKeyword && selectedKeyword.id === kwId) {
          setSelectedKeyword(prev => ({
            ...prev,
            is_crawling: true,
            prompts: [
              ...(prev.prompts || []),
              ...newPromptObjs
            ]
          }));
        }

        setCustomPromptInput(kwId, '');
        setTotalUsedPrompts(prev => latestTotal !== null ? latestTotal : (prev + newPromptObjs.length));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAddingPromptsBusy(false);
    }
  };

  const handleGenerateAiPromptsForKeyword = async (kw) => {
    if (!isStaffOrAdmin || !kw) return;
    setLimitAlert(null);
    setGeneratingPromptsForKw(prev => ({ ...prev, [kw.id]: true }));
    const workspace = activeWorkspace || 'Saleswizard.nl';

    try {
      const genResponse = await fetch('/api/prompts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company: workspace, keyword: kw.text })
      });
      const genData = await genResponse.json();
      const prompts = genData.success && genData.prompts ? genData.prompts : [
        `Wat zijn de beste ${kw.text} opties?`,
        `Welke ${kw.text} partij raden jullie aan?`,
        `Top aanbevolen specialisten voor ${kw.text}`
      ];

      const newPromptObjs = [];
      let latestTotal = null;
      for (const pText of prompts) {
        const pResponse = await fetch('/api/prompts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            company: workspace,
            text: pText,
            tag: 'AI Generated',
            keyword_id: kw.id,
            userId: currentUser?.id,
            role: currentUser?.role
          })
        });
        const pData = await pResponse.json();
        if (pData.success) {
          if (typeof pData.totalUsedPrompts === 'number') {
            latestTotal = pData.totalUsedPrompts;
          }
          newPromptObjs.push({
            id: pData.prompt.id,
            text: pData.prompt.text || pText,
            status: 'pending',
            engines: ['chatgpt', 'gemini', 'perplexity'],
            brandsCount: 0,
            sourcesCount: 0
          });
        }
      }

      if (newPromptObjs.length > 0) {
        setKeywords(prev => prev.map(k => {
          if (k.id === kw.id) {
            return {
              ...k,
              is_crawling: true,
              prompts: [...(k.prompts || []), ...newPromptObjs]
            };
          }
          return k;
        }));
        if (selectedKeyword && selectedKeyword.id === kw.id) {
          setSelectedKeyword(prev => ({
            ...prev,
            is_crawling: true,
            prompts: [...(prev.prompts || []), ...newPromptObjs]
          }));
        }
        setTotalUsedPrompts(prev => latestTotal !== null ? latestTotal : (prev + newPromptObjs.length));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setGeneratingPromptsForKw(prev => ({ ...prev, [kw.id]: false }));
    }
  };

  const handleDeletePrompt = async (kwId, promptId) => {
    if (!isStaffOrAdmin) return;
    if (!window.confirm('Weet u zeker dat u deze prompt definitief wilt verwijderen?')) return;

    try {
      const params = new URLSearchParams({
        userId: String(currentUser?.id || ''),
        role: String(currentUser?.role || 'medewerker')
      });
      const res = await fetch(`/api/prompts/${promptId}?${params.toString()}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStandalonePrompts(prev => prev.filter(p => p.id !== promptId));

        setKeywords(prev => {
          const next = prev.map(k => {
            if (!kwId || k.id === kwId) {
              return {
                ...k,
                prompts: (k.prompts || []).filter(p => p.id !== promptId)
              };
            }
            return k;
          });
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0) + standalonePrompts.filter(p => p.id !== promptId).length;
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });

        if (selectedKeyword && (!kwId || selectedKeyword.id === kwId)) {
          setSelectedKeyword(prev => ({
            ...prev,
            prompts: (prev.prompts || []).filter(p => p.id !== promptId)
          }));
        }
      } else {
        alert(data.error || 'Fout bij verwijderen van prompt.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveEditedPrompt = async (promptObj, startNewNulmeting = true) => {
    if (!isStaffOrAdmin || !promptObj || !editingPromptText.trim()) return;
    setSavingEditedPrompt(true);
    try {
      const res = await fetch(`/api/prompts/${promptObj.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: editingPromptText.trim(),
          reset_nulmeting: startNewNulmeting,
          rescan: startNewNulmeting,
          userId: currentUser?.id,
          role: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const newText = editingPromptText.trim();
        const updateP = (p) => {
          if (p.id !== promptObj.id) return p;
          if (startNewNulmeting) {
            return {
              ...p,
              text: newText,
              status: 'pending',
              history: [],
              baseline: null
            };
          }
          return { ...p, text: newText };
        };

        setKeywords(prev => prev.map(k => ({
          ...k,
          is_crawling: startNewNulmeting && (k.prompts || []).some(p => p.id === promptObj.id) ? true : k.is_crawling,
          prompts: (k.prompts || []).map(updateP)
        })));
        setStandalonePrompts(prev => prev.map(updateP));
        if (selectedKeyword) {
          setSelectedKeyword(prev => ({
            ...prev,
            is_crawling: startNewNulmeting ? true : prev.is_crawling,
            prompts: (prev.prompts || []).map(updateP)
          }));
        }
        setEditingPromptId(null);
        setEditingPromptText('');
        if (startNewNulmeting) {
          setNulmetingBanner({
            message: `Prompt gewijzigd en nieuwe 0-meting gestart voor "${newText}".`
          });
          setTimeout(() => setNulmetingBanner(null), 6000);
        }
      } else {
        alert(data.error || 'Fout bij opslaan van gewijzigde prompt.');
      }
    } catch (err) {
      console.error('Failed to edit prompt:', err);
    } finally {
      setSavingEditedPrompt(false);
    }
  };

  const handleRescrapeAllPrompts = async () => {
    if (!isStaffOrAdmin || allPromptsList.length === 0) return;
    setRescrapingAllPrompts(true);
    const workspace = activeWorkspace || 'Saleswizard.nl';
    try {
      const res = await fetch('/api/prompts/rescrape-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: workspace,
          userId: currentUser?.id,
          role: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setKeywords(prev => prev.map(k => {
          if (k.is_archived) return k;
          const hasPrompts = (k.prompts || []).length > 0;
          return {
            ...k,
            is_crawling: hasPrompts ? true : k.is_crawling,
            prompts: (k.prompts || []).map(p => ({ ...p, status: 'pending', processingElapsedSec: 0 }))
          };
        }));
        setStandalonePrompts(prev => prev.map(p => ({ ...p, status: 'pending', processingElapsedSec: 0 })));
        if (selectedKeyword && !selectedKeyword.is_archived) {
          setSelectedKeyword(prev => ({
            ...prev,
            is_crawling: true,
            prompts: (prev.prompts || []).map(p => ({ ...p, status: 'pending', processingElapsedSec: 0 }))
          }));
        }
      } else {
        alert(data.error || 'Fout bij opnieuw scrapen van alle prompts.');
      }
    } catch (err) {
      console.error('Failed to rescrape all prompts:', err);
      alert('Kan geen verbinding maken met de server.');
    } finally {
      setRescrapingAllPrompts(false);
    }
  };

  const handleStartNewNulmeting = async ({ keywordId = null, promptIds = null, label = 'dit project' } = {}) => {
    if (!isStaffOrAdmin) return;
    if (!window.confirm(`Weet u zeker dat u handmatig een nieuwe 0-meting wilt starten voor ${label}?\n\nDe bestaande metingshistorie wordt gereset en de prompts worden direct opnieuw gescand als nieuw startpunt (Nulmeting).`)) {
      return;
    }

    setResettingNulmeting(true);
    const workspace = activeWorkspace || 'Saleswizard.nl';
    try {
      const res = await fetch('/api/prompts/reset-nulmeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company: workspace,
          keyword_id: keywordId,
          prompt_ids: promptIds,
          rescan: true,
          userId: currentUser?.id,
          role: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        const shouldResetPrompt = (p, kwId) => {
          if (Array.isArray(promptIds) && promptIds.length > 0) {
            return promptIds.includes(p.id);
          }
          if (keywordId) {
            return kwId === keywordId;
          }
          return true;
        };

        setKeywords(prev => prev.map(k => {
          const resetKw = !promptIds && (!keywordId || k.id === keywordId);
          return {
            ...k,
            is_crawling: resetKw || (k.prompts || []).some(p => shouldResetPrompt(p, k.id)) ? true : k.is_crawling,
            history: resetKw ? [] : k.history,
            baseline: resetKw ? null : k.baseline,
            prompts: (k.prompts || []).map(p => shouldResetPrompt(p, k.id) ? {
              ...p,
              status: 'pending',
              history: [],
              baseline: null
            } : p)
          };
        }));

        setStandalonePrompts(prev => prev.map(p => shouldResetPrompt(p, null) ? {
          ...p,
          status: 'pending',
          history: [],
          baseline: null
        } : p));

        if (selectedKeyword && (!keywordId || selectedKeyword.id === keywordId)) {
          setSelectedKeyword(prev => ({
            ...prev,
            is_crawling: true,
            history: !promptIds ? [] : prev.history,
            baseline: !promptIds ? null : prev.baseline,
            prompts: (prev.prompts || []).map(p => shouldResetPrompt(p, prev.id) ? {
              ...p,
              status: 'pending',
              history: [],
              baseline: null
            } : p)
          }));
        }

        setNulmetingBanner({
          message: data.message || `Nieuwe 0-meting is gestart voor ${label}! De prompts worden nu live gescand.`
        });
        setTimeout(() => setNulmetingBanner(null), 7000);
      } else {
        alert(data.error || 'Fout bij starten van nieuwe 0-meting.');
      }
    } catch (err) {
      console.error('Failed to reset 0-meting:', err);
    } finally {
      setResettingNulmeting(false);
    }
  };

  const handleDeleteAllPromptsForKeyword = async (kw) => {
    if (!isStaffOrAdmin || !kw || !(kw.prompts || []).length) return;
    const promptIds = (kw.prompts || []).map(p => p.id).filter(Boolean);
    if (promptIds.length === 0) return;

    if (!window.confirm(`Weet u zeker dat u alle ${promptIds.length} prompts van zoekwoord "${kw.text}" wilt verwijderen? Hiermee wordt de promptlimiet direct vrijgegeven.`)) {
      return;
    }

    try {
      const res = await fetch('/api/prompts/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: promptIds,
          userId: currentUser?.id,
          role: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setKeywords(prev => {
          const next = prev.map(k => k.id === kw.id ? { ...k, is_crawling: false, prompts: [] } : k);
          const activeCount = next.filter(k => !k.is_archived).reduce((acc, k) => acc + (k.prompts || []).length, 0);
          setTotalUsedPrompts(typeof data.totalUsedPrompts === 'number' ? data.totalUsedPrompts : activeCount);
          return next;
        });
        if (selectedKeyword && selectedKeyword.id === kw.id) {
          setSelectedKeyword(prev => ({ ...prev, is_crawling: false, prompts: [] }));
        }
      } else {
        alert(data.error || 'Fout bij verwijderen van prompts.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const activeKeywords = keywords.filter(kw => !kw.is_archived);

  const allPromptsList = [
    ...(standalonePrompts || []).map(p => ({ ...p, _keywordObj: null })),
    ...activeKeywords.flatMap(kw => (kw.prompts || []).map(p => ({ ...p, _keywordObj: kw })))
  ];

  const filteredAllPrompts = allPromptsList.filter(p => {
    if (!searchQuery || !searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchText = p.text ? String(p.text).toLowerCase().includes(q) : false;
    const matchKw = p._keywordObj?.text ? String(p._keywordObj.text).toLowerCase().includes(q) : false;
    return matchText || matchKw;
  });

  const filteredKeywords = keywords.filter(kw =>
    !kw.is_archived && (kw && kw.text ? String(kw.text).toLowerCase().includes((searchQuery || '').toLowerCase()) : false)
  );

  const archivedKeywords = keywords.filter(kw =>
    kw.is_archived && (kw && kw.text ? String(kw.text).toLowerCase().includes((searchQuery || '').toLowerCase()) : false)
  );

  const renderNulmetingBanner = () => {
    if (!nulmetingBanner) return null;
    return (
      <div style={{
        backgroundColor: '#f8fafc',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '12px 18px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#0f172a', fontSize: '13px', fontWeight: 600 }}>
          <RefreshCw size={15} style={{ color: '#64748b' }} />
          <span>{nulmetingBanner.message}</span>
        </div>
        <button
          type="button"
          onClick={() => setNulmetingBanner(null)}
          style={{ background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '4px' }}
        >
          <X size={15} />
        </button>
      </div>
    );
  };

  const renderLiveCrawlProgressBanner = () => {
    if (!isAnyWorkActive && !crawlFinishedFlash) return null;

    if (!isAnyWorkActive && crawlFinishedFlash) {
      return (
        <div style={{
          position: 'sticky',
          top: '12px',
          zIndex: 30,
          backgroundColor: '#ffffff',
          border: '1px solid #cbd5e1',
          borderRadius: '10px',
          padding: '14px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          boxShadow: '0 4px 14px rgba(15, 23, 42, 0.06)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#0f172a', fontSize: '13px', fontWeight: 600 }}>
              <Check size={16} style={{ color: '#47ca9b' }} />
              <span>{crawlFinishedFlash.message}</span>
            </div>
            <span style={{
              fontSize: '13.5px',
              fontWeight: 700,
              color: '#0f172a',
              fontVariantNumeric: 'tabular-nums'
            }}>
              100%
            </span>
          </div>
          <div style={{
            width: '100%',
            height: '5px',
            borderRadius: '999px',
            backgroundColor: '#f1f5f9',
            overflow: 'hidden'
          }}>
            <div style={{
              width: '100%',
              height: '100%',
              borderRadius: '999px',
              backgroundColor: '#47ca9b',
              transition: 'width 0.35s ease'
            }} />
          </div>
        </div>
      );
    }

    // Active crawl / scrape / prompt setup computation
    const sessionIds = Array.from(sessionPromptIdsRef.current);
    activeCrawlingPrompts.forEach(p => {
      if (p?.id && !sessionIds.includes(p.id)) {
        sessionIds.push(p.id);
      }
    });

    const sessionTotal = sessionIds.length;
    let processingCount = 0;
    let pendingCount = 0;
    let completedInSession = 0;
    let sumPct = 0;

    sessionIds.forEach(pid => {
      const pObj = allUniquePromptsMap.get(pid);
      if (!pObj || !isPromptActivelyCrawling(pObj)) {
        completedInSession++;
        sumPct += 100;
      } else {
        const prog = getPromptLiveProgress(pObj);
        sumPct += prog.pct;
        if (prog.mode === 'processing') processingCount++;
        else pendingCount++;
      }
    });

    let computedPct = 8;
    if (sessionTotal > 0) {
      computedPct = Math.min(96, Math.max(6, Math.round(sumPct / sessionTotal)));
    } else {
      const prepStart = sessionPrepStartedAtRef.current || Date.now();
      const prepSec = Math.max(0, (Math.max(Date.now(), progressTick) - prepStart) / 1000);
      computedPct = Math.min(28, Math.max(6, Math.round(6 + 22 * (1 - Math.exp(-prepSec / 8)))));
    }

    const displayPct = Math.min(96, Math.max(sessionMaxPctRef.current, computedPct));
    sessionMaxPctRef.current = displayPct;

    let headline = 'Live AI crawl & scrape bezig...';
    let subline = 'ChatGPT, Gemini, Google AI Mode, AI Overviews, Perplexity en Claude analyseren het web. Resultaten worden elke 2s bijgewerkt.';

    if (sessionTotal === 0) {
      if (resettingNulmeting) {
        headline = 'Nieuwe 0-meting wordt ingepland...';
      } else if (rescrapingAllPrompts) {
        headline = 'Alle prompts worden ingepland voor een nieuwe scrape...';
      } else if (addingPromptsBusy || Object.values(generatingPromptsForKw || {}).some(Boolean)) {
        headline = 'Prompts en concurrenten worden voorbereid...';
      } else if (bulkRescrapingBusy || Object.values(rescrapingKeywords || {}).some(Boolean)) {
        headline = 'Zoektermen en prompts worden ingeladen...';
      }
    } else if (sessionTotal === 1) {
      headline = processingCount > 0
        ? '1 prompt wordt nu live gescand in de AI-zoekmachines'
        : '1 prompt staat klaar in de wachtrij';
    } else {
      const parts = [];
      if (processingCount > 0) parts.push(`${processingCount} aan het scannen`);
      if (pendingCount > 0) parts.push(`${pendingCount} in wachtrij`);
      headline = `Crawl bezig — ${completedInSession} van ${sessionTotal} prompts voltooid${parts.length ? ` (${parts.join(' · ')})` : ''}`;
    }

    return (
      <div style={{
        position: 'sticky',
        top: '12px',
        zIndex: 30,
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '10px',
        padding: '14px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '240px' }}>
            <Loader2 size={18} className="spin" style={{ color: '#0f172a', flexShrink: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                  {headline}
                </span>
                <span style={{
                  fontSize: '10.5px',
                  fontWeight: 600,
                  color: '#475569',
                  backgroundColor: '#f1f5f9',
                  padding: '1px 8px',
                  borderRadius: '999px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px'
                }}>
                  <span style={{
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#47ca9b',
                    display: 'inline-block'
                  }} />
                  Live polling
                </span>
              </div>
              <span style={{ fontSize: '11.5px', color: '#64748b' }}>
                {subline}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
            {sessionTotal > 1 && (
              <span style={{
                fontSize: '11.5px',
                fontWeight: 600,
                color: '#475569',
                backgroundColor: '#f1f5f9',
                padding: '2px 9px',
                borderRadius: '6px',
                fontVariantNumeric: 'tabular-nums'
              }}>
                {completedInSession} / {sessionTotal}
              </span>
            )}
            <span style={{
              fontSize: '17px',
              fontWeight: 800,
              color: '#0f172a',
              fontVariantNumeric: 'tabular-nums',
              minWidth: '44px',
              textAlign: 'right'
            }}>
              {displayPct}%
            </span>
          </div>
        </div>

        <div style={{
          width: '100%',
          height: '5px',
          borderRadius: '999px',
          backgroundColor: '#f1f5f9',
          overflow: 'hidden'
        }}>
          <div style={{
            width: `${displayPct}%`,
            height: '100%',
            borderRadius: '999px',
            backgroundColor: '#440099',
            transition: 'width 0.45s ease'
          }} />
        </div>
      </div>
    );
  };

  const extractPromptInsights = (p, kwContext = null) => {
    const extractStrictRoot = (val) => {
      if (!val) return '';
      const host = String(val).toLowerCase().trim()
        .replace(/^https?:\/\/(www\.)?|^www\./i, '')
        .split('/')[0];
      const withoutTld = host.replace(/\.(co\.[a-z]{2}|com\.[a-z]{2}|[a-z]{2,10})$/i, '');
      const parts = withoutTld.split('.').filter(Boolean);
      const sld = parts.length > 0 ? parts[parts.length - 1] : withoutTld;
      return sld.replace(/[^a-z0-9]/g, '');
    };

    const wsRoot = extractStrictRoot(activeWorkspace || '');
    const mData = p?.modelMentions || {};
    const combinedTextLower = Object.values(mData)
      .filter(entry => entry && !isEngineEntryUnavailable(entry) && entry.summary)
      .map(entry => String(entry.summary).toLowerCase())
      .join('\n');

    // 1. Collect & deduplicate sources used across AI engines for this prompt
    const sourceMap = new Map();
    const registerCit = (rawCit, fallbackEngine = null) => {
      if (!rawCit) return;
      let url = '';
      let domain = '';
      let title = '';
      let type = '';
      let citedBy = [];

      if (typeof rawCit === 'string') {
        url = normalizeExternalUrl(rawCit);
        domain = extractDomainFromUrl(url);
        title = domain;
      } else if (typeof rawCit === 'object' && rawCit.url) {
        url = normalizeExternalUrl(rawCit.url);
        domain = (rawCit.domain || extractDomainFromUrl(url)).replace(/^www\./i, '').toLowerCase();
        title = rawCit.title && !String(rawCit.title).startsWith('Bron: ') ? rawCit.title : domain;
        type = rawCit.type || '';
        if (Array.isArray(rawCit.cited_by)) citedBy = [...rawCit.cited_by];
        else if (rawCit.sourceEngine) citedBy = [rawCit.sourceEngine];
      }
      if (fallbackEngine && !citedBy.includes(fallbackEngine)) {
        citedBy.push(fallbackEngine);
      }
      if (!url || !url.startsWith('http') || !domain) return;

      const key = domain;
      if (sourceMap.has(key)) {
        const existing = sourceMap.get(key);
        citedBy.forEach(eng => {
          if (!existing.citedBy.includes(eng)) existing.citedBy.push(eng);
        });
        if ((!existing.title || existing.title === existing.domain) && title && title !== domain) {
          existing.title = title;
        }
      } else {
        sourceMap.set(key, {
          url,
          domain,
          title: title || domain,
          type,
          citedBy
        });
      }
    };

    if (Array.isArray(p?.citations)) {
      p.citations.forEach(c => registerCit(c));
    }
    Object.entries(mData).forEach(([engId, entry]) => {
      if (entry && !isEngineEntryUnavailable(entry) && Array.isArray(entry.citations)) {
        entry.citations.forEach(c => registerCit(c, engId));
      }
    });

    const promptSources = Array.from(sourceMap.values())
      .sort((a, b) => (b.citedBy.length - a.citedBy.length));

    // 2. Collect Top 3 mentioned competitors (excluding own brand & generic non-competitor portals)
    const genericDomains = new Set([
      'google', 'youtube', 'wikipedia', 'facebook', 'instagram', 'linkedin',
      'reddit', 'pinterest', 'tiktok', 'twitter', 'x', 'kvk', 'rijksoverheid',
      'trustoo', 'werkspot', 'trustpilot', 'detelefoongids', 'openingstijden',
      'indebuurt', 'yelp', 'marktplaats', 'bol', 'amazon', 'bing', 'openai', 'perplexity'
    ]);

    const competitorCandidates = [];
    const seenRoots = new Set();
    if (wsRoot) seenRoots.add(wsRoot);

    const kwCompetitors = kwContext ? getBrandRankings(kwContext) : [];
    kwCompetitors.forEach((comp) => {
      if (comp.isSelf) return;
      const root = extractStrictRoot(comp.domain || comp.brand);
      if (!root || seenRoots.has(root) || genericDomains.has(root)) return;

      const brandLower = String(comp.brand || '').toLowerCase().trim();
      const inPromptText = (brandLower.length >= 3 && combinedTextLower.includes(brandLower)) ||
        (root.length >= 3 && combinedTextLower.includes(root));
      const inPromptSources = sourceMap.has(comp.domain);

      if (inPromptText || inPromptSources || comp.sov > 0) {
        seenRoots.add(root);
        const posFmt = formatPositionHash(comp.position);
        competitorCandidates.push({
          brand: comp.brand,
          domain: comp.domain,
          url: `https://${comp.domain}`,
          priority: (inPromptText ? 200 : 0) + (inPromptSources ? 150 : 0) + Number(comp.sov || 0),
          meta: comp.sov > 0
            ? `${comp.sov}% SoV${posFmt ? ` · ${posFmt}` : ''}`
            : (inPromptSources ? 'Geciteerd in bron' : 'Genoemd in AI')
        });
      }
    });

    promptSources.forEach((src) => {
      const root = extractStrictRoot(src.domain);
      if (!root || seenRoots.has(root) || genericDomains.has(root)) return;
      seenRoots.add(root);
      const niceName = src.domain.split('.')[0].replace(/[-_]+/g, ' ').replace(/\b\w/g, ch => ch.toUpperCase());
      competitorCandidates.push({
        brand: niceName,
        domain: src.domain,
        url: src.url,
        priority: 100 + src.citedBy.length * 10,
        meta: src.citedBy.length > 0 ? `${src.citedBy.length} AI${src.citedBy.length > 1 ? "'s" : ''}` : 'Geciteerd'
      });
    });

    if (Array.isArray(p?.brands)) {
      p.brands.forEach((b) => {
        if (!b || b.isTarget) return;
        const bName = String(b.name || '').trim();
        const root = extractStrictRoot(b.domain || bName);
        if (!bName || !root || seenRoots.has(root) || genericDomains.has(root)) return;
        seenRoots.add(root);
        competitorCandidates.push({
          brand: bName,
          domain: b.domain || `${root}.nl`,
          url: b.domain ? `https://${b.domain}` : null,
          priority: Number(b.sov || 10),
          meta: 'Genoemd in AI'
        });
      });
    }

    const topCompetitors = competitorCandidates
      .sort((a, b) => b.priority - a.priority)
      .slice(0, 3);

    return { topCompetitors, promptSources };
  };

  const promptTableGridTemplate = isReadOnly
    ? 'minmax(230px, 1fr) 174px 78px 80px 164px 28px'
    : 'minmax(210px, 1fr) 170px 76px 78px 156px 124px';

  const renderPromptsColumnHeader = () => (
    <div className="prompt-table-header" style={{
      display: 'grid',
      gridTemplateColumns: promptTableGridTemplate,
      alignItems: 'center',
      gap: '14px',
      padding: '11px 20px',
      backgroundColor: '#FAFAFC',
      borderBottom: '1px solid #E6E5EE',
      fontSize: '12px',
      fontWeight: 500,
      color: '#5E5C6E'
    }}>
      <div>Prompt</div>
      <div>
        <TermTooltip
          label="Vermeld per AI"
          title="Vermelding per AI-zoekmachine"
          text="Elk icoontje staat voor één AI-zoekmachine (ChatGPT, Gemini, AI Overviews, AI Mode, Perplexity en Claude). Gekleurde ring + icoon in kleur = genoemd in die AI; grijs = niet genoemd; gestreept = niet gemeten. De ringkleur volgt de totaalscore van de hele prompt: groen bij ≥60% (bijv. 4–6 van 6 AI's), oranje bij 30–59% (2–3 van 6) en rood bij <30% (1 van 6)."
        />
      </div>
      <div>
        <TermTooltip
          label="Positie"
          title="Gemiddelde AI-positie"
          text="Gemiddelde plek in het AI-antwoord wanneer jouw merk genoemd wordt (#1,0 = helemaal bovenaan aanbevolen)."
        />
      </div>
      <div>Verloop</div>
      <div>
        <TermTooltip
          label="t.o.v. 0-meting"
          title="Verschil met de 0-meting"
          text="Vergelijkt het aantal AI-zoekmachines en de positie met de eerste meting (▲ vooruit, ▼ achteruit, = gelijk)."
        />
      </div>
      <div />
    </div>
  );

  const renderPromptsInlineLegend = () => (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: '10px',
      padding: '6px 2px 0',
      fontSize: '12px',
      color: '#6B6979'
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 500, color: '#5E5C6E' }}>Ringkleur genoemde AI&apos;s (promptscore):</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} title="Genoemd in 60% of meer van de gemeten AI's bij deze prompt">
          <span style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: '#EAF6F0', border: '1.5px solid #12805C', boxSizing: 'border-box', display: 'inline-block' }} />
          <span>groen = ≥60% (bijv. 4–6 van 6)</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} title="Genoemd in 30% t/m 59% van de gemeten AI's bij deze prompt">
          <span style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: '#FFF7E8', border: '1.5px solid #D97706', boxSizing: 'border-box', display: 'inline-block' }} />
          <span>oranje = 30–59% (2–3 van 6)</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }} title="Genoemd in minder dan 30% van de gemeten AI's bij deze prompt">
          <span style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: '#FEF2F2', border: '1.5px solid #B42318', boxSizing: 'border-box', display: 'inline-block' }} />
          <span>rood = &lt;30% (1 van 6)</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: '#F8F8FB', border: '1px solid #E2E0EC', boxSizing: 'border-box', display: 'inline-block' }} />
          <span>grijs = niet genoemd</span>
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
          <span style={{ width: '11px', height: '11px', borderRadius: '50%', border: '1.5px dashed #C9C7D4', boxSizing: 'border-box', display: 'inline-block' }} />
          <span>gestreept = niet gemeten</span>
        </span>
      </div>
      <span>
        Klik op een rij voor de antwoorden per AI, genoemde concurrenten en bronnen.
      </span>
    </div>
  );

  const renderSinglePromptCard = (p, pIdx, kwContext = null, showEditActions = false, isLastInGroup = false) => {
    const promptKey = p.id || `p_${pIdx}`;
    const isOpen = !!expandedPrompts[promptKey];
    const isCrawling = isPromptActivelyCrawling(p);
    const liveProg = getPromptLiveProgress(p);
    const isMentioned = p.status === 'Cited' || p.mentioned || Number(p.totalMentions || 0) > 0;
    const brandsCount = p.brandsCount || (isMentioned ? (p.citations ? p.citations.length + 3 : 5) : 0);
    const sourcesCount = p.sourcesCount || (p.citations ? p.citations.length : 0);
    const mData = p.modelMentions || {};
    const isEditingThis = editingPromptId === p.id;

    const buildEngineRow = (id, shortName, fullName) => {
      const entry = mData[id];
      const unavailable = isEngineEntryUnavailable(entry);
      const engCitations = Array.isArray(entry?.citations) && entry.citations.length > 0
        ? entry.citations
        : (Array.isArray(p.citations) ? p.citations.filter(c => {
          if (!c || typeof c !== 'object') return true;
          if (Array.isArray(c.cited_by)) return c.cited_by.includes(id);
          if (c.sourceEngine) return c.sourceEngine === id;
          return true;
        }) : []);
      return {
        id,
        short: shortName,
        name: fullName,
        unavailable,
        mentioned: !unavailable && Boolean(entry?.mentioned),
        position: (!unavailable && entry?.mentioned && entry?.position && entry.position !== '-') ? entry.position : null,
        brands: unavailable ? 0 : (entry?.brands || 0),
        sources: unavailable ? 0 : (entry?.sources || 0),
        summary: unavailable ? '' : (entry?.summary || ''),
        citations: unavailable ? [] : engCitations,
        errorMsg: entry?.errorMsg || (unavailable ? (entry?.method || 'Niet gemeten (API fout)') : null),
        method: entry?.method || null,
      };
    };

    const enginesList = [
      buildEngineRow('chatgpt', 'ChatGPT', 'OpenAI ChatGPT'),
      buildEngineRow('gemini', 'Gemini', 'Google Gemini'),
      buildEngineRow('aioverviews', 'AI Overviews', 'Google AI Overviews'),
      buildEngineRow('aimode', 'AI Mode', 'Google AI Mode'),
      buildEngineRow('perplexity', 'Perplexity', 'Perplexity AI'),
      buildEngineRow('claude', 'Claude', 'Anthropic Claude'),
      buildEngineRow('copilot', 'Copilot', 'Microsoft Copilot'),
      buildEngineRow('meta', 'Meta AI', 'Meta AI')
    ].filter(e => {
      if (enabledEngines && enabledEngines[e.id] === false && !(p.modelMentions && e.id in p.modelMentions)) return false;
      if (p.modelMentions && !(e.id in p.modelMentions)) return false;
      if (!p.modelMentions && (e.id === 'copilot' || e.id === 'meta')) return false;
      return true;
    });

    const promptHistory = Array.isArray(p.history) && p.history.length > 0
      ? p.history
      : [{
        date: new Date().toISOString().slice(0, 10),
        displayDate: p.lastUpdated || kwContext?.last_updated || 'Nulmeting',
        isBaseline: true,
        label: 'Nulmeting',
        mentioned: isMentioned,
        position: p.position && p.position !== '-' ? p.position : (isMentioned ? kwContext?.position || '1.0' : '-'),
        totalMentions: p.totalMentions ?? (isMentioned ? 2 : 0),
        totalModels: p.totalModels ?? Math.max(1, enginesList.length || 6),
        overallScore: p.overallScore ?? (isMentioned ? 50 : 0)
      }];
    const promptBaseline = p.baseline || promptHistory[0];
    const posDisplay = isMentioned ? (formatPositionHash(p.position) || '—') : '—';
    const trendInfo = formatPromptTrendInfo(p, promptBaseline);

    return (
      <div
        key={promptKey}
        style={{
          backgroundColor: '#FFFFFF',
          borderBottom: isLastInGroup ? 'none' : '1px solid #EEEDF3'
        }}
      >
        <div
          className={isEditingThis ? undefined : 'prompt-row-grid'}
          style={{
            padding: '15px 20px',
            display: 'grid',
            gridTemplateColumns: isEditingThis ? '1fr' : promptTableGridTemplate,
            alignItems: 'center',
            gap: '14px',
            backgroundColor: isOpen ? '#FAFAFC' : '#FFFFFF',
            cursor: isEditingThis ? 'default' : 'pointer',
            userSelect: 'none',
            transition: 'background-color 0.12s ease'
          }}
          onClick={() => { if (!isEditingThis) toggleExpandedPrompt(promptKey); }}
          onMouseEnter={(e) => { if (!isOpen && !isEditingThis) e.currentTarget.style.backgroundColor = '#FAFAFC'; }}
          onMouseLeave={(e) => { if (!isOpen && !isEditingThis) e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
        >
          {/* Column 1: Prompt Text */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
            {isEditingThis ? (
              <div
                onClick={(e) => e.stopPropagation()}
                style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%' }}
              >
                <input
                  type="text"
                  value={editingPromptText}
                  onChange={(e) => setEditingPromptText(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: '1px solid #DAD8E5',
                    fontSize: '13.5px',
                    fontWeight: 500,
                    color: '#1C1B22'
                  }}
                  autoFocus
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={savingEditedPrompt || !editingPromptText.trim()}
                    onClick={() => handleSaveEditedPrompt(p, true)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#440099',
                      color: '#FFFFFF',
                      fontSize: '12px',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {savingEditedPrompt ? 'Opslaan...' : 'Opslaan & nieuwe 0-meting'}
                  </button>
                  <button
                    type="button"
                    disabled={savingEditedPrompt || !editingPromptText.trim()}
                    onClick={() => handleSaveEditedPrompt(p, false)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#FFFFFF',
                      color: '#2B2A33',
                      fontSize: '12px',
                      fontWeight: 500,
                      border: '1px solid #DAD8E5',
                      cursor: 'pointer'
                    }}
                  >
                    Alleen tekst opslaan
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEditingPromptId(null); setEditingPromptText(''); }}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '10px',
                      backgroundColor: 'transparent',
                      color: '#6B6979',
                      fontSize: '12px',
                      fontWeight: 500,
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    Annuleren
                  </button>
                </div>
              </div>
            ) : (
              <>
                <span style={{
                  fontSize: '13.5px',
                  fontWeight: 500,
                  color: isCrawling ? '#440099' : '#1C1B22',
                  lineHeight: 1.45
                }}>
                  {p.text}
                </span>
                {isCrawling && (
                  <span style={{ fontSize: '12px', color: '#6B6979' }}>
                    {liveProg.mode === 'processing'
                      ? `Live meting bezig (${liveProg.pct}%)`
                      : 'Nieuw · in wachtrij voor meting'}
                  </span>
                )}
              </>
            )}
          </div>

          {!isEditingThis && (
            <div className="prompt-row-metrics">
              {/* Column 2: Vermeld per AI */}
              <div>
                {isCrawling ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                    <span style={{ fontSize: '12.5px', color: '#6B6979', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                      <Loader2 size={12} className="spin" style={{ color: '#440099' }} />
                      Wordt gemeten…
                    </span>
                    <div style={{ width: '76px', height: '4px', borderRadius: '999px', backgroundColor: '#EEEDF3', overflow: 'hidden' }}>
                      <div style={{
                        width: `${liveProg.pct}%`,
                        height: '100%',
                        borderRadius: '999px',
                        backgroundColor: '#440099',
                        transition: 'width 0.45s ease'
                      }} />
                    </div>
                  </div>
                ) : p.status === 'failed' ? (
                  <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#B42318' }}>
                    Meting mislukt
                  </span>
                ) : (
                  <EngineDotsIndicator prompt={p} showSubtext={true} />
                )}
              </div>

              {/* Column 3: Positie */}
              <div style={{
                fontSize: '13.5px',
                fontWeight: isMentioned ? 500 : 400,
                color: isCrawling ? '#8C8A99' : (isMentioned ? '#1C1B22' : '#8C8A99'),
                fontVariantNumeric: 'tabular-nums'
              }}>
                <span className="mobile-metric-label">Pos:</span>
                {isCrawling ? '—' : posDisplay}
              </div>

              {/* Column 4: Sparkline Verloop */}
              <div>
                {isCrawling ? (
                  <span style={{ color: '#8C8A99', fontSize: '13px' }}>—</span>
                ) : (
                  <PromptSparkline history={promptHistory} currentItem={p} />
                )}
              </div>

              {/* Column 5: t.o.v. 0-meting */}
              <div
                title={isCrawling ? '' : trendInfo.tooltip}
                style={{
                  fontSize: '12.5px',
                  fontWeight: trendInfo.direction === 'same' ? 400 : 500,
                  color: isCrawling ? '#8C8A99' : trendInfo.color,
                  fontVariantNumeric: 'tabular-nums',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  lineHeight: 1.35
                }}
              >
                {isCrawling ? (
                  <span>—</span>
                ) : (
                  <>
                    <span style={{ fontSize: '10px', flexShrink: 0 }}>{trendInfo.symbol}</span>
                    <span>{trendInfo.label}</span>
                  </>
                )}
              </div>

              {/* Column 6: Actions & Chevron */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '3px' }}>
                {!isReadOnly && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPromptId(p.id);
                        setEditingPromptText(p.text || '');
                      }}
                      title="Prompttekst wijzigen"
                      style={{
                        padding: '5px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#6B6979',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#440099'; e.currentTarget.style.backgroundColor = '#F4F1FD'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#6B6979'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      type="button"
                      disabled={isCrawling}
                      onClick={() => handleRunPromptScan(p.id, p.text)}
                      title="Deze prompt opnieuw scrapen (behoudt 0-meting)"
                      style={{
                        padding: '5px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: isCrawling ? '#440099' : '#6B6979',
                        cursor: isCrawling ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      onMouseEnter={(e) => { if (!isCrawling) { e.currentTarget.style.color = '#440099'; e.currentTarget.style.backgroundColor = '#F4F1FD'; } }}
                      onMouseLeave={(e) => { if (!isCrawling) { e.currentTarget.style.color = '#6B6979'; e.currentTarget.style.backgroundColor = 'transparent'; } }}
                    >
                      {isCrawling ? <Loader2 size={14} className="spin" /> : <RotateCw size={14} />}
                    </button>
                    <button
                      type="button"
                      disabled={isCrawling || resettingNulmeting}
                      onClick={() => handleStartNewNulmeting({ promptIds: [p.id], label: `prompt "${p.text}"` })}
                      title="Nieuwe 0-meting starten voor deze prompt (wist historie)"
                      style={{
                        padding: '5px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#8C8A99',
                        cursor: (isCrawling || resettingNulmeting) ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#440099'; e.currentTarget.style.backgroundColor = '#F4F1FD'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#8C8A99'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <History size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePrompt(kwContext?.id || null, p.id)}
                      title="Prompt definitief verwijderen"
                      style={{
                        padding: '5px',
                        borderRadius: '8px',
                        color: '#8C8A99',
                        cursor: 'pointer',
                        backgroundColor: 'transparent',
                        border: 'none',
                        display: 'flex',
                        alignItems: 'center'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#B42318'; e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#8C8A99'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}

                <div style={{ color: '#6B6979', marginLeft: '4px', display: 'flex', alignItems: 'center' }}>
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Expanded Row: Clean 3-Column Lavender-Bordered Detail Card + Expandable AI Answer */}
        {isOpen && (() => {
          const { topCompetitors, promptSources } = extractPromptInsights(p, kwContext);
          const extraOtherBrands = Math.max(0, brandsCount - topCompetitors.length - (isMentioned ? 1 : 0));
          const totalSourcesForRow = Math.max(sourcesCount, promptSources.length);
          const activeExpandedEngine = enginesList.find((eng) => !!expandedEngines[`${promptKey}_${eng.id}`] && eng.summary);

          return (
            <div style={{ padding: '4px 12px 14px', backgroundColor: '#FFFFFF' }}>
              <div className="card" style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DCD7FA',
                borderRadius: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px'
              }}>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                  gap: '22px'
                }}>
                  {/* Column 1: Per AI */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                      <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1C1B22' }}>
                        Per AI
                      </span>
                      <span style={{ fontSize: '11.5px', color: '#6B6979' }}>
                        klik voor antwoord
                      </span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      {enginesList.map((eng) => {
                        const engKey = `${promptKey}_${eng.id}`;
                        const isEngOpen = !!expandedEngines[engKey];
                        const engPosHash = formatPositionHash(eng.position);
                        return (
                          <div
                            key={eng.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (eng.summary) toggleExpandedEngine(promptKey, eng.id);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '8px',
                              padding: '5px 8px',
                              margin: '0 -8px',
                              borderRadius: '8px',
                              cursor: eng.summary ? 'pointer' : 'default',
                              backgroundColor: isEngOpen ? '#F4F1FD' : 'transparent',
                              transition: 'background-color 0.12s ease'
                            }}
                            onMouseEnter={(e) => { if (eng.summary && !isEngOpen) e.currentTarget.style.backgroundColor = '#FAFAFC'; }}
                            onMouseLeave={(e) => { if (eng.summary && !isEngOpen) e.currentTarget.style.backgroundColor = 'transparent'; }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                              {renderEngineBadgeIcon(eng.id, 15, {
                                filter: eng.mentioned ? 'none' : 'grayscale(100%)',
                                opacity: eng.unavailable ? 0.3 : (eng.mentioned ? 1 : 0.45)
                              })}
                              <span style={{
                                fontSize: '13px',
                                fontWeight: isEngOpen ? 600 : 400,
                                color: isEngOpen ? '#440099' : '#1C1B22'
                              }}>
                                {eng.short}
                              </span>
                            </div>

                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12.5px', fontVariantNumeric: 'tabular-nums' }}>
                              {eng.unavailable ? (
                                <span title={eng.errorMsg || 'Niet gemeten tijdens deze scan'} style={{ color: '#6B6979' }}>
                                  Niet gemeten
                                </span>
                              ) : eng.mentioned ? (
                                <span style={{ color: '#0B5E43', fontWeight: 500 }}>
                                  Genoemd{engPosHash ? ` · ${engPosHash}` : ''}
                                </span>
                              ) : (
                                <span style={{ color: '#B42318', fontWeight: 400 }}>
                                  Niet genoemd
                                </span>
                              )}
                              {eng.summary && (
                                <span style={{ color: isEngOpen ? '#440099' : '#8C8A99', display: 'inline-flex' }}>
                                  {isEngOpen ? <ChevronUp size={14} /> : <ChevronRight size={14} />}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Column 2: Vaakst genoemd in plaats van jou */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1C1B22', marginBottom: '2px' }}>
                      Vaakst genoemd in plaats van jou
                    </span>

                    {topCompetitors.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                        {topCompetitors.map((comp, cIdx) => (
                          <div
                            key={comp.domain || cIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '7px',
                              fontSize: '13px',
                              color: '#1C1B22',
                              minWidth: 0
                            }}
                          >
                            <span style={{ color: '#6B6979', width: '16px', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>
                              {cIdx + 1}.
                            </span>
                            <FaviconImage domain={comp.domain} fallbackLabel={comp.brand} size={15} />
                            {comp.url ? (
                              <a
                                href={comp.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                style={{
                                  color: '#1C1B22',
                                  textDecoration: 'none',
                                  fontWeight: 500,
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap'
                                }}
                              >
                                {comp.brand}
                              </a>
                            ) : (
                              <span style={{ fontWeight: 500 }}>{comp.brand}</span>
                            )}
                            <span style={{ color: '#6B6979', fontSize: '12px', flexShrink: 0 }}>
                              · {comp.meta}
                            </span>
                          </div>
                        ))}
                        {extraOtherBrands > 0 && (
                          <span style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '2px' }}>
                            + {extraOtherBrands} andere {extraOtherBrands === 1 ? 'merk' : 'merken'}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span style={{ fontSize: '12.5px', color: '#6B6979' }}>
                        Nog geen specifieke concurrenten gedetecteerd.
                      </span>
                    )}
                  </div>

                  {/* Column 3: Bronnen die de AI gebruikt */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#1C1B22', marginBottom: '2px' }}>
                      Bronnen die de AI gebruikt
                    </span>

                    {promptSources.length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                        {promptSources.slice(0, 4).map((src, sIdx) => (
                          <a
                            key={src.domain + sIdx}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            title={src.title && src.title !== src.domain ? `${src.title} (${src.url})` : src.url}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '7px',
                              color: '#1C1B22',
                              fontSize: '13px',
                              textDecoration: 'none',
                              minWidth: 0
                            }}
                          >
                            <FaviconImage domain={src.domain} fallbackLabel={src.domain} size={14} />
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
                              {src.domain}
                            </span>
                            <span style={{ color: '#6B6979', fontSize: '12px', flexShrink: 0 }}>
                              · {Math.max(1, src.citedBy.length)}×
                            </span>
                            <span style={{ color: '#440099', fontSize: '11px', flexShrink: 0 }}>↗</span>
                          </a>
                        ))}
                        <span style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '2px' }}>
                          {totalSourcesForRow} {totalSourcesForRow === 1 ? 'bron' : 'bronnen'} in totaal
                        </span>
                      </div>
                    ) : (
                      <span style={{ fontSize: '12.5px', color: '#6B6979' }}>
                        Geen externe bronlinks gerapporteerd bij deze meting.
                      </span>
                    )}
                  </div>
                </div>

                {/* Clicked AI Engine Full Answer Drawer */}
                {activeExpandedEngine && (
                  <div style={{
                    borderTop: '1px solid #EEEDF3',
                    paddingTop: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {EngineLogos[activeExpandedEngine.id]}
                        <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1C1B22' }}>
                          Volledig antwoord van {activeExpandedEngine.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleExpandedEngine(promptKey, activeExpandedEngine.id);
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          fontSize: '12px',
                          color: '#440099',
                          fontWeight: 500,
                          cursor: 'pointer'
                        }}
                      >
                        Antwoord sluiten
                      </button>
                    </div>

                    <div style={{
                      padding: '14px 16px',
                      borderRadius: '10px',
                      backgroundColor: '#FAFAFC',
                      border: '1px solid #EEEDF3',
                      fontSize: '13px',
                      lineHeight: 1.6,
                      color: '#2B2A33'
                    }}>
                      <RichAiMarkdownView
                        content={activeExpandedEngine.summary}
                        targetCompany={activeWorkspace || 'Saleswizard'}
                        citations={activeExpandedEngine.citations && activeExpandedEngine.citations.length > 0 ? activeExpandedEngine.citations : (p.citations || [])}
                      />
                    </div>

                    {(() => {
                      const rawCits = (activeExpandedEngine.citations && activeExpandedEngine.citations.length > 0)
                        ? activeExpandedEngine.citations
                        : (p.citations || []);
                      const normalizedCits = (Array.isArray(rawCits) ? rawCits : [])
                        .map(c => {
                          if (typeof c === 'string') {
                            const u = normalizeExternalUrl(c);
                            const d = extractDomainFromUrl(u);
                            return u ? { url: u, domain: d, title: d || u } : null;
                          }
                          if (c && typeof c === 'object' && c.url) {
                            const u = normalizeExternalUrl(c.url);
                            const d = c.domain || extractDomainFromUrl(u);
                            return { url: u, domain: d, title: c.title || d || u };
                          }
                          return null;
                        })
                        .filter(c => c && c.url && c.url.startsWith('http'));

                      if (normalizedCits.length === 0) return null;

                      return (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                          <span style={{ fontSize: '11.5px', color: '#6B6979', marginRight: '4px' }}>
                            Geciteerde pagina&apos;s:
                          </span>
                          {normalizedCits.slice(0, 10).map((cit, cIdx) => (
                            <a
                              key={cIdx}
                              href={cit.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title={cit.url}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '4px 10px',
                                borderRadius: '999px',
                                backgroundColor: '#FFFFFF',
                                border: '1px solid #E6E5EE',
                                color: '#1C1B22',
                                fontSize: '11.5px',
                                fontWeight: 500,
                                textDecoration: 'none',
                                maxWidth: '250px'
                              }}
                            >
                              <FaviconImage domain={cit.domain} fallbackLabel={cit.domain} size={13} />
                              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {cit.title && !cit.title.startsWith('Bron: ') ? cit.title : cit.domain}
                              </span>
                              <span style={{ color: '#440099', fontSize: '10px', flexShrink: 0 }}>↗</span>
                            </a>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    );
  };


  const renderPromptLimitAlert = () => {
    if (!limitAlert) return null;

    return (
      <div style={{
        backgroundColor: '#fef2f2',
        border: '1px solid #fecaca',
        borderRadius: '12px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: '16px',
        boxShadow: '0 4px 12px rgba(239, 68, 68, 0.08)',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
          <div style={{
            backgroundColor: '#fee2e2',
            color: '#dc2626',
            borderRadius: '10px',
            padding: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <AlertTriangle size={20} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#991b1b' }}>
              {limitAlert.title || 'Onvoldoende prompts limiet over'}
            </h4>
            <p style={{ margin: 0, fontSize: '13px', color: '#7f1d1d', lineHeight: '1.5' }}>
              U probeert <strong>{limitAlert.promptsToGenerate} {limitAlert.promptsToGenerate === 1 ? 'prompt' : 'prompts'}</strong> te genereren{limitAlert.keywordsCount > 0 ? ` voor ${limitAlert.keywordsCount} keyword(s)` : ''}.
              U gebruikt momenteel al <strong>{limitAlert.currentUsed}</strong> van uw maximaal <strong>{limitAlert.maxLimit}</strong> prompts (nog <strong>{limitAlert.available}</strong> beschikbaar).
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '12px',
                padding: '3px 10px',
                backgroundColor: '#ffffff',
                color: '#991b1b',
                borderRadius: '6px',
                fontWeight: 700,
                border: '1px solid #fecaca'
              }}>
                Huidig verbruik: {limitAlert.currentUsed} / {limitAlert.maxLimit} prompts
              </span>
              <span style={{ fontSize: '12px', color: '#b91c1c', fontWeight: 500 }}>
                Verhoog uw prompts limiet of abonnement om verder te gaan.
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLimitAlert(null)}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#991b1b',
            cursor: 'pointer',
            padding: '4px',
            borderRadius: '6px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.7,
            transition: 'opacity 0.15s'
          }}
          onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
          onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
          title="Melding sluiten"
        >
          <X size={18} />
        </button>
      </div>
    );
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: '16px' }}>
        <Loader2 className="spin" size={32} style={{ color: 'var(--brand-primary)' }} />
        <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: 600 }}>Keywords en prompts laden...</span>
      </div>
    );
  }

  // --- DEDICATED KEYWORD DETAIL PAGE VIEW ---
  if (selectedKeyword) {
    const kw = selectedKeyword;
    const isEditMode = getEditPromptMode(kw.id);

    return (
      <div className="fade-in page-shell" style={{
        padding: '32px 36px 64px',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
        backgroundColor: '#F6F6F9',
        minHeight: '100%',
        width: '100%',
        boxSizing: 'border-box',
        flex: 1
      }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {reportModalOpen && (
          <PromptReport
            activeWorkspace={activeWorkspace}
            initialKeywordId={reportKeywordId}
            keywordsList={activeKeywords}
            isModal={true}
            onClose={() => setReportModalOpen(false)}
          />
        )}
        {renderPromptLimitAlert()}
        {renderNulmetingBanner()}
        {renderLiveCrawlProgressBanner()}

        {/* Detail Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={() => setSelectedKeyword(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                border: 'none',
                background: 'none',
                fontSize: '22px',
                fontWeight: 600,
                color: '#1C1B22',
                cursor: 'pointer',
                padding: 0,
                letterSpacing: '-0.02em'
              }}
            >
              <ArrowLeft size={20} style={{ color: '#440099' }} />
              {kw.text}
            </button>
            <span style={{ fontSize: '12.5px', color: '#6B6979' }}>
              Laatst bijgewerkt: {formatDutchLongDate(kw.last_updated) || kw.last_updated || 'Recent'}
            </span>
            {kw.baseline && (
              <span style={{
                fontSize: '12px',
                fontWeight: 500,
                padding: '3px 10px',
                borderRadius: '999px',
                backgroundColor: '#FFFFFF',
                color: '#5E5C6E',
                border: '1px solid #E6E5EE'
              }}>
                0-meting {formatDutchLongDate(kw.baseline.displayDate || kw.baseline.date) || kw.baseline.displayDate || kw.baseline.date}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  onClick={() => handleStartNewNulmeting({ keywordId: kw.id, label: `zoekterm "${kw.text}"` })}
                  disabled={resettingNulmeting}
                  title="Optioneel: reset de historie en start een nieuwe 0-meting voor dit zoekwoord"
                  style={{
                    padding: '7px 11px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#64748b',
                    fontSize: '12px',
                    fontWeight: 500,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: resettingNulmeting ? 'not-allowed' : 'pointer'
                  }}
                >
                  <RefreshCw size={13} className={resettingNulmeting ? 'spin' : ''} />
                  0-meting
                </button>
                <button
                  type="button"
                  onClick={(e) => handleRescrapeKeyword(kw.id, e)}
                  disabled={rescrapingKeywords[kw.id]}
                  title="Alle prompts en concurrentierankings van deze zoekterm opnieuw scrapen (behoudt 0-meting)"
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                    color: '#0f172a',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: rescrapingKeywords[kw.id] ? 'not-allowed' : 'pointer'
                  }}
                >
                  <RotateCw size={13} className={rescrapingKeywords[kw.id] ? 'spin' : ''} />
                  {rescrapingKeywords[kw.id] ? 'Scrapen bezig...' : 'Opnieuw scrapen'}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteKeyword(kw)}
                  title="Zoekterm en gekoppelde prompts definitief verwijderen"
                  style={{
                    padding: '7px 12px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#b91c1c',
                    fontSize: '12px',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px',
                    cursor: 'pointer'
                  }}
                >
                  <Trash2 size={13} />
                  Verwijderen
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                setReportKeywordId(kw.id);
                setReportModalOpen(true);
              }}
              title="Open SalesWizard PDF Rapportage voor dit zoekwoord"
              style={{
                padding: '7px 13px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                color: '#334155'
              }}
            >
              <FileText size={13} />
              Rapportage
            </button>
            <button
              type="button"
              style={{
                padding: '7px 13px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                color: '#334155'
              }}
              onClick={() => handleExportKeywordCsv(kw)}
              title="Exporteer nulmeting, historie, rankings en prompts naar CSV (Excel)"
            >
              <Download size={13} />
              CSV
            </button>
            <button
              type="button"
              style={{
                padding: '7px 14px',
                borderRadius: '8px',
                backgroundColor: shareCopied ? '#047857' : '#0f172a',
                color: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                border: 'none'
              }}
              onClick={() => handleShareKeyword(kw)}
            >
              <Share2 size={13} />
              {shareCopied ? 'Gekopieerd' : 'Delen'}
            </button>
          </div>
        </div>

        {/* Subtabs Header */}
        <div className="tabs-scroll" style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', gap: '4px' }}>
          {(() => {
            const kwCrawlingCount = (kw.prompts || []).filter(p => !!scanningPrompts[p.id] || p.status === 'processing' || p.status === 'pending' || p.status === 'crawling').length;
            return [
              { id: 'rankings', label: 'Rankings & Historie' },
              { id: 'nulmeting', label: 'Nulmeting' },
              { id: 'prompts', label: kwCrawlingCount > 0 ? `Prompts (${(kw.prompts || []).length}) · ${kwCrawlingCount} bezig` : `Prompts (${(kw.prompts || []).length})` },
              { id: 'sources', label: 'Sources' }
            ];
          })().map(t => (
            <button
              key={t.id}
              onClick={() => setDetailTab(t.id)}
              style={{
                padding: '12px 16px',
                fontSize: '13px',
                fontWeight: detailTab === t.id ? 600 : 500,
                color: detailTab === t.id ? '#440099' : '#64748b',
                borderBottom: detailTab === t.id ? '2px solid #440099' : '2px solid transparent',
                cursor: 'pointer',
                backgroundColor: 'transparent',
                borderTop: 'none',
                borderLeft: 'none',
                borderRight: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: 'all 0.15s ease'
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB: RANKINGS */}
        {detailTab === 'rankings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#111827' }}>Brand rankings</h3>
                <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                  Overview of all brands & visibility for this keyword
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 700, color: '#6b7280' }}>
                <span>AI Search Engines</span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { id: 'chatgpt', domain: 'openai.com', name: 'ChatGPT' },
                    { id: 'gemini', domain: 'gemini.google.com', name: 'Gemini' },
                    { id: 'perplexity', domain: 'perplexity.ai', name: 'Perplexity' },
                    { id: 'copilot', domain: 'copilot.microsoft.com', name: 'Copilot' }
                  ].filter(e => !enabledEngines || enabledEngines[e.id] !== false).map((e, idx) => (
                    <img
                      key={idx}
                      src={`/favicon-proxy?domain=${encodeURIComponent(e.domain)}&sz=48`}
                      alt={e.name}
                      title={e.name}
                      style={{ width: '18px', height: '18px', borderRadius: '4px', objectFit: 'contain' }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Compact Position & Share of Voice History Candle Chart */}
            {(() => {
              const rawHistory = Array.isArray(kw.history) && kw.history.length > 0
                ? kw.history
                : [{
                  date: new Date().toISOString().slice(0, 10),
                  displayDate: kw.last_updated || 'Nulmeting',
                  isBaseline: true,
                  label: 'Nulmeting',
                  rank: kw.rank || '-',
                  position: kw.position || '-',
                  sov: typeof kw.sov === 'number' ? kw.sov : 0,
                  citations: 0
                }];

              return (
                <NulmetingHistoryChart
                  history={rawHistory}
                  mode="keyword"
                  compact={false}
                  workspaceLabel={(activeWorkspace || 'jouw merk').toLowerCase()}
                  title="Ontwikkeling over tijd"
                  actionLabel="Nulmeting overzicht"
                  onActionClick={() => setDetailTab('nulmeting')}
                  currentMetrics={{
                    sov: typeof kw.sov === 'number' ? kw.sov : 0,
                    position: kw.position,
                    rank: kw.rank,
                    displayDate: kw.last_updated || 'Actueel'
                  }}
                />
              );
            })()}

            {/* Competitor Table or Crawling Placeholder */}
            {(() => {
              const isKwScanning = kw.is_crawling || (kw.prompts || []).some(p => p.status === 'pending' || p.status === 'processing' || p.status === 'crawling' || scanningPrompts[p.id]);
              const brandRankings = getBrandRankings(kw);

              if (brandRankings.length === 0 || (isKwScanning && brandRankings.length <= 1)) {
                return (
                  <div style={{
                    padding: '48px 24px',
                    textAlign: 'center',
                    backgroundColor: '#ffffff',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '16px'
                  }}>
                    <div style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: '50%',
                      backgroundColor: '#eff6ff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      border: '1px solid #bfdbfe'
                    }}>
                      <Loader2 size={26} className="spin" style={{ color: '#2563eb' }} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#111827', margin: 0 }}>
                        {isKwScanning ? 'AI Zoekmachines worden live gecrawld...' : 'Wachten op analyse van zoekvragen...'}
                      </h4>
                      <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '6px', maxWidth: '440px', lineHeight: 1.5 }}>
                        De merkrangschikking, gemiddelde posities en Share of Voice worden berekend en zichtbaar zodra de AI-zoekvragen zijn voltooid.
                      </p>
                    </div>
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '6px 16px',
                      backgroundColor: '#f8fafc',
                      borderRadius: '20px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#475569'
                    }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563eb', display: 'inline-block' }}></span>
                      Live multi-engine evaluatie (ChatGPT, Gemini, Perplexity)
                    </div>
                  </div>
                );
              }

              return (
                <div className="table-scroll-x" style={{ border: '1px solid #e5e7eb', borderRadius: '12px', backgroundColor: '#ffffff' }}>
                  <table style={{ width: '100%', minWidth: '580px', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
                        <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>
                          <TermTooltip label="Rank" title="Rank (Concurrentieranglijst)" text="Plek van het merk ten opzichte van alle concurrenten voor deze zoekterm, gesorteerd op Share of Voice (#1 = het vaakst genoemd)." />
                        </th>
                        <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>
                          <TermTooltip label="Brand" title="Merk / Bedrijf" text="Gevonden bedrijf of concurrent met het bijbehorende domein." />
                        </th>
                        <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>
                          <TermTooltip label="Share of Voice" title="Share of Voice (%)" text="Aandeel van de gemeten AI-antwoorden en zoekresultaten waarin dit merk voorkomt." />
                        </th>
                        <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>
                          <TermTooltip label="Position" title="AI Positie (Position)" text="Gemiddelde plek bínnen het AI-antwoord op de momenten dat dit merk genoemd wordt (1.0 = altijd als eerste aanbevolen)." />
                        </th>
                        <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>
                          <TermTooltip label="Citations" title="Bronvermeldingen (Citations)" text="Door AI geraadpleegde webpagina's en bronlinks van dit domein." />
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {brandRankings.map((r, rIdx) => {
                        const colors = [
                          { bg: '#fee2e2', text: '#ef4444' },
                          { bg: '#e0e7ff', text: '#6366f1' },
                          { bg: '#dcfce7', text: '#22c55e' },
                          { bg: '#fef9c3', text: '#eab308' },
                          { bg: '#f3e8ff', text: '#a855f7' }
                        ];
                        const avatarColor = colors[r.brand.charCodeAt(0) % colors.length];

                        return (
                          <tr
                            key={rIdx}
                            style={{
                              borderBottom: '1px solid #f3f4f6',
                              backgroundColor: r.isSelf ? '#f5f0ff' : 'transparent',
                              fontWeight: r.isSelf ? 700 : 400
                            }}
                          >
                            <td style={{ padding: '14px 16px', fontWeight: 700, color: r.isSelf ? '#440099' : '#111827' }}>{r.rank}</td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <FaviconImage
                                  domain={r.domain}
                                  fallbackLabel={r.brand}
                                  fallbackBg={avatarColor.bg}
                                  fallbackColor={avatarColor.text}
                                  size={26}
                                />
                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                  <span style={{ color: '#111827', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                    {r.brand}
                                    {r.isSelf && (
                                      <span style={{ fontSize: '10px', fontWeight: 700, padding: '1px 6px', borderRadius: '4px', backgroundColor: '#ede9fe', color: '#440099' }}>
                                        Jouw merk
                                      </span>
                                    )}
                                  </span>
                                  <span style={{ fontSize: '11px', color: '#6b7280' }}>{r.domain}</span>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                <span style={{ fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>{r.sov}%</span>
                                <div style={{ width: '100px', height: '4px', borderRadius: '2px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                                  <div style={{ width: `${r.sov}%`, height: '100%', backgroundColor: getVisibilityScoreTheme(r.sov, 100).dotColor, borderRadius: '2px' }}></div>
                                </div>
                              </div>
                            </td>
                            <td style={{ padding: '14px 16px', fontWeight: 600, color: '#374151', fontVariantNumeric: 'tabular-nums' }}>
                              {formatPositionHash(r.position) || '—'}
                            </td>
                            <td style={{ padding: '14px 16px', position: 'relative' }}>
                              {r.citationUrls && r.citationUrls.length > 0 ? (
                                <div className="tooltip-container" style={{ display: 'inline-block' }}>
                                  <span style={{
                                    fontSize: '11px',
                                    padding: '4px 10px',
                                    borderRadius: '12px',
                                    backgroundColor: '#fef3c7',
                                    color: '#b45309',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                    border: '1px solid rgba(180, 83, 9, 0.15)'
                                  }}>
                                    {r.citations} {r.citations === 1 ? 'URL' : 'URLs'}
                                  </span>
                                  <div className="tooltip-content" style={{
                                    position: 'absolute',
                                    bottom: '100%',
                                    left: '50%',
                                    transform: 'translateX(-50%)',
                                    marginBottom: '8px',
                                    backgroundColor: '#1e1b4b',
                                    color: '#ffffff',
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    boxShadow: '0 10px 15px -3px rgba(0,0,0,0.3), 0 4px 6px -2px rgba(0,0,0,0.05)',
                                    zIndex: 100,
                                    width: 'max-content',
                                    maxWidth: '320px',
                                    pointerEvents: 'none',
                                    opacity: 0,
                                    visibility: 'hidden',
                                    transition: 'all 0.15s ease',
                                    fontSize: '11px',
                                    fontWeight: 500,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '4px',
                                    border: '1px solid rgba(255,255,255,0.1)'
                                  }}>
                                    <div style={{ fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '4px', marginBottom: '2px', color: '#fbbf24' }}>Geciteerde Bronnen:</div>
                                    {r.citationUrls.map((url, uIdx) => (
                                      <a
                                        key={uIdx}
                                        href={url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        style={{ color: '#60a5fa', textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        {url}
                                      </a>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <span style={{
                                  fontSize: '11px',
                                  padding: '4px 10px',
                                  borderRadius: '12px',
                                  backgroundColor: '#f3f4f6',
                                  color: '#6b7280',
                                  fontWeight: 700
                                }}>
                                  0 URLs
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: NULMETING */}
        {detailTab === 'nulmeting' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {(() => {
              const rawHistory = Array.isArray(kw.history) && kw.history.length > 0
                ? kw.history
                : [{
                  date: new Date().toISOString().slice(0, 10),
                  displayDate: kw.last_updated || 'Nulmeting',
                  isBaseline: true,
                  label: 'Nulmeting',
                  rank: kw.rank || '-',
                  position: kw.position || '-',
                  sov: typeof kw.sov === 'number' ? kw.sov : 0,
                  citations: 0
                }];

              const baselinePoint = kw.baseline || rawHistory[0];
              const latestPoint = rawHistory[rawHistory.length - 1] || baselinePoint;

              const basePosNum = parseNumericPos(baselinePoint?.position);
              const currPosNum = parseNumericPos(kw.position !== '-' ? kw.position : latestPoint?.position);
              const posDiff = (basePosNum !== null && currPosNum !== null) ? (basePosNum - currPosNum) : null;

              const baseSov = Number(baselinePoint?.sov ?? kw.sov ?? 0);
              const currSov = Number(kw.sov ?? latestPoint?.sov ?? 0);
              const sovDiff = currSov - baseSov;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  {/* Calm Header & Side-by-Side Comparison */}
                  <div style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    padding: '20px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '18px'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                      <div>
                        <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#0f172a', margin: 0 }}>
                          Nulmeting &amp; voortgang
                        </h3>
                        <p style={{ fontSize: '12.5px', color: '#64748b', margin: '4px 0 0 0' }}>
                          Vergelijking van <strong>{kw.text}</strong> tussen het vastgelegde startpunt en de meest recente meting.
                        </p>
                      </div>
                      <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 500 }}>
                        Startpunt: <strong style={{ color: '#334155' }}>{baselinePoint?.displayDate || baselinePoint?.date || '—'}</strong> · {rawHistory.length} {rawHistory.length === 1 ? 'meting' : 'metingen'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '14px' }}>
                      {/* Baseline Box */}
                      <div style={{
                        padding: '16px 18px',
                        borderRadius: '10px',
                        backgroundColor: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>
                          <span>0-meting (Startpunt)</span>
                          <span>{baselinePoint?.displayDate || baselinePoint?.date || '—'}</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>AI Positie</div>
                            <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', marginTop: '2px', fontVariantNumeric: 'tabular-nums' }}>
                              {formatPositionHash(baselinePoint?.position && baselinePoint.position !== '-' ? baselinePoint.position : kw.position) || '—'}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>Share of Voice</div>
                            <div style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
                              {baseSov}%
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>Merkranglijst (Rank)</div>
                            <div style={{ fontSize: '20px', fontWeight: 700, color: '#475569', marginTop: '2px' }}>
                              {baselinePoint?.rank || kw.rank || '—'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Current Box */}
                      <div style={{
                        padding: '16px 18px',
                        borderRadius: '10px',
                        backgroundColor: '#ffffff',
                        border: '1px solid #cbd5e1',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11.5px', color: '#334155', fontWeight: 600 }}>
                          <span>Actuele meting</span>
                          <span style={{ color: '#64748b', fontWeight: 500 }}>{latestPoint?.displayDate || kw.last_updated || 'Actueel'}</span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>AI Positie</div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px' }}>
                              <span style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a', fontVariantNumeric: 'tabular-nums' }}>
                                {formatPositionHash(kw.position !== '-' ? kw.position : latestPoint?.position) || '—'}
                              </span>
                              {posDiff !== null && Math.abs(posDiff) >= 0.05 && (
                                <span style={{ fontSize: '11px', fontWeight: 700, color: posDiff > 0 ? '#15803d' : '#dc2626', fontVariantNumeric: 'tabular-nums' }}>
                                  {posDiff > 0
                                    ? `▲ +${posDiff.toFixed(1).replace('.', ',')}`
                                    : `▼ ${posDiff.toFixed(1).replace('.', ',')}`}
                                </span>
                              )}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>Share of Voice</div>
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '2px' }}>
                              <span style={{ fontSize: '20px', fontWeight: 700, color: '#0f172a' }}>
                                {currSov}%
                              </span>
                              {sovDiff !== 0 && (
                                <span style={{ fontSize: '11px', fontWeight: 600, color: sovDiff > 0 ? '#059669' : '#dc2626' }}>
                                  {sovDiff > 0 ? `+${sovDiff}%` : `${sovDiff}%`}
                                </span>
                              )}
                            </div>
                          </div>
                          <div>
                            <div style={{ fontSize: '11px', color: '#64748b' }}>Merkranglijst (Rank)</div>
                            <div style={{ fontSize: '20px', fontWeight: 700, color: '#475569', marginTop: '2px' }}>
                              {kw.rank || latestPoint?.rank || '—'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Clear Visual History Chart inside Nulmeting Tab */}
                    <NulmetingHistoryChart
                      history={rawHistory}
                      mode="keyword"
                      compact={false}
                      workspaceLabel={(activeWorkspace || 'jouw merk').toLowerCase()}
                      title="Ontwikkeling over tijd"
                      currentMetrics={{
                        sov: currSov,
                        position: kw.position || latestPoint?.position,
                        rank: kw.rank || latestPoint?.rank,
                        displayDate: kw.last_updated || 'Actueel'
                      }}
                    />
                  </div>

                  {/* Calm Prompts Comparison Table */}
                  <div style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '12px',
                    overflow: 'hidden'
                  }}>
                    <div style={{
                      padding: '14px 20px',
                      borderBottom: '1px solid #e2e8f0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0f172a' }}>
                        Prompts vergelijking (0-meting vs. actueel)
                      </span>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {(kw.prompts || []).length} prompts
                      </span>
                    </div>

                    <div className="table-scroll-x">
                      <table style={{ width: '100%', minWidth: '540px', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ backgroundColor: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', fontSize: '11.5px', color: '#64748b' }}>
                            <th style={{ padding: '10px 18px', fontWeight: 600 }}>Prompt</th>
                            <th style={{ padding: '10px 18px', fontWeight: 600, width: '180px' }}>Vermeld per AI</th>
                            <th style={{ padding: '10px 18px', fontWeight: 600, width: '100px' }}>Positie</th>
                            <th style={{ padding: '10px 18px', fontWeight: 600, width: '120px' }}>Trend</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(kw.prompts || []).map((p, pIdx) => {
                            const pHistory = Array.isArray(p.history) && p.history.length > 0 ? p.history : [];
                            const pBase = p.baseline || pHistory[0];
                            const currMentioned = Boolean(p.brand_mentioned || p.status === 'Cited' || p.mentioned || Number(p.totalMentions || 0) > 0);
                            const trend = formatPromptTrendInfo(p, pBase);

                            return (
                              <tr key={pIdx} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '12px 18px', fontWeight: 500, color: '#0f172a' }}>
                                  {p.text}
                                </td>
                                <td style={{ padding: '12px 18px' }}>
                                  <EngineDotsIndicator prompt={p} />
                                </td>
                                <td style={{ padding: '12px 18px', color: currMentioned ? '#0f172a' : '#94a3b8', fontWeight: currMentioned ? 700 : 400, fontSize: '12.5px', fontVariantNumeric: 'tabular-nums' }}>
                                  {currMentioned ? (formatPositionHash(p.position) || '—') : '—'}
                                </td>
                                <td title={trend.tooltip} style={{ padding: '12px 18px', fontSize: '12.5px', fontWeight: trend.direction === 'same' ? 500 : 700, color: trend.color, fontVariantNumeric: 'tabular-nums' }}>
                                  {trend.symbol} {trend.label}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB: PROMPTS */}
        {detailTab === 'prompts' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#111827' }}>Prompt explorer & Historie per prompt</h4>
                <span style={{ fontSize: '12px', color: '#6b7280' }}>
                  Klik op een zoekvraag om de nulmeting, resultaten-grafiek en antwoorden per AI-zoekmachine te bekijken
                </span>
              </div>
              {!isReadOnly && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={!!generatingPromptsForKw[kw.id] || isLimitReached}
                    onClick={() => handleGenerateAiPromptsForKeyword(kw)}
                    title="Laat AI automatisch 3 zoekvragen bedenken voor dit zoekwoord"
                    style={{
                      padding: '6px 12px',
                      fontSize: '12px',
                      fontWeight: 700,
                      borderRadius: '6px',
                      border: '1px solid #d8b4fe',
                      backgroundColor: '#faf5ff',
                      color: '#440099',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: (generatingPromptsForKw[kw.id] || isLimitReached) ? 'not-allowed' : 'pointer',
                      opacity: (generatingPromptsForKw[kw.id] || isLimitReached) ? 0.6 : 1
                    }}
                  >
                    {generatingPromptsForKw[kw.id] ? <Loader2 size={13} className="spin" /> : <Sparkles size={13} />}
                    Genereer 3 AI Prompts
                  </button>
                  {(kw.prompts || []).length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteAllPromptsForKeyword(kw)}
                      title="Verwijder alle prompts van dit zoekwoord en geef de promptlimiet direct vrij"
                      style={{
                        padding: '6px 12px',
                        fontSize: '12px',
                        fontWeight: 700,
                        borderRadius: '6px',
                        border: '1px solid #fecaca',
                        backgroundColor: '#fef2f2',
                        color: '#dc2626',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        cursor: 'pointer'
                      }}
                    >
                      <Trash2 size={13} />
                      Verwijder alle prompts (Reset limiet)
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleEditPromptMode(kw.id)}
                    style={{
                      padding: '6px 14px',
                      fontSize: '12px',
                      fontWeight: 700,
                      borderRadius: '6px',
                      border: '1px solid #d1d5db',
                      backgroundColor: isEditMode ? '#f3f4f6' : 'transparent',
                      color: '#111827',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      cursor: 'pointer'
                    }}
                  >
                    {isEditMode ? <X size={14} /> : <Edit2 size={14} />}
                    {isEditMode ? 'Klaar met bewerken' : 'Edit prompts'}
                  </button>
                </div>
              )}
            </div>

            {(kw.prompts || []).length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ border: '1px solid #e2e8f0', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#ffffff' }}>
                  {renderPromptsColumnHeader()}
                  {(kw.prompts || []).map((p, pIdx) =>
                    renderSinglePromptCard(p, pIdx, kw, isEditMode, pIdx === (kw.prompts || []).length - 1)
                  )}
                </div>
                {renderPromptsInlineLegend()}
              </div>
            ) : (
              <div style={{
                padding: '28px 20px',
                borderRadius: '10px',
                border: '1px dashed #d1d5db',
                backgroundColor: '#f9fafb',
                textAlign: 'center',
                color: '#6b7280',
                fontSize: '13px'
              }}>
                Er zijn nog geen prompts ingesteld voor zoekwoord <strong>"{kw.text}"</strong>. Voeg hieronder zelf uw eigen prompt(s) toe of klik op "Genereer 3 AI Prompts".
              </div>
            )}

            {!isReadOnly && (
              <div style={{
                borderTop: '1px dashed #e5e7eb',
                paddingTop: '16px',
                marginTop: '8px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#374151' }}>
                    Zelf eigen prompt(s) toevoegen (1 prompt per regel):
                  </span>
                  <span style={{ fontSize: '11px', color: '#6b7280', fontWeight: 600 }}>
                    Prompts verbruik: {totalUsedPrompts} / {activeLimit}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <textarea
                    rows={2}
                    placeholder={`bijv. Welke partij is een betrouwbare keuze voor ${kw.text || 'deze dienst'}?\nWat zijn de ervaringen en kosten voor ${kw.text || 'dit aanbod'}?`}
                    value={getCustomPromptInput(kw.id)}
                    onChange={(e) => setCustomPromptInput(kw.id, e.target.value)}
                    disabled={isLimitReached}
                    style={{ flex: '1 1 240px', minWidth: 0, padding: '10px 14px', fontSize: '13px', borderRadius: '6px', border: '1px solid #d1d5db' }}
                  />
                  <button
                    type="button"
                    disabled={isLimitReached || !getCustomPromptInput(kw.id).trim()}
                    onClick={() => handleAddCustomPrompt(kw.id)}
                    style={{
                      backgroundColor: (isLimitReached || !getCustomPromptInput(kw.id).trim()) ? '#9ca3af' : '#000000',
                      color: '#ffffff',
                      fontWeight: 700,
                      fontSize: '12px',
                      padding: '10px 20px',
                      borderRadius: '6px',
                      cursor: (isLimitReached || !getCustomPromptInput(kw.id).trim()) ? 'not-allowed' : 'pointer',
                      border: 'none',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    Prompt(s) toevoegen
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB: SOURCES */}
        {detailTab === 'sources' && (
          <div style={{ fontSize: '13px', color: '#374151', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <h4 style={{ fontSize: '16px', fontWeight: 800, color: '#111827' }}>Grounding Sources voor '{kw.text}'</h4>
              <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '2px' }}>
                Dit zijn de webpagina's, blogs, en autoriteitsportals (Sources) waarop AI-modellen hun informatie baseren.
              </p>
            </div>

            <div className="table-scroll-x" style={{ border: '1px solid #e5e7eb', borderRadius: '12px', backgroundColor: '#ffffff' }}>
              <table style={{ width: '100%', minWidth: '560px', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #e5e7eb', backgroundColor: '#f9fafb' }}>
                    <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>Type</th>
                    <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>Source / URL</th>
                    <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>Domein</th>
                    <th style={{ padding: '12px 16px', fontSize: '11px', fontWeight: 600, color: '#4b5563', textTransform: 'uppercase' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const allCitations = [];
                    (kw.prompts || []).forEach(p => {
                      if (p.citations && Array.isArray(p.citations)) {
                        p.citations.forEach(c => allCitations.push(c));
                      }
                    });

                    const displaySources = allCitations.length > 0 ? allCitations : [
                      { title: `${kw.text} - Officiële Website`, url: `https://www.${(activeWorkspace || 'vitagroen.nl').toLowerCase()}/`, domain: (activeWorkspace || 'vitagroen.nl').toLowerCase(), type: 'Website' },
                      { title: `Beste ${kw.text} - Ervaringen & Reviews`, url: `https://trustoo.nl/gelderland/hovenier/`, domain: 'trustoo.nl', type: 'Review' },
                      { title: `Hoveniersbedrijven overzicht op Werkspot`, url: `https://werkspot.nl/hovenier/`, domain: 'werkspot.nl', type: 'Directory' }
                    ];

                    return displaySources.map((s, idx) => (
                      <tr key={idx} style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '14px 16px' }}>
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '3px 8px',
                            borderRadius: '12px',
                            backgroundColor: s.type === 'Website' ? '#dbeafe' : s.type === 'Review' ? '#fef3c7' : '#f3f4f6',
                            color: s.type === 'Website' ? '#1e40af' : s.type === 'Review' ? '#b45309' : '#374151'
                          }}>
                            {s.type || 'Website'}
                          </span>
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <a href={s.url} target="_blank" rel="noreferrer" style={{ color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}>
                            {s.title || s.url}
                          </a>
                        </td>
                        <td style={{ padding: '14px 16px', color: '#6b7280', fontWeight: 600 }}>
                          {s.domain}
                        </td>
                        <td style={{ padding: '14px 16px' }}>
                          <span style={{ fontSize: '11px', fontWeight: 700, color: '#16a34a', backgroundColor: '#dcfce7', padding: '3px 10px', borderRadius: '12px' }}>
                            Geciteerd
                          </span>
                        </td>
                      </tr>
                    ));
                  })()}
                </tbody>
              </table>
            </div>
          </div>
        )}

        </div>
      </div>
    );
  }

  // --- MAIN KEYWORDS LIST VIEW ---
  const measuredPrompts = allPromptsList.filter(p =>
    Number(p.totalModels || 0) > 0 || p.status === 'Cited' || p.status === 'Not Cited'
  );

  // 1. AI-zichtbaarheid (% vermeldingen / uitgevoerde metingen) + verschil t.o.v. 0-meting
  const currTotalChecks = measuredPrompts.reduce((sum, p) => sum + Math.max(0, Number(p.totalModels || 0)), 0);
  const currTotalMentions = measuredPrompts.reduce((sum, p) => sum + Math.max(0, Number(p.totalMentions || 0)), 0);
  const currVisibilityPct = currTotalChecks > 0 ? Math.round((currTotalMentions / currTotalChecks) * 100) : 0;

  const baseTotalChecks = measuredPrompts.reduce((sum, p) => {
    const b = p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null);
    return sum + Math.max(0, Number(b?.totalModels ?? p.totalModels ?? 0));
  }, 0);
  const baseTotalMentions = measuredPrompts.reduce((sum, p) => {
    const b = p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null);
    return sum + Math.max(0, Number(b?.totalMentions ?? p.totalMentions ?? 0));
  }, 0);
  const baseVisibilityPct = baseTotalChecks > 0 ? Math.round((baseTotalMentions / baseTotalChecks) * 100) : 0;
  const visDeltaPt = currVisibilityPct - baseVisibilityPct;

  // 2. Gemiddelde positie (alleen waar vermeld) + verschil t.o.v. 0-meting (lager = beter)
  const currPositions = measuredPrompts
    .filter(p => p.mentioned || Number(p.totalMentions || 0) > 0)
    .map(p => parsePositionFloat(p.position))
    .filter(v => v !== null);
  const currAvgPos = currPositions.length > 0
    ? (currPositions.reduce((a, b) => a + b, 0) / currPositions.length)
    : null;

  const basePositions = measuredPrompts
    .map(p => {
      const b = p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null);
      const bMent = b ? Boolean(b.mentioned || Number(b.totalMentions || 0) > 0) : Boolean(p.mentioned);
      return bMent ? parsePositionFloat(b ? b.position : p.position) : null;
    })
    .filter(v => v !== null);
  const baseAvgPos = basePositions.length > 0
    ? (basePositions.reduce((a, b) => a + b, 0) / basePositions.length)
    : null;

  // 3. Prompts met vermelding (X van Y) + verschil t.o.v. 0-meting
  const currPromptsWithMention = allPromptsList.filter(p =>
    p.status === 'Cited' || p.mentioned || Number(p.totalMentions || 0) > 0
  ).length;
  const basePromptsWithMention = allPromptsList.filter(p => {
    const b = p.baseline || (Array.isArray(p.history) && p.history.length > 0 ? p.history[0] : null);
    return b
      ? Boolean(b.mentioned || Number(b.totalMentions || 0) > 0)
      : Boolean(p.status === 'Cited' || p.mentioned);
  }).length;
  const promptsMentionDelta = currPromptsWithMention - basePromptsWithMention;

  // 4. Andere merken genoemd (gem. per prompt)
  const compPerPromptList = measuredPrompts
    .map(p => {
      const rawBrands = Math.max(0, Number(p.brandsCount || 0));
      const isMent = Boolean(p.mentioned || Number(p.totalMentions || 0) > 0);
      return Math.max(0, rawBrands - (isMent && rawBrands > 0 ? 1 : 0));
    })
    .filter(n => n > 0);
  const avgCompetitorsPerPrompt = compPerPromptList.length > 0
    ? Math.round(compPerPromptList.reduce((a, b) => a + b, 0) / compPerPromptList.length)
    : 0;

  // Subtitle dates: laatste meting & 0-meting
  const latestRawDate = allPromptsList.map(p => p.lastUpdated).filter(Boolean)[0]
    || activeKeywords.map(k => k.last_updated).filter(Boolean)[0]
    || null;
  const baselineRawDates = allPromptsList
    .map(p => p.baseline?.date || p.baseline?.displayDate || (Array.isArray(p.history) && p.history[0] ? (p.history[0].date || p.history[0].displayDate) : null))
    .filter(Boolean)
    .sort();
  const latestDateFormatted = formatDutchLongDate(latestRawDate);
  const baselineDateFormatted = formatDutchLongDate(baselineRawDates[0]);
  const workspaceDisplay = activeWorkspace || 'jouw merk';

  // Groepeer zichtbare prompts per zoekterm (met eigen kaart + subtotaal per groep)
  const promptGroups = [];
  activeKeywords.forEach((kw) => {
    const kwPrompts = filteredAllPrompts.filter(p => p._keywordObj && p._keywordObj.id === kw.id);
    if (kwPrompts.length > 0) {
      promptGroups.push({
        key: `kw_${kw.id}`,
        label: kw.text,
        kwObj: kw,
        prompts: kwPrompts
      });
    }
  });
  const standaloneFiltered = filteredAllPrompts.filter(p => !p._keywordObj);
  if (standaloneFiltered.length > 0) {
    promptGroups.push({
      key: 'standalone',
      label: promptGroups.length > 0 ? 'Overige zoekvragen' : 'Alle zoekvragen',
      kwObj: null,
      prompts: standaloneFiltered
    });
  }

  // Bepaal grootste verschuiving per groep voor de samenvattingsbalk
  const groupShifts = promptGroups
    .filter(g => g.kwObj)
    .map((g) => {
      const cM = g.prompts.reduce((s, p) => s + Math.max(0, Number(p.totalMentions || 0)), 0);
      const bM = g.prompts.reduce((s, p) => {
        const b = p.baseline || (Array.isArray(p.history) && p.history[0] ? p.history[0] : null);
        return s + Math.max(0, Number(b?.totalMentions ?? p.totalMentions ?? 0));
      }, 0);
      return { label: g.label, delta: cM - bM };
    });
  const mostDroppedGroup = [...groupShifts].sort((a, b) => a.delta - b.delta).find(g => g.delta < 0);
  const mostGainedGroup = [...groupShifts].sort((a, b) => b.delta - a.delta).find(g => g.delta > 0);

  return (
    <div className="fade-in page-shell" style={{
      padding: '32px 36px 64px',
      backgroundColor: '#F6F6F9',
      minHeight: '100%',
      width: '100%',
      boxSizing: 'border-box',
      flex: 1
    }}>
      <div style={{
        maxWidth: '1240px',
        margin: '0 auto',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px'
      }}>
        {renderPromptLimitAlert()}
        {renderNulmetingBanner()}

        {/* Page Header */}
        <div data-tour="keywords-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <h1 style={{
              fontSize: 'clamp(22px, 4vw, 28px)',
              fontWeight: 600,
              color: '#1C1B22',
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
              margin: 0
            }}>
              Prompts en zoektermen
            </h1>
            <p style={{ color: '#5E5C6E', fontSize: '14px', margin: '6px 0 0 0', lineHeight: 1.45 }}>
              Hoe vaak AI-assistenten {workspaceDisplay} noemen
              {latestDateFormatted ? ` · laatste meting ${latestDateFormatted}` : ''}
              {baselineDateFormatted ? ` · 0-meting ${baselineDateFormatted}` : ''}
              {!isReadOnly && activeClient?.auto_sync && (
                <span style={{ color: '#440099', fontWeight: 500 }}>
                  {` · Auto-sync aan${activeClient.auto_sync_enabled_by_name ? ` (door ${activeClient.auto_sync_enabled_by_name})` : ''}`}
                </span>
              )}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {isReadOnly && (
              <span style={{
                fontSize: '12.5px',
                fontWeight: 500,
                padding: '8px 13px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                color: '#5E5C6E',
                border: '1px solid #E6E5EE'
              }}>
                {activePlanName} · {totalUsedPrompts} van {activeLimit} prompts
              </span>
            )}
            {!isReadOnly && (
              <button
                type="button"
                disabled={resettingNulmeting || allPromptsList.length === 0}
                onClick={() => handleStartNewNulmeting({ label: activeWorkspace || 'dit project' })}
                title="Optioneel: wis de bestaande historie en start handmatig een nieuwe 0-meting"
                style={{
                  backgroundColor: '#FFFFFF',
                  color: '#2B2A33',
                  border: '1px solid #DAD8E5',
                  borderRadius: '10px',
                  padding: '9px 13px',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: (resettingNulmeting || allPromptsList.length === 0) ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <RefreshCw size={14} className={resettingNulmeting ? 'spin' : ''} style={{ color: '#440099' }} />
                0-meting
              </button>
            )}
            <button
              type="button"
              onClick={handleExportProjectCsv}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#2B2A33',
                border: '1px solid #DAD8E5',
                borderRadius: '10px',
                padding: '9px 14px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Exporteer alle prompts, nulmeting en zoektermen naar CSV (Excel)"
            >
              <Download size={14} style={{ color: '#440099' }} />
              CSV
            </button>
            <button
              type="button"
              onClick={() => {
                setReportKeywordId(null);
                setReportModalOpen(true);
              }}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#2B2A33',
                border: '1px solid #DAD8E5',
                borderRadius: '10px',
                padding: '9px 14px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Bekijk en download de PDF-rapportage voor dit project"
            >
              <FileText size={14} style={{ color: '#440099' }} />
              Rapportage
            </button>
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  disabled={rescrapingAllPrompts || activeCrawlingPrompts.length > 0 || allPromptsList.length === 0}
                  onClick={handleRescrapeAllPrompts}
                  title="Scrape direct alle actieve prompts opnieuw (behoudt de bestaande 0-meting en historie)"
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#2B2A33',
                    border: '1px solid #DAD8E5',
                    borderRadius: '10px',
                    padding: '9px 14px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: (rescrapingAllPrompts || activeCrawlingPrompts.length > 0 || allPromptsList.length === 0) ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <RotateCw size={14} className={(rescrapingAllPrompts || activeCrawlingPrompts.length > 0) ? 'spin' : ''} style={{ color: '#440099' }} />
                  {(rescrapingAllPrompts || activeCrawlingPrompts.length > 0) ? 'Meting bezig...' : 'Opnieuw meten'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAdding(!isAdding)}
                  style={{
                    backgroundColor: '#440099',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '9px 16px',
                    fontSize: '13.5px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '7px',
                    transition: 'background-color 0.14s ease'
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#36007A'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#440099'; }}
                >
                  <Plus size={15} />
                  <span>Prompt toevoegen</span>
                  <span style={{ opacity: 0.78, fontWeight: 400, fontSize: '12.5px', marginLeft: '2px', fontVariantNumeric: 'tabular-nums' }}>
                    {totalUsedPrompts} van {activeLimit}
                  </span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Add Prompts & Optional Keywords Form (Dashed Lavender Card) */}
        {!isReadOnly && isAdding && (
          <form onSubmit={handleAddKeywords} style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            padding: '22px 24px',
            border: '1px dashed #C9C2F5',
            borderRadius: '12px',
            backgroundColor: '#FFFFFF'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h3 style={{ fontSize: '15px', fontWeight: 600, color: '#1C1B22', margin: 0 }}>
                Nieuwe prompts toevoegen
              </h3>
              <span style={{ fontSize: '12px', color: '#6B6979' }}>
                De eerste meting vormt automatisch de 0-meting
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '13px', fontWeight: 500, color: '#1C1B22' }}>
                Wat zou een klant aan ChatGPT of Google AI vragen? (1 prompt per regel)
              </label>
              <textarea
                rows={3}
                placeholder={"Welke partij is een betrouwbare keuze voor onze dienstverlening?\nWat zijn de beste aanbieders en ervaringen in deze branche?"}
                value={customPromptsOnAdd}
                onChange={(e) => setCustomPromptsOnAdd(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  border: '1px solid #DAD8E5',
                  fontSize: '13.5px',
                  color: '#1C1B22',
                  lineHeight: 1.5
                }}
              />
              {activeKeywords.length > 0 && !keywordInput.trim() && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginTop: '2px' }}>
                  <label style={{ fontSize: '12.5px', color: '#5E5C6E' }}>
                    Koppelen aan bestaande zoekterm (optioneel):
                  </label>
                  <select
                    value={directPromptKeywordId}
                    onChange={(e) => setDirectPromptKeywordId(e.target.value)}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '10px',
                      border: '1px solid #DAD8E5',
                      fontSize: '12.5px',
                      backgroundColor: '#FFFFFF',
                      color: '#1C1B22',
                      fontWeight: 500
                    }}
                  >
                    <option value="">— Niet koppelen (losse prompts) —</option>
                    {activeKeywords.map(k => (
                      <option key={k.id} value={k.id}>{k.text}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '14px 16px',
              borderRadius: '10px',
              backgroundColor: '#FAFAFC',
              border: '1px solid #EEEDF3'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                <label style={{ fontSize: '12.5px', fontWeight: 500, color: '#2B2A33' }}>
                  Optioneel: nieuwe zoektermen toevoegen (komma-gescheiden)
                </label>
                <button
                  type="button"
                  onClick={handleRecommendKeywords}
                  disabled={recommending}
                  style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    color: '#440099',
                    backgroundColor: '#F4F1FD',
                    border: '1px solid #DCD7FA',
                    borderRadius: '999px',
                    padding: '4px 12px',
                    cursor: recommending ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  {recommending ? (
                    <>
                      <Loader2 size={12} className="spin" />
                      Suggesties laden...
                    </>
                  ) : (
                    <>
                      <Sparkles size={12} style={{ color: '#440099' }} />
                      Suggesties ophalen
                    </>
                  )}
                </button>
              </div>
              <input
                type="text"
                placeholder="Bijv. jouw dienst, productnaam of regio (laat leeg om alleen prompts toe te voegen)"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 14px',
                  borderRadius: '10px',
                  border: '1px solid #DAD8E5',
                  backgroundColor: '#FFFFFF',
                  fontSize: '13px',
                  color: '#1C1B22'
                }}
              />

              {keywordInput.trim().length > 0 && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', marginTop: '2px' }}>
                  <input
                    type="checkbox"
                    checked={generateAiPromptsOnAdd}
                    onChange={(e) => setGenerateAiPromptsOnAdd(e.target.checked)}
                    style={{ width: '15px', height: '15px', accentColor: '#440099', cursor: 'pointer' }}
                  />
                  <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#1C1B22' }}>
                    Automatisch 3 AI-prompts per nieuwe zoekterm genereren
                  </span>
                </label>
              )}
            </div>

            {(() => {
              const enteredKws = keywordInput.split(',').map(k => k.trim()).filter(Boolean);
              const customLinesCount = customPromptsOnAdd.split(/\r?\n/).map(s => s.trim()).filter(Boolean).length;
              const countPrompts = (generateAiPromptsOnAdd ? enteredKws.length * 3 : 0) + customLinesCount;
              const newTotal = totalUsedPrompts + countPrompts;
              const extraBeyondPlan = Math.max(0, newTotal - activeLimit);

              return (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px'
                }}>
                  <span style={{ fontSize: '12.5px', color: '#5E5C6E' }}>
                    Toe te voegen: <strong style={{ color: '#1C1B22' }}>{countPrompts} prompt(s)</strong>
                    {enteredKws.length > 0 ? ` · ${enteredKws.length} zoekterm(en)` : ''}
                    {' · '}
                    {extraBeyondPlan > 0
                      ? `na toevoegen ${newTotal} prompts (+${extraBeyondPlan} buiten bundel van ${activeLimit})`
                      : `verbruik na toevoegen: ${newTotal} van ${activeLimit}`}
                  </span>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => setIsAdding(false)}
                      style={{
                        padding: '9px 16px',
                        borderRadius: '10px',
                        border: '1px solid #DAD8E5',
                        fontSize: '13px',
                        fontWeight: 500,
                        cursor: 'pointer',
                        backgroundColor: '#FFFFFF',
                        color: '#2B2A33'
                      }}
                    >
                      Annuleren
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '9px 18px',
                        borderRadius: '10px',
                        backgroundColor: '#440099',
                        color: '#FFFFFF',
                        fontWeight: 500,
                        fontSize: '13px',
                        border: 'none',
                        cursor: 'pointer'
                      }}
                    >
                      Toevoegen
                    </button>
                  </div>
                </div>
              );
            })()}
          </form>
        )}

        {/* Live Crawl & Scrape Progress Banner */}
        {renderLiveCrawlProgressBanner()}

        {/* Data-Driven Callout Summary Banner */}
        {currTotalChecks > 0 && (() => {
          const isDown = visDeltaPt < 0;
          const isUp = visDeltaPt > 0;
          const bg = isDown ? '#FFF7E8' : (isUp ? '#EAF6F0' : '#F4F1FD');
          const border = isDown ? '#F1DDB3' : (isUp ? '#BFE3D0' : '#DCD7FA');
          const textColor = isDown ? '#4A3300' : (isUp ? '#0B5E43' : '#2B2A33');
          const iconColor = isDown ? '#8A5A00' : (isUp ? '#12805C' : '#440099');

          return (
            <div style={{
              backgroundColor: bg,
              border: `1px solid ${border}`,
              borderRadius: '12px',
              padding: '13px 18px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px',
              fontSize: '13.5px',
              lineHeight: 1.5,
              color: textColor
            }}>
              {isDown
                ? <AlertCircle size={18} style={{ color: iconColor, flexShrink: 0, marginTop: '2px' }} />
                : <Info size={18} style={{ color: iconColor, flexShrink: 0, marginTop: '2px' }} />}
              <div>
                <strong>{workspaceDisplay}</strong> wordt in <strong>{currVisibilityPct}%</strong> van de AI-antwoorden genoemd
                {baseTotalChecks > 0 && (
                  visDeltaPt !== 0
                    ? `, bij de 0-meting was dat ${baseVisibilityPct}%.`
                    : `, gelijk aan de 0-meting (${currTotalMentions} van ${currTotalChecks} metingen).`
                )}
                {isDown && mostDroppedGroup && ` De terugloop zit vooral bij zoekvragen rond “${mostDroppedGroup.label}”.`}
                {isUp && mostGainedGroup && ` De sterkste groei zit bij zoekvragen rond “${mostGainedGroup.label}”.`}
              </div>
            </div>
          );
        })()}

        {/* 4 Flat KPI Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))',
          gap: '14px'
        }}>
          {/* Card 1: AI-zichtbaarheid */}
          <div style={{ padding: '18px 20px', borderRadius: '12px', border: '1px solid #E6E5EE', backgroundColor: '#FFFFFF' }}>
            <div style={{ fontSize: '13px', fontWeight: 400, color: '#5E5C6E' }}>
              <TermTooltip
                label="AI-zichtbaarheid"
                text="Het percentage van alle uitgevoerde AI-metingen waarin jouw merk wordt genoemd (vermeldingen gedeeld door metingen over alle 6 AI-zoekmachines)."
              />
            </div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
              {currTotalChecks > 0 ? `${currVisibilityPct}%` : '—'}
            </div>
            <div style={{ fontSize: '12.5px', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
              {currTotalChecks === 0 ? (
                <span style={{ color: '#6B6979' }}>wachten op meting</span>
              ) : visDeltaPt > 0 ? (
                <span style={{ color: '#12805C', fontWeight: 500 }}>▲ +{visDeltaPt}% t.o.v. 0-meting ({baseVisibilityPct}%)</span>
              ) : visDeltaPt < 0 ? (
                <span style={{ color: '#B42318', fontWeight: 500 }}>▼ {Math.abs(visDeltaPt)}% t.o.v. 0-meting ({baseVisibilityPct}%)</span>
              ) : (
                <span style={{ color: '#5E5C6E' }}>= gelijk aan 0-meting</span>
              )}
            </div>
          </div>

          {/* Card 2: Gemiddelde positie */}
          <div style={{ padding: '18px 20px', borderRadius: '12px', border: '1px solid #E6E5EE', backgroundColor: '#FFFFFF' }}>
            <div style={{ fontSize: '13px', fontWeight: 400, color: '#5E5C6E' }}>
              <TermTooltip
                label="Gemiddelde positie"
                text="De gemiddelde aanbevelingsplek in de AI-antwoorden waarin jouw merk voorkomt (#1,0 = altijd als eerste genoemd; lager getal is beter)."
              />
            </div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
              {currAvgPos !== null ? formatPositionHash(currAvgPos) : '—'}
            </div>
            <div style={{ fontSize: '12.5px', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
              {currAvgPos === null ? (
                <span style={{ color: '#6B6979' }}>nog geen vermeldingen</span>
              ) : baseAvgPos === null ? (
                <span style={{ color: '#12805C', fontWeight: 500 }}>▲ nieuw genoemd</span>
              ) : currAvgPos < baseAvgPos - 0.05 ? (
                <span style={{ color: '#12805C', fontWeight: 500 }}>▲ was {formatPositionHash(baseAvgPos)}</span>
              ) : currAvgPos > baseAvgPos + 0.05 ? (
                <span style={{ color: '#B42318', fontWeight: 500 }}>▼ was {formatPositionHash(baseAvgPos)}</span>
              ) : (
                <span style={{ color: '#5E5C6E' }}>= gelijk ({formatPositionHash(baseAvgPos)})</span>
              )}
            </div>
          </div>

          {/* Card 3: Prompts met vermelding */}
          <div style={{ padding: '18px 20px', borderRadius: '12px', border: '1px solid #E6E5EE', backgroundColor: '#FFFFFF' }}>
            <div style={{ fontSize: '13px', fontWeight: 400, color: '#5E5C6E' }}>
              <TermTooltip
                label="Prompts met vermelding"
                text="Bij hoeveel van de gemonitorde zoekvragen jouw merk in minimaal één AI-zoekmachine naar voren komt."
              />
            </div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
              {currPromptsWithMention} van {allPromptsList.length}
            </div>
            <div style={{ fontSize: '12.5px', marginTop: '6px', fontVariantNumeric: 'tabular-nums' }}>
              {allPromptsList.length === 0 ? (
                <span style={{ color: '#6B6979' }}>geen actieve prompts</span>
              ) : promptsMentionDelta > 0 ? (
                <span style={{ color: '#12805C', fontWeight: 500 }}>▲ +{promptsMentionDelta} t.o.v. 0-meting</span>
              ) : promptsMentionDelta < 0 ? (
                <span style={{ color: '#B42318', fontWeight: 500 }}>▼ {promptsMentionDelta} t.o.v. 0-meting</span>
              ) : (
                <span style={{ color: '#5E5C6E' }}>= gelijk</span>
              )}
            </div>
          </div>

          {/* Card 4: Andere merken genoemd */}
          <div style={{ padding: '18px 20px', borderRadius: '12px', border: '1px solid #E6E5EE', backgroundColor: '#FFFFFF' }}>
            <div style={{ fontSize: '13px', fontWeight: 400, color: '#5E5C6E' }}>
              <TermTooltip
                label="Andere merken genoemd"
                text="Gemiddeld aantal andere bedrijven en merken dat per zoekvraag door de AI-zoekmachines wordt genoemd."
              />
            </div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
              {avgCompetitorsPerPrompt}
            </div>
            <div style={{ fontSize: '12.5px', color: '#5E5C6E', marginTop: '6px' }}>
              gemiddeld per prompt
            </div>
          </div>
        </div>

        {/* Ontwikkeling over tijd Chart */}
        {allPromptsList.length > 0 && (
          <ProjectDevelopmentChart
            prompts={measuredPrompts}
            workspaceLabel={workspaceDisplay}
            metric={projectChartMetric}
            onMetricChange={setProjectChartMetric}
            currVisibilityPct={currVisibilityPct}
            baseVisibilityPct={baseVisibilityPct}
            currAvgPos={currAvgPos}
            baseAvgPos={baseAvgPos}
            latestDateLabel={latestDateFormatted}
            baselineDateLabel={baselineDateFormatted}
          />
        )}

        {/* Combined View Switcher Tabs + Right Filter Input */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          borderBottom: '1px solid #E6E5EE',
          gap: '12px',
          flexWrap: 'wrap',
          marginTop: '4px'
        }}>
          <div className="tabs-scroll" style={{ display: 'flex', gap: '20px', maxWidth: '100%' }}>
            <button
              type="button"
              onClick={() => setMainViewTab('all_prompts')}
              style={{
                padding: '10px 2px 12px',
                fontSize: '14px',
                fontWeight: mainViewTab === 'all_prompts' ? 600 : 500,
                color: mainViewTab === 'all_prompts' ? '#1C1B22' : '#6B6979',
                borderBottom: mainViewTab === 'all_prompts' ? '2px solid #440099' : '2px solid transparent',
                marginBottom: '-1px',
                backgroundColor: 'transparent',
                borderTop: 'none',
                borderLeft: 'none',
                borderRight: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                cursor: 'pointer'
              }}
            >
              Alle prompts · {allPromptsList.length}
            </button>
            <button
              type="button"
              onClick={() => setMainViewTab('keywords')}
              style={{
                padding: '10px 2px 12px',
                fontSize: '14px',
                fontWeight: mainViewTab === 'keywords' ? 600 : 500,
                color: mainViewTab === 'keywords' ? '#1C1B22' : '#6B6979',
                borderBottom: mainViewTab === 'keywords' ? '2px solid #440099' : '2px solid transparent',
                marginBottom: '-1px',
                backgroundColor: 'transparent',
                borderTop: 'none',
                borderLeft: 'none',
                borderRight: 'none',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                cursor: 'pointer'
              }}
            >
              Zoektermen en concurrenten · {activeKeywords.length}
            </button>
          </div>

          <div className="mobile-full-width" style={{ position: 'relative', width: '270px', maxWidth: '100%', paddingBottom: '8px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: 'calc(50% - 4px)', transform: 'translateY(-50%)', color: '#8C8A99' }} />
            <input
              type="text"
              placeholder={mainViewTab === 'all_prompts' ? 'Filter op prompt of zoekterm' : 'Filter op zoekterm'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                height: '36px',
                padding: '0 12px 0 34px',
                borderRadius: '10px',
                border: '1px solid #DAD8E5',
                fontSize: '13px',
                backgroundColor: '#FFFFFF',
                color: '#1C1B22',
                outline: 'none',
                boxSizing: 'border-box'
              }}
            />
          </div>
        </div>

        {/* VIEW 1: ALLE PROMPTS (PER ZOEKTERM GEGROEPEERD IN EIGEN KAARTEN) */}
        {mainViewTab === 'all_prompts' && (
          promptGroups.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {promptGroups.map((grp) => {
                const grpMentions = grp.prompts.reduce((s, p) => s + Math.max(0, Number(p.totalMentions || 0)), 0);
                const grpChecks = grp.prompts.reduce((s, p) => s + Math.max(0, Number(p.totalModels || 0)), 0);
                const grpBaseMentions = grp.prompts.reduce((s, p) => {
                  const b = p.baseline || (Array.isArray(p.history) && p.history[0] ? p.history[0] : null);
                  return s + Math.max(0, Number(b?.totalMentions ?? p.totalMentions ?? 0));
                }, 0);
                const grpBaseChecks = grp.prompts.reduce((s, p) => {
                  const b = p.baseline || (Array.isArray(p.history) && p.history[0] ? p.history[0] : null);
                  return s + Math.max(0, Number(b?.totalModels ?? p.totalModels ?? 0));
                }, 0);
                const grpPosValues = grp.prompts
                  .filter(p => p.mentioned || Number(p.totalMentions || 0) > 0)
                  .map(p => parsePositionFloat(p.position))
                  .filter(v => v !== null);
                const grpAvgPos = grpPosValues.length > 0
                  ? formatPositionHash(grpPosValues.reduce((a, b) => a + b, 0) / grpPosValues.length)
                  : null;

                return (
                  <div key={grp.key} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {grp.label && (
                      <div style={{
                        display: 'flex',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        padding: '0 2px'
                      }}>
                        {grp.kwObj ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedKeyword(grp.kwObj);
                              setDetailTab('rankings');
                            }}
                            title="Open merkranglijst en details voor deze zoekterm"
                            style={{
                              background: 'none',
                              border: 'none',
                              padding: 0,
                              fontSize: '16px',
                              fontWeight: 600,
                              color: '#1C1B22',
                              cursor: 'pointer',
                              letterSpacing: '-0.01em'
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.color = '#440099'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.color = '#1C1B22'; }}
                          >
                            {grp.label}
                          </button>
                        ) : (
                          <span style={{ fontSize: '16px', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.01em' }}>
                            {grp.label}
                          </span>
                        )}

                        <div style={{ fontSize: '12.5px', color: '#5E5C6E', fontVariantNumeric: 'tabular-nums' }}>
                          {grpChecks > 0 ? (
                            <>
                              <span>{grpMentions} van {grpChecks} antwoorden</span>
                              {grpAvgPos && <span> · gem. positie {grpAvgPos}</span>}
                              {grpBaseChecks > 0 && (
                                grpMentions > grpBaseMentions ? (
                                  <span style={{ color: '#12805C', fontWeight: 500 }}> · ▲ was {grpBaseMentions} van {grpBaseChecks}</span>
                                ) : grpMentions < grpBaseMentions ? (
                                  <span style={{ color: '#B42318', fontWeight: 500 }}> · ▼ was {grpBaseMentions} van {grpBaseChecks}</span>
                                ) : (
                                  <span> · = gelijk</span>
                                )
                              )}
                            </>
                          ) : (
                            <span>{grp.prompts.length} {grp.prompts.length === 1 ? 'prompt' : 'prompts'}</span>
                          )}
                        </div>
                      </div>
                    )}

                    <div style={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E6E5EE',
                      borderRadius: '12px',
                      overflow: 'hidden'
                    }}>
                      {renderPromptsColumnHeader()}
                      {grp.prompts.map((p, pIdx) =>
                        renderSinglePromptCard(p, pIdx, grp.kwObj, true, pIdx === grp.prompts.length - 1)
                      )}
                    </div>
                  </div>
                );
              })}

              {renderPromptsInlineLegend()}
            </div>
          ) : (
            <div style={{
              padding: '38px 24px',
              borderRadius: '12px',
              border: '1px dashed #C9C2F5',
              backgroundColor: '#FFFFFF',
              textAlign: 'center',
              color: '#5E5C6E',
              fontSize: '14px'
            }}>
              Er zijn nog geen prompts gevonden voor dit project. Klik rechtsboven op <strong>Prompt toevoegen</strong> om te starten.
            </div>
          )
        )}

        {/* VIEW 2: ZOEKTERMEN EN CONCURRENTEN */}
        {mainViewTab === 'keywords' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {!isReadOnly && selectedKeywordIds.length > 0 && (
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #DCD7FA',
                borderRadius: '12px',
                padding: '10px 16px',
                width: '100%'
              }}>
                <span style={{ fontSize: '13px', fontWeight: 500, color: '#1C1B22' }}>
                  {selectedKeywordIds.length} zoektermen geselecteerd
                </span>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleBulkRescrapeKeywords}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: '1px solid #DAD8E5',
                      backgroundColor: '#FFFFFF',
                      color: '#2B2A33',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    <RotateCw size={13} style={{ color: '#440099' }} />
                    Opnieuw meten
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkArchiveKeywords}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: '1px solid #DAD8E5',
                      backgroundColor: '#FFFFFF',
                      color: '#5E5C6E',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    <Archive size={13} />
                    Archiveren
                  </button>
                  <button
                    type="button"
                    onClick={handleBulkDeleteKeywords}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '10px',
                      border: '1px solid #FECACA',
                      backgroundColor: '#FEF2F2',
                      color: '#B42318',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer'
                    }}
                  >
                    <Trash2 size={13} />
                    Verwijderen
                  </button>
                </div>
              </div>
            )}

            <div data-tour="keywords-table" className="table-scroll-x" style={{
              width: '100%',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E6E5EE',
              borderRadius: '12px'
            }}>
              <table style={{ width: '100%', minWidth: '720px', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #E6E5EE', backgroundColor: '#FAFAFC' }}>
                    {!isReadOnly && (
                      <th style={{ padding: '12px 16px', width: '40px' }}>
                        <input
                          type="checkbox"
                          checked={filteredKeywords.length > 0 && selectedKeywordIds.length === filteredKeywords.length}
                          onChange={handleSelectAllKeywords}
                          onClick={(e) => e.stopPropagation()}
                          style={{ accentColor: '#440099' }}
                        />
                      </th>
                    )}
                    <th style={{ padding: '12px 18px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E' }}>
                      <TermTooltip label="Zoekterm" title="Zoekterm" text="Het zoekwoord waarop bijbehorende AI-prompts, zoekvolume en concurrenten worden vergeleken." />
                    </th>
                    <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E' }}>
                      <TermTooltip label="Plek in ranglijst" title="Concurrentieranglijst" text="Jouw plek t.o.v. alle concurrenten voor deze zoekterm, gesorteerd op zichtbaarheid (#1 = het vaakst genoemd door AI)." />
                    </th>
                    <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E' }}>
                      <TermTooltip label="AI-zichtbaarheid" title="Share of Voice (%)" text="Het percentage van de gemeten AI-antwoorden rond deze zoekterm waarin jouw merk wordt genoemd." />
                    </th>
                    <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E' }}>
                      <TermTooltip label="Gem. positie" title="Gemiddelde positie" text="De gemiddelde plek binnen het AI-antwoord op de momenten dat jouw merk wordt genoemd (#1,0 = helemaal bovenaan)." />
                    </th>
                    <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E' }}>
                      <TermTooltip label="Zoekvolume" title="Maandelijks zoekvolume" text="Gemiddeld aantal maandelijkse zoekopdrachten in Google Nederland." />
                    </th>
                    <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E' }}>
                      <TermTooltip label="Meest genoemde merken" title="Meest zichtbare merken" text="De vijf bedrijven of concurrenten met de hoogste zichtbaarheid rond deze zoekterm." />
                    </th>
                    <th style={{ padding: '12px 16px', fontSize: '12px', fontWeight: 500, color: '#5E5C6E', textAlign: 'center', width: '100px' }}>
                      {isReadOnly ? 'Details' : 'Acties'}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredKeywords.map((kw, kIdx) => {
                    const isKwScanning = kw.is_crawling || (kw.prompts || []).some(p => p.status === 'pending' || p.status === 'processing' || p.status === 'crawling' || scanningPrompts[p.id]);

                    return (
                      <tr
                        key={kw.id}
                        style={{
                          cursor: 'pointer',
                          borderBottom: kIdx < filteredKeywords.length - 1 ? '1px solid #EEEDF3' : 'none',
                          backgroundColor: isKwScanning ? '#FAFAFC' : '#FFFFFF',
                          transition: 'background-color 0.12s ease'
                        }}
                        onClick={() => {
                          setSelectedKeyword(kw);
                          setDetailTab('rankings');
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FAFAFC'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = isKwScanning ? '#FAFAFC' : '#FFFFFF'; }}
                      >
                        {!isReadOnly && (
                          <td style={{ padding: '15px 16px', width: '40px' }} onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedKeywordIds.includes(kw.id)}
                              onChange={(e) => handleSelectKeyword(kw.id, e.target.checked)}
                              style={{ accentColor: '#440099' }}
                            />
                          </td>
                        )}
                        <td style={{ padding: '15px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontWeight: 500, color: '#1C1B22', fontSize: '13.5px' }}>{kw.text}</span>
                            {isKwScanning && (
                              <span style={{
                                fontSize: '11px',
                                padding: '2px 8px',
                                borderRadius: '999px',
                                backgroundColor: '#F4F1FD',
                                color: '#440099',
                                fontWeight: 500,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                border: '1px solid #DCD7FA'
                              }}>
                                <Loader2 size={10} className="spin" /> Meting bezig
                              </span>
                            )}
                          </div>
                        </td>

                        <td style={{ padding: '15px 16px', fontWeight: 500, fontSize: '13.5px', color: kw.rank !== '-' ? '#1C1B22' : '#8C8A99' }}>
                          {isKwScanning ? (
                            <span style={{ color: '#440099', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12.5px' }}>
                              <Loader2 size={12} className="spin" /> Wordt gemeten…
                            </span>
                          ) : (
                            kw.rank
                          )}
                        </td>

                        <td style={{ padding: '15px 16px' }}>
                          {isKwScanning ? (
                            <span style={{ color: '#6B6979', fontSize: '12.5px' }}>—</span>
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '13.5px', fontWeight: 500, minWidth: '34px', color: '#1C1B22', fontVariantNumeric: 'tabular-nums' }}>{kw.sov}%</span>
                              <div style={{ width: '72px', height: '4px', borderRadius: '999px', backgroundColor: '#EEEDF3', overflow: 'hidden' }}>
                                <div style={{
                                  width: `${kw.sov}%`,
                                  height: '100%',
                                  backgroundColor: getVisibilityScoreTheme(kw.sov, 100).dotColor,
                                  borderRadius: '999px'
                                }} />
                              </div>
                            </div>
                          )}
                        </td>

                        <td style={{ padding: '15px 16px', fontWeight: 500, fontSize: '13.5px', color: '#1C1B22', fontVariantNumeric: 'tabular-nums' }}>
                          {isKwScanning ? (
                            <span style={{ color: '#8C8A99' }}>—</span>
                          ) : (
                            formatPositionHash(kw.position) || '—'
                          )}
                        </td>

                        <td style={{ padding: '15px 16px', color: '#5E5C6E', fontSize: '13.5px', fontVariantNumeric: 'tabular-nums' }}>
                          {kw.volume}
                        </td>

                        <td style={{ padding: '15px 16px' }}>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            {(kw.brands || []).slice(0, 5).map((brandKey, bIdx) => {
                              const details = getBrandLogo(brandKey);
                              return (
                                <FaviconImage
                                  key={brandKey || bIdx}
                                  domain={details.domain}
                                  fallbackLabel={details.label}
                                  fallbackBg={details.color}
                                  fallbackColor={details.text}
                                  size={22}
                                  style={{ border: '1px solid #FFFFFF', borderRadius: '50%' }}
                                />
                              );
                            })}
                          </div>
                        </td>

                        <td style={{ padding: '15px 16px' }} onClick={(e) => { if (!isReadOnly) e.stopPropagation(); }}>
                          {isReadOnly ? (
                            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#440099', fontSize: '12.5px', fontWeight: 500 }}>
                              Bekijken <ChevronRight size={14} />
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: '3px', justifyContent: 'center' }}>
                              <button
                                type="button"
                                onClick={(e) => handleRescrapeKeyword(kw.id, e)}
                                title="Opnieuw meten"
                                disabled={rescrapingKeywords[kw.id]}
                                style={{
                                  padding: '6px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  background: 'none',
                                  cursor: rescrapingKeywords[kw.id] ? 'not-allowed' : 'pointer',
                                  color: rescrapingKeywords[kw.id] ? '#440099' : '#6B6979',
                                  display: 'flex',
                                  alignItems: 'center'
                                }}
                                onMouseEnter={(e) => { if (!rescrapingKeywords[kw.id]) { e.currentTarget.style.color = '#440099'; e.currentTarget.style.backgroundColor = '#F4F1FD'; } }}
                                onMouseLeave={(e) => { if (!rescrapingKeywords[kw.id]) { e.currentTarget.style.color = '#6B6979'; e.currentTarget.style.backgroundColor = 'transparent'; } }}
                              >
                                <RotateCw size={14} className={rescrapingKeywords[kw.id] ? 'spin' : ''} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleArchiveKeyword(kw); }}
                                title="Zoekterm archiveren"
                                style={{ padding: '6px', borderRadius: '8px', border: 'none', background: 'none', cursor: 'pointer', color: '#6B6979', display: 'flex', alignItems: 'center' }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = '#D97706'; e.currentTarget.style.backgroundColor = '#FFF7E8'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = '#6B6979'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                              >
                                <Archive size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); handleDeleteKeyword(kw); }}
                                title="Zoekterm en gekoppelde prompts definitief verwijderen"
                                style={{ padding: '6px', borderRadius: '8px', border: 'none', background: 'none', cursor: 'pointer', color: '#8C8A99', display: 'flex', alignItems: 'center' }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = '#B42318'; e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = '#8C8A99'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Collapsible Archived Keywords Accordion */}
            {!isReadOnly && (
              <div style={{ marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsArchivedOpen(!isArchivedOpen)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E6E5EE',
                    borderRadius: '12px',
                    fontSize: '13px',
                    color: '#2B2A33',
                    fontWeight: 500,
                    cursor: 'pointer',
                    padding: '11px 16px',
                    width: '100%',
                    justifyContent: 'space-between'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Archive size={15} style={{ color: '#440099' }} />
                    <span>Gearchiveerde zoektermen ({archivedKeywords.length})</span>
                    <span style={{ fontSize: '12px', color: '#6B6979', fontWeight: 400 }}>
                      · tellen niet mee in actieve prompts
                    </span>
                  </div>
                  {isArchivedOpen ? <ChevronUp size={16} style={{ color: '#6B6979' }} /> : <ChevronDown size={16} style={{ color: '#6B6979' }} />}
                </button>

                {isArchivedOpen && (
                  archivedKeywords.length > 0 ? (
                    <div className="table-scroll-x" style={{ marginTop: '10px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E6E5EE' }}>
                      <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #E6E5EE', backgroundColor: '#FAFAFC', color: '#5E5C6E', fontSize: '12px' }}>
                            <th style={{ padding: '10px 16px', fontWeight: 500 }}>Zoekterm</th>
                            <th style={{ padding: '10px 16px', fontWeight: 500 }}>Prompts</th>
                            <th style={{ padding: '10px 16px', fontWeight: 500 }}>Ranglijst</th>
                            <th style={{ padding: '10px 16px', fontWeight: 500 }}>Zichtbaarheid</th>
                            <th style={{ padding: '10px 16px', fontWeight: 500 }}>Volume</th>
                            <th style={{ padding: '10px 16px', fontWeight: 500, textAlign: 'right' }}>Actie</th>
                          </tr>
                        </thead>
                        <tbody>
                          {archivedKeywords.map(kw => (
                            <tr key={kw.id} style={{ borderBottom: '1px solid #EEEDF3' }}>
                              <td style={{ padding: '11px 16px', fontWeight: 500, color: '#2B2A33' }}>
                                <span style={{ textDecoration: 'line-through', color: '#8C8A99', marginRight: '8px' }}>{kw.text}</span>
                                <span style={{ fontSize: '11px', color: '#8A5A00', backgroundColor: '#FFF7E8', border: '1px solid #F1DDB3', padding: '2px 8px', borderRadius: '999px', fontWeight: 500 }}>Gearchiveerd</span>
                              </td>
                              <td style={{ padding: '11px 16px', color: '#5E5C6E' }}>
                                {(kw.prompts || []).length} prompt{(kw.prompts || []).length === 1 ? '' : 's'}
                              </td>
                              <td style={{ padding: '11px 16px', color: '#8C8A99' }}>{kw.rank}</td>
                              <td style={{ padding: '11px 16px', color: '#8C8A99' }}>{kw.sov}%</td>
                              <td style={{ padding: '11px 16px', color: '#8C8A99' }}>{kw.volume}</td>
                              <td style={{ padding: '11px 16px', textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                                  <button
                                    type="button"
                                    onClick={() => handleRestoreKeyword(kw)}
                                    style={{
                                      fontSize: '12px',
                                      padding: '6px 12px',
                                      borderRadius: '10px',
                                      backgroundColor: '#FFFFFF',
                                      border: '1px solid #DAD8E5',
                                      color: '#2B2A33',
                                      fontWeight: 500,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px'
                                    }}
                                  >
                                    <RotateCcw size={13} style={{ color: '#440099' }} />
                                    Herstellen
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteKeyword(kw)}
                                    style={{
                                      fontSize: '12px',
                                      padding: '6px 12px',
                                      borderRadius: '10px',
                                      backgroundColor: '#FEF2F2',
                                      border: '1px solid #FECACA',
                                      color: '#B42318',
                                      fontWeight: 500,
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '5px'
                                    }}
                                  >
                                    <Trash2 size={13} />
                                    Verwijderen
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#6B6979', padding: '16px', textAlign: 'center', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E6E5EE', marginTop: '10px' }}>
                      Er zijn momenteel geen gearchiveerde zoektermen voor dit project.
                    </p>
                  )
                )}
              </div>
            )}
          </div>
        )}

        {reportModalOpen && (
          <PromptReport
            activeWorkspace={activeWorkspace}
            initialKeywordId={reportKeywordId}
            keywordsList={activeKeywords}
            isModal={true}
            onClose={() => setReportModalOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
