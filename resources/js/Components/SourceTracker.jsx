import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Calendar, Filter, Download, Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight,
  ExternalLink, Info, Loader2, Check, X, AlertCircle, ArrowLeft
} from 'lucide-react';
import { AI_ENGINE_META, AI_ENGINE_ORDER, EngineIcon, DomainFavicon } from '@/lib/engine-icons';
import { RichAiMarkdownView } from '@/Components/Keywords';

const PERIOD_OPTIONS = [
  { id: 'all', label: 'Alle actuele metingen' },
  { id: '7d', label: 'Gemeten in laatste 7 dagen' },
  { id: '30d', label: 'Gemeten in laatste 30 dagen' },
  { id: '90d', label: 'Gemeten in laatste 90 dagen' }
];

const MONTHS_NL = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

const formatDutchDate = (iso) => {
  if (!iso) return null;
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  return `${parseInt(m[3], 10)} ${MONTHS_NL[parseInt(m[2], 10) - 1] || m[2]} ${m[1]}`;
};

const fmtNum = (n) => Number(n || 0).toLocaleString('nl-NL');

const fmtPctShort = (pct) => {
  const v = Number(pct || 0);
  if (v > 0 && v < 1) return '<1%';
  return `${Math.round(v)}%`;
};

const fmtPctDecimal = (pct) => `${Number(pct || 0).toFixed(1).replace('.', ',')}%`;

const visibilityColor = (pct) => {
  if (pct >= 60) return '#0B5E43';
  if (pct >= 30) return '#92400E';
  return '#B42318';
};

const cardStyle = {
  backgroundColor: '#FFFFFF',
  border: '1px solid #E6E5EE',
  borderRadius: '12px'
};

const outlineButtonStyle = {
  backgroundColor: '#FFFFFF',
  color: '#2B2A33',
  border: '1px solid #DAD8E5',
  borderRadius: '10px',
  padding: '8px 13px',
  fontSize: '13px',
  fontWeight: 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px'
};

function DonutChart({ segments, size = 168, thickness = 22, centerTop, centerBottom }) {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((s, seg) => s + seg.value, 0) || 1;
  let offset = 0;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block', flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#F0EFF5" strokeWidth={thickness} />
      {segments.map((seg) => {
        const length = (seg.value / total) * circumference;
        const gap = segments.length > 1 ? Math.min(2, length * 0.2) : 0;
        const el = (
          <circle
            key={seg.key}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth={thickness}
            strokeDasharray={`${Math.max(0, length - gap)} ${circumference}`}
            strokeDashoffset={-offset}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          >
            <title>{`${seg.label}: ${seg.value}`}</title>
          </circle>
        );
        offset += length;
        return el;
      })}
      <text x="50%" y="47%" textAnchor="middle" fontSize="24" fontWeight="600" fill="#1C1B22" fontFamily="Inter, system-ui, sans-serif">
        {centerTop}
      </text>
      <text x="50%" y="60%" textAnchor="middle" fontSize="11.5" fill="#6B6979" fontFamily="Inter, system-ui, sans-serif">
        {centerBottom}
      </text>
    </svg>
  );
}

export default function SourceTracker({ currentUser, activeWorkspace }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [period, setPeriod] = useState('all');
  const [engineFilter, setEngineFilter] = useState([]);
  const [keywordId, setKeywordId] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [savingDomain, setSavingDomain] = useState(null);

  const [selectedDomain, setSelectedDomain] = useState(null);
  const [domainDetail, setDomainDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [openAnswer, setOpenAnswer] = useState({});
  const [pageSearch, setPageSearch] = useState('');

  const fetchData = useCallback(async () => {
    if (!activeWorkspace) return;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      params.set('company', activeWorkspace);
      if (currentUser?.id) params.set('userId', String(currentUser.id));
      if (currentUser?.role) params.set('role', String(currentUser.role));
      params.set('period', period);
      if (engineFilter.length > 0) params.set('engines', engineFilter.join(','));
      if (keywordId) params.set('keyword_id', keywordId);

      const res = await fetch(`/api/source-tracker?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Kon de source tracker niet laden.');
      }
      setData(json);
    } catch (err) {
      setError(err.message || 'Fout bij het laden van de bronnen.');
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace, currentUser, period, engineFilter, keywordId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, pageSize, period, engineFilter, keywordId]);

  const openDomainPage = useCallback((domainName) => {
    setSelectedDomain(domainName);
    setDomainDetail(null);
    setDetailError('');
    setOpenAnswer({});
    setPageSearch('');
    const mc = document.querySelector('.main-content');
    if (mc) mc.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, []);

  const closeDomainPage = useCallback(() => {
    setSelectedDomain(null);
    setDomainDetail(null);
    setDetailError('');
    setOpenAnswer({});
    setPageSearch('');
  }, []);

  useEffect(() => {
    if (!selectedDomain || !activeWorkspace) return undefined;
    let cancelled = false;
    const loadDetail = async () => {
      setDetailLoading(true);
      setDetailError('');
      try {
        const params = new URLSearchParams();
        params.set('company', activeWorkspace);
        params.set('domain', selectedDomain);
        if (currentUser?.id) params.set('userId', String(currentUser.id));
        if (currentUser?.role) params.set('role', String(currentUser.role));
        params.set('period', period);
        if (engineFilter.length > 0) params.set('engines', engineFilter.join(','));
        if (keywordId) params.set('keyword_id', keywordId);

        const res = await fetch(`/api/source-tracker/domain?${params.toString()}`);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok || !json.success) {
          throw new Error(json.error || 'Kon de brondetails niet laden.');
        }
        setDomainDetail(json);
      } catch (err) {
        if (!cancelled) {
          setDetailError(err.message || 'Fout bij het laden van deze bron.');
        }
      } finally {
        if (!cancelled) {
          setDetailLoading(false);
        }
      }
    };
    loadDetail();
    return () => { cancelled = true; };
  }, [selectedDomain, activeWorkspace, currentUser, period, engineFilter, keywordId]);

  useEffect(() => {
    if (!selectedDomain) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (Object.keys(openAnswer).length > 0) {
          setOpenAnswer({});
        } else {
          closeDomainPage();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDomain, openAnswer, closeDomainPage]);

  const categoriesMeta = useMemo(() => {
    const map = {};
    (data?.categoriesMeta || []).forEach((c) => { map[c.key] = c; });
    return map;
  }, [data]);

  const contentTypesMeta = useMemo(() => {
    const map = {};
    (data?.contentTypesMeta || []).forEach((c) => { map[c.key] = c; });
    return map;
  }, [data]);

  const effectiveCategory = useCallback((d) => d.categoryOverride || d.categoryAuto, []);

  const domains = data?.domains || [];
  const totalCitations = data?.summary?.totalCitations || 0;

  const categoryAgg = useMemo(() => {
    const counts = {};
    domains.forEach((d) => {
      const cat = effectiveCategory(d);
      counts[cat] = (counts[cat] || 0) + d.timesCited;
    });
    return (data?.categoriesMeta || [])
      .map((c) => ({
        ...c,
        count: counts[c.key] || 0,
        pct: totalCitations > 0 ? ((counts[c.key] || 0) / totalCitations) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count);
  }, [domains, effectiveCategory, data, totalCitations]);

  const filteredDomains = useMemo(() => {
    const q = search.trim().toLowerCase();
    return domains.filter((d) => {
      if (categoryFilter !== 'all' && effectiveCategory(d) !== categoryFilter) return false;
      if (!q) return true;
      return d.domain.includes(q)
        || (d.title || '').toLowerCase().includes(q)
        || (d.pages || []).some((p) => (p.url || '').toLowerCase().includes(q));
    });
  }, [domains, search, categoryFilter, effectiveCategory]);

  const pageCount = Math.max(1, Math.ceil(filteredDomains.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageStart = (safePage - 1) * pageSize;
  const pagedDomains = filteredDomains.slice(pageStart, pageStart + pageSize);

  const toggleEngine = (id) => {
    setEngineFilter((prev) => (prev.includes(id) ? prev.filter((e) => e !== id) : [...prev, id]));
  };

  const handleCategoryChange = async (domainRow, nextValue) => {
    setSavingDomain(domainRow.domain);
    try {
      const res = await fetch('/api/source-tracker/category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          company: activeWorkspace,
          userId: currentUser?.id,
          role: currentUser?.role,
          domain: domainRow.domain,
          category: nextValue
        })
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Opslaan van categorie mislukt.');
      }
      setData((prev) => (prev ? {
        ...prev,
        overridesCount: json.overridesCount,
        domains: prev.domains.map((d) => (d.domain === domainRow.domain ? { ...d, categoryOverride: json.categoryOverride } : d))
      } : prev));
      setDomainDetail((prev) => (prev && prev.domain?.domain === domainRow.domain ? {
        ...prev,
        domain: { ...prev.domain, categoryOverride: json.categoryOverride }
      } : prev));
    } catch (err) {
      alert(err.message || 'Opslaan mislukt.');
    } finally {
      setSavingDomain(null);
    }
  };

  const handleExportCsv = () => {
    if (!domains.length) return;
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['#', 'Domein', 'Paginatitel', 'Categorie', 'Contenttype', 'Keer geciteerd', 'Aandeel citaties (%)', 'Jouw merk in antwoord (%)', 'Genoemd in antwoorden', 'Totaal antwoorden', 'Geciteerd door', 'Geciteerde pagina\'s'];
    const rows = filteredDomains.map((d, idx) => [
      idx + 1,
      d.domain,
      d.title,
      categoriesMeta[effectiveCategory(d)]?.label || effectiveCategory(d),
      contentTypesMeta[d.contentType]?.label || d.contentType,
      d.timesCited,
      String(d.share).replace('.', ','),
      d.visibilityPct,
      d.mentionedAnswers,
      d.answers,
      d.engines.map((e) => `${e.name} (${e.count})`).join(' | '),
      d.pages.map((p) => p.url).join(' | ')
    ].map(escape).join(';'));
    const csv = '\uFEFF' + [header.map(escape).join(';'), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (activeWorkspace || 'project').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.href = url;
    link.setAttribute('download', `source-tracker-${slug}-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  if (!activeWorkspace) {
    return (
      <div style={{ padding: '64px 24px', textAlign: 'center', color: '#5E5C6E' }}>
        Selecteer eerst een project om de source tracker te bekijken.
      </div>
    );
  }

  const canEdit = Boolean(data?.canEdit);
  const summary = data?.summary || {};
  const availableEngines = data?.filters?.availableEngines || [];
  const keywordsList = data?.filters?.keywords || [];
  const activeFilterCount = engineFilter.length + (keywordId ? 1 : 0);
  const periodLabel = PERIOD_OPTIONS.find((p) => p.id === period)?.label || PERIOD_OPTIONS[0].label;

  const gridTemplate = '34px minmax(240px, 1fr) 136px 148px 90px 76px 196px 26px';

  if (selectedDomain) {
    const activeDom = domainDetail?.domain || domains.find((row) => row.domain === selectedDomain) || null;
    const brandLabel = domainDetail?.project?.brandName || data?.project?.brandName || 'Jouw merk';
    const targetCompany = domainDetail?.project?.domain || data?.project?.domain || activeWorkspace;

    if (!activeDom && detailLoading) {
      return (
        <div className="fade-in page-shell" style={{ padding: '32px 36px 64px', backgroundColor: '#F6F6F9', minHeight: '100%' }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <button type="button" onClick={closeDomainPage} style={outlineButtonStyle}>
                <ArrowLeft size={15} style={{ color: '#440099' }} />
                Terug naar Source tracker
              </button>
            </div>
            <div style={{ ...cardStyle, padding: '60px 24px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', color: '#5E5C6E', fontSize: '13.5px' }}>
              <Loader2 size={18} className="spin" style={{ color: '#440099' }} />
              Brondetails voor {selectedDomain} laden...
            </div>
          </div>
        </div>
      );
    }

    if (!activeDom) {
      return (
        <div className="fade-in page-shell" style={{ padding: '32px 36px 64px', backgroundColor: '#F6F6F9', minHeight: '100%' }}>
          <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <button type="button" onClick={closeDomainPage} style={outlineButtonStyle}>
                <ArrowLeft size={15} style={{ color: '#440099' }} />
                Terug naar Source tracker
              </button>
            </div>
            <div style={{ padding: '16px 20px', borderRadius: '12px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B42318', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={17} />
              {detailError || `Geen citaties gevonden voor ${selectedDomain} binnen de huidige filters.`}
            </div>
          </div>
        </div>
      );
    }

    const detailCat = effectiveCategory(activeDom);
    const detailCatMeta = categoriesMeta[detailCat] || { label: detailCat, color: '#9CA3AF' };
    const detailOverridden = Boolean(activeDom.categoryOverride);
    const maxDetailEngCount = Math.max(1, ...(activeDom.engines || []).map((e) => e.count));
    const allPages = activeDom.pages || [];
    const pageQ = pageSearch.trim().toLowerCase();
    const visiblePages = pageQ
      ? allPages.filter((p) => (p.url || '').toLowerCase().includes(pageQ) || (p.title || '').toLowerCase().includes(pageQ))
      : allPages;
    const allPrompts = activeDom.prompts || [];

    return (
      <div className="fade-in page-shell" style={{
        padding: '28px 36px 64px',
        backgroundColor: '#F6F6F9',
        minHeight: '100%',
        width: '100%',
        boxSizing: 'border-box'
      }}>
        <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Top navigation bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <button type="button" onClick={closeDomainPage} style={outlineButtonStyle}>
              <ArrowLeft size={15} style={{ color: '#440099' }} />
              Terug naar Source tracker
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12.5px', color: '#5E5C6E' }}>
              <span style={{ padding: '5px 11px', borderRadius: '999px', backgroundColor: '#FFFFFF', border: '1px solid #E6E5EE' }}>
                {periodLabel}
              </span>
              {engineFilter.length > 0 && (
                <span style={{ padding: '5px 11px', borderRadius: '999px', backgroundColor: '#F4F1FD', border: '1px solid #DCD7FA', color: '#440099', fontWeight: 500 }}>
                  {engineFilter.map((id) => AI_ENGINE_META[id]?.name || id).join(', ')}
                </span>
              )}
              {keywordId && (
                <span style={{ padding: '5px 11px', borderRadius: '999px', backgroundColor: '#F4F1FD', border: '1px solid #DCD7FA', color: '#440099', fontWeight: 500 }}>
                  Zoekterm: {keywordsList.find((k) => String(k.id) === String(keywordId))?.text || keywordId}
                </span>
              )}
            </div>
          </div>

          {/* Domain header card */}
          <div className="card" style={{
            ...cardStyle,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '12px',
                backgroundColor: '#F6F6F9',
                border: '1px solid #E6E5EE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <DomainFavicon domain={activeDom.domain} size={28} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <h1 style={{ margin: 0, fontSize: 'clamp(19px, 4vw, 24px)', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.02em', wordBreak: 'break-all' }}>
                    {activeDom.domain}
                  </h1>
                  {activeDom.isOwned && (
                    <span style={{ fontSize: '12px', padding: '2px 9px', borderRadius: '999px', backgroundColor: '#EAF6F0', color: '#0B5E43', border: '1px solid #BFE3D0', fontWeight: 500 }}>
                      jouw site
                    </span>
                  )}
                  <a
                    href={`https://${activeDom.domain}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      fontSize: '12.5px',
                      fontWeight: 500,
                      color: '#440099',
                      textDecoration: 'none',
                      padding: '3px 9px',
                      borderRadius: '8px',
                      backgroundColor: '#F4F1FD',
                      border: '1px solid #DCD7FA'
                    }}
                  >
                    Open website
                    <ExternalLink size={12} />
                  </a>
                </div>
                {activeDom.title && activeDom.title.toLowerCase() !== activeDom.domain.toLowerCase() && (
                  <div style={{ marginTop: '4px', fontSize: '13.5px', color: '#5E5C6E', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    Meest geciteerde pagina: {activeDom.title}
                  </div>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '12.5px', color: '#6B6979' }}>Categorie:</span>
              {canEdit ? (
                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                  <span style={{ position: 'absolute', left: '11px', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: detailCatMeta.color, pointerEvents: 'none' }} />
                  <select
                    value={activeDom.categoryOverride || 'auto'}
                    disabled={savingDomain === activeDom.domain}
                    onChange={(e) => handleCategoryChange(activeDom, e.target.value)}
                    style={{
                      appearance: 'none',
                      WebkitAppearance: 'none',
                      MozAppearance: 'none',
                      backgroundImage: 'none',
                      height: '36px',
                      padding: '0 30px 0 26px',
                      borderRadius: '10px',
                      border: detailOverridden ? '1px solid #440099' : '1px solid #DAD8E5',
                      backgroundColor: detailOverridden ? '#FAF9FE' : '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 500,
                      color: '#1C1B22',
                      cursor: 'pointer'
                    }}
                  >
                    <option value="auto">{`${categoriesMeta[activeDom.categoryAuto]?.label || activeDom.categoryAuto} (automatisch)`}</option>
                    {(domainDetail?.categoriesMeta || data?.categoriesMeta || []).map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                  {savingDomain === activeDom.domain
                    ? <Loader2 size={14} className="spin" style={{ position: 'absolute', right: '10px', color: '#440099', pointerEvents: 'none' }} />
                    : <ChevronDown size={14} style={{ position: 'absolute', right: '10px', color: '#6B6979', pointerEvents: 'none' }} />}
                </div>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', padding: '6px 12px', borderRadius: '10px', backgroundColor: '#F6F6F9', border: '1px solid #E6E5EE', fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: detailCatMeta.color }} />
                  {detailCatMeta.label}
                </span>
              )}
            </div>
          </div>

          {detailError && (
            <div style={{ padding: '14px 18px', borderRadius: '12px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B42318', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={16} />
              {detailError}
            </div>
          )}

          {/* 4 KPI cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px' }}>
            <div style={{ ...cardStyle, padding: '18px 20px' }}>
              <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Keer geciteerd</div>
              <div style={{ fontSize: '28px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                {fmtNum(activeDom.timesCited)}
              </div>
              <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>
                {fmtPctDecimal(activeDom.share)} van alle citaties in dit project
              </div>
            </div>

            <div style={{ ...cardStyle, padding: '18px 20px' }}>
              <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Jouw merk in antwoord</div>
              <div style={{ fontSize: '28px', fontWeight: 600, color: visibilityColor(activeDom.visibilityPct), marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                {activeDom.visibilityPct}%
              </div>
              <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>
                {brandLabel} genoemd in {fmtNum(activeDom.mentionedAnswers)} van {fmtNum(activeDom.answers)} antwoorden
              </div>
            </div>

            <div style={{ ...cardStyle, padding: '18px 20px' }}>
              <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Geciteerde pagina&apos;s</div>
              <div style={{ fontSize: '28px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                {fmtNum(activeDom.pagesTotal)}
              </div>
              <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>
                unieke URL&apos;s op {activeDom.domain}
              </div>
            </div>

            <div style={{ ...cardStyle, padding: '18px 20px' }}>
              <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Prompts met deze bron</div>
              <div style={{ fontSize: '28px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
                {fmtNum(activeDom.promptsTotal)}
              </div>
              <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>
                klantvragen die deze website opleveren
              </div>
            </div>
          </div>

          {/* Geciteerd door AI-zoekmachines */}
          <div style={{ ...cardStyle, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 600, color: '#1C1B22' }}>
                Geciteerd door AI-zoekmachines
              </h2>
              <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                Hoe vaak elke AI-zoekmachine naar {activeDom.domain} verwijst en hoe vaak {brandLabel} in die antwoorden voorkomt.
              </p>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: '12px' }}>
              {(activeDom.engines || []).map((e) => (
                <div key={e.id} style={{
                  padding: '14px 16px',
                  borderRadius: '10px',
                  border: '1px solid #EEEDF3',
                  backgroundColor: '#FAFAFC',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: 600, color: '#1C1B22' }}>
                      <EngineIcon id={e.id} size={16} />
                      {e.name}
                    </span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#440099', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtNum(e.count)}×
                    </span>
                  </div>
                  <div style={{ height: '5px', borderRadius: '999px', backgroundColor: '#E6E5EE', overflow: 'hidden' }}>
                    <div style={{ width: `${(e.count / maxDetailEngCount) * 100}%`, height: '100%', backgroundColor: '#440099', borderRadius: '999px' }} />
                  </div>
                  {typeof e.answers === 'number' && (
                    <div style={{ fontSize: '12px', color: e.mentionedAnswers > 0 ? '#0B5E43' : '#6B6979' }}>
                      {e.mentionedAnswers > 0
                        ? `${brandLabel} genoemd in ${e.mentionedAnswers} van ${e.answers} antw.`
                        : `Niet genoemd in ${e.answers} ${e.answers === 1 ? 'antwoord' : 'antwoorden'}`}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Prompts & AI-antwoorden (placed prominently so "waar word ik genoemd" is immediately clear!) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '10px', padding: '0 2px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1C1B22' }}>
                  Prompts &amp; AI-antwoorden met deze bron ({fmtNum(activeDom.promptsTotal)})
                </h2>
                <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                  Klik bij een prompt op een AI-zoekmachine om het volledige AI-antwoord te lezen en te zien waar {brandLabel} precies wordt genoemd.
                </p>
              </div>
              {detailLoading && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12.5px', color: '#5E5C6E' }}>
                  <Loader2 size={14} className="spin" style={{ color: '#440099' }} />
                  Volledige antwoorden laden...
                </span>
              )}
            </div>

            <div style={{ ...cardStyle, overflow: 'hidden' }}>
              {allPrompts.length === 0 ? (
                <div style={{ padding: '32px', textAlign: 'center', fontSize: '13.5px', color: '#5E5C6E' }}>
                  Geen prompts gevonden voor deze bron.
                </div>
              ) : allPrompts.map((pr, pIdx) => {
                const selectedEngId = openAnswer[pr.id] || null;
                const answerList = Array.isArray(pr.answers) ? pr.answers : null;
                const activeAns = answerList && selectedEngId
                  ? answerList.find((a) => a.id === selectedEngId) || null
                  : null;
                const mentionedCount = (pr.mentionedEngines || []).length;
                const totalEngCount = (pr.engines || []).length;

                return (
                  <div
                    key={pr.id}
                    style={{
                      padding: '18px 22px',
                      borderBottom: pIdx < allPrompts.length - 1 ? '1px solid #EEEDF3' : 'none',
                      backgroundColor: activeAns ? '#FAFAFC' : '#FFFFFF',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px', flexWrap: 'wrap' }}>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '14.5px', fontWeight: 600, color: '#1C1B22', lineHeight: 1.4 }}>
                          {pr.text}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '12px' }}>
                          {pr.keyword && (
                            <span style={{ padding: '2px 9px', borderRadius: '999px', backgroundColor: '#F6F6F9', border: '1px solid #E6E5EE', color: '#5E5C6E' }}>
                              Zoekterm: {pr.keyword}
                            </span>
                          )}
                          <span style={{
                            padding: '2px 9px',
                            borderRadius: '999px',
                            backgroundColor: mentionedCount > 0 ? '#EAF6F0' : '#FEF2F2',
                            border: mentionedCount > 0 ? '1px solid #BFE3D0' : '1px solid #FECACA',
                            color: mentionedCount > 0 ? '#0B5E43' : '#B42318',
                            fontWeight: 500
                          }}>
                            {mentionedCount > 0
                              ? `${brandLabel} genoemd in ${mentionedCount} van ${totalEngCount} AI's met deze bron`
                              : `${brandLabel} niet genoemd in antwoorden met deze bron`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Clickable AI Engine answer buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {answerList ? answerList.map((ans) => {
                        const isSelected = selectedEngId === ans.id;
                        return (
                          <button
                            key={ans.id}
                            type="button"
                            onClick={() => setOpenAnswer((prev) => ({
                              ...prev,
                              [pr.id]: prev[pr.id] === ans.id ? null : ans.id
                            }))}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '7px',
                              padding: '7px 12px',
                              borderRadius: '10px',
                              border: isSelected
                                ? '1.5px solid #440099'
                                : (ans.mentioned ? '1px solid #BFE3D0' : '1px solid #E2E0EC'),
                              backgroundColor: isSelected
                                ? '#F4F1FD'
                                : (ans.mentioned ? '#EAF6F0' : '#FFFFFF'),
                              color: isSelected
                                ? '#440099'
                                : (ans.mentioned ? '#0B5E43' : '#5E5C6E'),
                              fontSize: '12.5px',
                              fontWeight: 500,
                              cursor: 'pointer'
                            }}
                          >
                            <EngineIcon id={ans.id} size={14} muted={!ans.mentioned && !isSelected} />
                            <span>{ans.name}</span>
                            <span style={{
                              fontSize: '11.5px',
                              opacity: 0.9,
                              fontWeight: ans.mentioned ? 600 : 400
                            }}>
                              · {ans.mentioned ? (ans.position ? `genoemd (#${ans.position})` : 'genoemd') : 'niet genoemd'}
                            </span>
                            {isSelected ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                          </button>
                        );
                      }) : (
                        (pr.engines || []).map((eid) => {
                          const isMent = (pr.mentionedEngines || []).includes(eid);
                          return (
                            <span
                              key={eid}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '7px',
                                padding: '7px 12px',
                                borderRadius: '10px',
                                border: isMent ? '1px solid #BFE3D0' : '1px solid #E2E0EC',
                                backgroundColor: isMent ? '#EAF6F0' : '#FFFFFF',
                                color: isMent ? '#0B5E43' : '#5E5C6E',
                                fontSize: '12.5px',
                                fontWeight: 500
                              }}
                            >
                              <EngineIcon id={eid} size={14} muted={!isMent} />
                              <span>{AI_ENGINE_META[eid]?.name || eid}</span>
                              <span style={{ fontSize: '11.5px' }}>
                                · {isMent ? 'genoemd' : 'niet genoemd'}
                              </span>
                            </span>
                          );
                        })
                      )}
                    </div>

                    {/* Expanded AI Answer Drawer */}
                    {activeAns && (
                      <div style={{
                        marginTop: '4px',
                        padding: '16px 18px',
                        borderRadius: '12px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #DCD7FA',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <EngineIcon id={activeAns.id} size={17} />
                            <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1C1B22' }}>
                              Volledig antwoord van {activeAns.name}
                            </span>
                            <span style={{
                              fontSize: '11.5px',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: activeAns.mentioned ? '#EAF6F0' : '#FEF2F2',
                              border: activeAns.mentioned ? '1px solid #BFE3D0' : '1px solid #FECACA',
                              color: activeAns.mentioned ? '#0B5E43' : '#B42318',
                              fontWeight: 500
                            }}>
                              {activeAns.mentioned
                                ? `${brandLabel} genoemd${activeAns.position ? ` op positie #${activeAns.position}` : ''}`
                                : `${brandLabel} niet genoemd`}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setOpenAnswer((prev) => ({ ...prev, [pr.id]: null }))}
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '12.5px',
                              color: '#440099',
                              fontWeight: 500,
                              cursor: 'pointer'
                            }}
                          >
                            Antwoord sluiten
                          </button>
                        </div>

                        {(activeAns.domainUrls || []).length > 0 && (
                          <div style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            backgroundColor: '#F6F6F9',
                            border: '1px solid #EEEDF3',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '5px'
                          }}>
                            <span style={{ fontSize: '11.5px', fontWeight: 600, color: '#5E5C6E' }}>
                              Geciteerde URL{activeAns.domainUrls.length > 1 ? "'s" : ''} van {activeDom.domain} in dit antwoord:
                            </span>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              {activeAns.domainUrls.map((du) => (
                                <a
                                  key={du.url}
                                  href={du.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    fontSize: '12.5px',
                                    color: '#440099',
                                    textDecoration: 'none',
                                    wordBreak: 'break-all'
                                  }}
                                >
                                  <span>{du.title ? `${du.title} — ${du.url}` : du.url}</span>
                                  <ExternalLink size={12} style={{ flexShrink: 0 }} />
                                </a>
                              ))}
                            </div>
                          </div>
                        )}

                        <div style={{
                          padding: '14px 16px',
                          borderRadius: '10px',
                          backgroundColor: '#FAFAFC',
                          border: '1px solid #EEEDF3',
                          fontSize: '13px',
                          lineHeight: 1.6,
                          color: '#2B2A33'
                        }}>
                          {activeAns.summary ? (
                            <RichAiMarkdownView
                              content={activeAns.summary}
                              targetCompany={targetCompany}
                              citations={activeAns.allCitations || []}
                            />
                          ) : (
                            <span style={{ color: '#6B6979' }}>Geen antwoordtekst beschikbaar voor deze meting.</span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Alle geciteerde pagina's op dit domein */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px', padding: '0 2px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1C1B22' }}>
                  Geciteerde pagina&apos;s op {activeDom.domain} ({fmtNum(activeDom.pagesTotal)})
                </h2>
                <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                  Alle specifieke URL&apos;s op dit domein waar AI-zoekmachines in hun antwoorden naar verwijzen.
                </p>
              </div>
              {allPages.length > 6 && (
                <div className="mobile-full-width" style={{ position: 'relative', width: '260px' }}>
                  <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#8C8A99' }} />
                  <input
                    type="text"
                    value={pageSearch}
                    onChange={(e) => setPageSearch(e.target.value)}
                    placeholder="Filter pagina's..."
                    style={{ width: '100%', height: '36px', padding: '0 12px 0 33px', borderRadius: '10px', border: '1px solid #DAD8E5', fontSize: '13px', backgroundColor: '#FFFFFF', color: '#1C1B22', outline: 'none', boxSizing: 'border-box' }}
                  />
                </div>
              )}
            </div>

            <div style={{ ...cardStyle, overflow: 'hidden' }}>
              <div style={{ overflowX: 'auto' }}>
                <div style={{ minWidth: '760px' }}>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '38px minmax(280px, 1fr) 160px 140px 96px',
                    gap: '12px',
                    alignItems: 'center',
                    padding: '11px 18px',
                    backgroundColor: '#FAFAFC',
                    borderBottom: '1px solid #E6E5EE',
                    fontSize: '12px',
                    fontWeight: 500,
                    color: '#5E5C6E'
                  }}>
                    <div>#</div>
                    <div>Pagina &amp; URL</div>
                    <div>Contenttype</div>
                    <div>Geciteerd door</div>
                    <div style={{ textAlign: 'right' }}>Keer geciteerd</div>
                  </div>

                  {visiblePages.length === 0 ? (
                    <div style={{ padding: '32px', textAlign: 'center', fontSize: '13.5px', color: '#5E5C6E' }}>
                      Geen pagina&apos;s gevonden voor deze filter.
                    </div>
                  ) : visiblePages.map((p, idx) => {
                    const ct = contentTypesMeta[p.contentType] || { label: p.contentType, color: '#9CA3AF' };
                    let pathLabel = p.url;
                    try {
                      const u = new URL(p.url);
                      pathLabel = (u.pathname === '/' ? '/' : u.pathname) + (u.search || '');
                    } catch (err) {
                      // keep full url
                    }
                    return (
                      <div
                        key={p.url}
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '38px minmax(280px, 1fr) 160px 140px 96px',
                          gap: '12px',
                          alignItems: 'center',
                          padding: '12px 18px',
                          borderBottom: idx < visiblePages.length - 1 ? '1px solid #EEEDF3' : 'none',
                          backgroundColor: '#FFFFFF'
                        }}
                      >
                        <div style={{ fontSize: '13px', color: '#6B6979', fontVariantNumeric: 'tabular-nums' }}>{idx + 1}</div>
                        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
                          <a
                            href={p.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13.5px', fontWeight: 500, color: '#1C1B22', textDecoration: 'none', minWidth: 0 }}
                          >
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {p.title || pathLabel}
                            </span>
                            <ExternalLink size={12} style={{ color: '#440099', flexShrink: 0 }} />
                          </a>
                          <span style={{ fontSize: '12px', color: '#6B6979', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {p.url}
                          </span>
                        </div>
                        <div>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '3px 9px', borderRadius: '999px', backgroundColor: '#FAFAFC', border: '1px solid #EEEDF3', fontSize: '12px', color: '#2B2A33' }}>
                            <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: ct.color }} />
                            {ct.label}
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                          {(p.engines || []).map((eid) => (
                            <span
                              key={eid}
                              title={AI_ENGINE_META[eid]?.name || eid}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                width: '22px',
                                height: '22px',
                                borderRadius: '50%',
                                backgroundColor: '#F6F6F9',
                                border: '1px solid #E6E5EE'
                              }}
                            >
                              <EngineIcon id={eid} size={13} />
                            </span>
                          ))}
                        </div>
                        <div style={{ textAlign: 'right', fontSize: '13px', fontWeight: 500, color: '#1C1B22', fontVariantNumeric: 'tabular-nums' }}>
                          {fmtNum(p.count)}×
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fade-in page-shell" style={{
      padding: '32px 36px 64px',
      backgroundColor: '#F6F6F9',
      minHeight: '100%',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      <div style={{ maxWidth: '1240px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 'clamp(22px, 4vw, 28px)', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.02em' }}>
              Source tracker
            </h1>
            <p style={{ margin: '6px 0 0 0', fontSize: '14px', color: '#5E5C6E', lineHeight: 1.45 }}>
              Welke websites en pagina&apos;s AI-assistenten als bron gebruiken voor hun antwoorden over {data?.project?.brandName || activeWorkspace}
              {summary.lastScan ? ` · laatste meting ${formatDutchDate(summary.lastScan)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!domains.length}
            style={{ ...outlineButtonStyle, cursor: domains.length ? 'pointer' : 'not-allowed', opacity: domains.length ? 1 : 0.6 }}
          >
            <Download size={14} style={{ color: '#440099' }} />
            CSV
          </button>
        </div>

        {/* Toolbar */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', position: 'relative' }}>
            <div style={{ position: 'relative' }}>
              <button type="button" onClick={() => { setShowPeriodMenu((s) => !s); setShowFilterPanel(false); }} style={outlineButtonStyle}>
                <Calendar size={14} style={{ color: '#440099' }} />
                {periodLabel}
                <ChevronDown size={14} style={{ color: '#6B6979' }} />
              </button>
              {showPeriodMenu && (
                <div style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  zIndex: 30,
                  ...cardStyle,
                  boxShadow: '0 12px 28px rgba(28, 27, 34, 0.1)',
                  padding: '6px',
                  minWidth: '240px'
                }}>
                  {PERIOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setPeriod(opt.id); setShowPeriodMenu(false); }}
                      style={{
                        width: '100%',
                        textAlign: 'left',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: period === opt.id ? '#F4F1FD' : 'transparent',
                        color: period === opt.id ? '#440099' : '#2B2A33',
                        fontSize: '13px',
                        fontWeight: period === opt.id ? 500 : 400,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between'
                      }}
                    >
                      {opt.label}
                      {period === opt.id && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => { setShowFilterPanel((s) => !s); setShowPeriodMenu(false); }}
              style={{
                ...outlineButtonStyle,
                backgroundColor: showFilterPanel || activeFilterCount > 0 ? '#F4F1FD' : '#FFFFFF',
                borderColor: showFilterPanel || activeFilterCount > 0 ? '#DCD7FA' : '#DAD8E5'
              }}
            >
              <Filter size={14} style={{ color: '#440099' }} />
              Filter
              {activeFilterCount > 0 && (
                <span style={{ fontSize: '11.5px', backgroundColor: '#440099', color: '#FFFFFF', borderRadius: '999px', padding: '0 7px', lineHeight: '18px' }}>
                  {activeFilterCount}
                </span>
              )}
            </button>

            {engineFilter.map((id) => (
              <span key={id} style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 8px 5px 10px',
                borderRadius: '999px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E6E5EE',
                fontSize: '12.5px',
                color: '#2B2A33'
              }}>
                <EngineIcon id={id} size={13} />
                {AI_ENGINE_META[id]?.name || id}
                <button type="button" onClick={() => toggleEngine(id)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#6B6979', display: 'flex' }}>
                  <X size={13} />
                </button>
              </span>
            ))}
            {keywordId && (
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 8px 5px 10px',
                borderRadius: '999px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E6E5EE',
                fontSize: '12.5px',
                color: '#2B2A33'
              }}>
                Zoekterm: {keywordsList.find((k) => String(k.id) === String(keywordId))?.text || keywordId}
                <button type="button" onClick={() => setKeywordId('')} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: '#6B6979', display: 'flex' }}>
                  <X size={13} />
                </button>
              </span>
            )}
          </div>
        </div>

        {showFilterPanel && (
          <div style={{ ...cardStyle, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#5E5C6E' }}>AI-zoekmachines</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {AI_ENGINE_ORDER.filter((id) => availableEngines.includes(id) || engineFilter.includes(id)).map((id) => {
                  const active = engineFilter.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => toggleEngine(id)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px',
                        padding: '7px 12px',
                        borderRadius: '10px',
                        border: active ? '1px solid #440099' : '1px solid #DAD8E5',
                        backgroundColor: active ? '#F4F1FD' : '#FFFFFF',
                        color: active ? '#440099' : '#2B2A33',
                        fontSize: '13px',
                        fontWeight: active ? 500 : 400,
                        cursor: 'pointer'
                      }}
                    >
                      <EngineIcon id={id} size={14} />
                      {AI_ENGINE_META[id]?.name || id}
                      {active && <Check size={13} />}
                    </button>
                  );
                })}
                {availableEngines.length === 0 && (
                  <span style={{ fontSize: '12.5px', color: '#6B6979' }}>Nog geen gemeten AI-zoekmachines.</span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'flex-end', gap: '14px', flexWrap: 'wrap' }}>
              {keywordsList.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 'min(100%, 240px)', flex: '1 1 220px' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 500, color: '#5E5C6E' }}>Zoekterm</span>
                  <select
                    value={keywordId}
                    onChange={(e) => setKeywordId(e.target.value)}
                    style={{ height: '36px', padding: '0 12px', borderRadius: '10px', border: '1px solid #DAD8E5', fontSize: '13px', backgroundColor: '#FFFFFF', color: '#1C1B22' }}
                  >
                    <option value="">Alle zoektermen</option>
                    {keywordsList.map((k) => <option key={k.id} value={k.id}>{k.text}</option>)}
                  </select>
                </div>
              )}
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => { setEngineFilter([]); setKeywordId(''); }}
                  style={{ background: 'none', border: 'none', color: '#440099', fontSize: '13px', fontWeight: 500, cursor: 'pointer', padding: '8px 0' }}
                >
                  Filters wissen
                </button>
              )}
            </div>
          </div>
        )}

        {loading && !data ? (
          <div style={{ ...cardStyle, padding: '60px 24px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', color: '#5E5C6E', fontSize: '13.5px' }}>
            <Loader2 size={18} className="spin" style={{ color: '#440099' }} />
            Bronnen worden verzameld...
          </div>
        ) : error ? (
          <div style={{ padding: '16px 20px', borderRadius: '12px', backgroundColor: '#FEF2F2', border: '1px solid #FECACA', color: '#B42318', fontSize: '13.5px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <AlertCircle size={17} />
            {error}
          </div>
        ) : totalCitations === 0 ? (
          <div style={{ ...cardStyle, padding: '48px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '12px', backgroundColor: '#F4F1FD', border: '1px solid #DCD7FA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#440099' }}>
              <Info size={20} />
            </div>
            <h3 style={{ margin: '6px 0 0 0', fontSize: '16px', fontWeight: 600, color: '#1C1B22' }}>Nog geen bronnen gevonden</h3>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#5E5C6E', maxWidth: '460px', lineHeight: 1.5 }}>
              {activeFilterCount > 0 || period !== 'all'
                ? 'Er zijn geen citaties binnen deze filters. Pas de periode of filters aan.'
                : 'Zodra de prompts van dit project gemeten zijn, verschijnen hier alle websites die de AI-zoekmachines als bron gebruiken.'}
            </p>
          </div>
        ) : (
          <>
            {/* KPI strip */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '14px', opacity: loading ? 0.6 : 1, transition: 'opacity 0.15s ease' }}>
              {[
                { label: 'Totaal citaties', value: fmtNum(summary.totalCitations), sub: `in ${fmtNum(summary.answersWithCitations)} AI-antwoorden met bronnen` },
                { label: 'Unieke domeinen', value: fmtNum(summary.uniqueDomains), sub: `${fmtNum(summary.uniquePages)} verschillende pagina's` },
                { label: 'Aandeel eigen website', value: fmtPctDecimal(summary.ownedShare), sub: `${fmtNum(summary.ownedCitations)} citaties van ${data?.project?.domain || 'jouw domein'}`, color: summary.ownedShare > 0 ? '#0B5E43' : '#B42318' },
                { label: 'Gemeten antwoorden', value: fmtNum(summary.answers), sub: `${fmtNum(summary.promptsMeasured)} prompts × gemeten AI's` }
              ].map((kpi) => (
                <div key={kpi.label} style={{ ...cardStyle, padding: '18px 20px' }}>
                  <div style={{ fontSize: '13px', color: '#5E5C6E' }}>{kpi.label}</div>
                  <div style={{ fontSize: '28px', fontWeight: 600, color: kpi.color || '#1C1B22', marginTop: '6px', lineHeight: 1.15, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                    {kpi.value}
                  </div>
                  <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>{kpi.sub}</div>
                </div>
              ))}
            </div>

            {/* Categories & Content types */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '16px', opacity: loading ? 0.6 : 1 }}>
              <div className="card" style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '6px' }}>
                  <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#1C1B22' }}>Broncategorieën</h2>
                  <span style={{ fontSize: '12.5px', color: '#6B6979' }}>op basis van citaties</span>
                </div>
                <div>
                  <span style={{ fontSize: '24px', fontWeight: 600, color: '#1C1B22', fontVariantNumeric: 'tabular-nums' }}>{fmtNum(totalCitations)}</span>
                  <span style={{ fontSize: '13px', color: '#5E5C6E', marginLeft: '6px' }}>citaties in totaal</span>
                </div>
                <div style={{ display: 'flex', height: '10px', borderRadius: '999px', overflow: 'hidden', backgroundColor: '#F0EFF5', gap: '2px' }}>
                  {categoryAgg.filter((c) => c.count > 0).map((c) => (
                    <div
                      key={c.key}
                      title={`${c.label}: ${fmtPctShort(c.pct)}`}
                      onClick={() => setCategoryFilter(categoryFilter === c.key ? 'all' : c.key)}
                      style={{ width: `${c.pct}%`, backgroundColor: c.color, cursor: 'pointer', minWidth: c.pct > 0 ? '3px' : 0 }}
                    />
                  ))}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', columnGap: '20px', rowGap: '7px' }}>
                  {categoryAgg.map((c) => {
                    const active = categoryFilter === c.key;
                    return (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => setCategoryFilter(active ? 'all' : c.key)}
                        disabled={c.count === 0}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                          background: active ? '#F4F1FD' : 'none',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '3px 6px',
                          margin: '0 -6px',
                          cursor: c.count === 0 ? 'default' : 'pointer',
                          opacity: c.count === 0 ? 0.55 : 1,
                          fontSize: '13px',
                          color: '#2B2A33',
                          textAlign: 'left'
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: c.color, flexShrink: 0 }} />
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.label}</span>
                        </span>
                        <span style={{ color: '#5E5C6E', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                          {c.count === 0 ? '0%' : fmtPctShort(c.pct)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="card" style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '6px' }}>
                  <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#1C1B22' }}>Contenttypes</h2>
                  <span style={{ fontSize: '12.5px', color: '#6B6979' }}>top {fmtNum(summary.topPagesCount)} geciteerde pagina&apos;s</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '24px', flexWrap: 'wrap', flex: 1 }}>
                  <DonutChart
                    segments={(data?.contentTypes || []).map((ct) => ({ key: ct.key, label: ct.label, value: ct.count, color: ct.color }))}
                    centerTop={fmtNum(summary.topPagesCount)}
                    centerBottom="pagina's"
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: '1 1 180px', minWidth: 0 }}>
                    {(data?.contentTypes || []).map((ct) => (
                      <div key={ct.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '13px', color: '#2B2A33' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: ct.color }} />
                          {ct.label}
                        </span>
                        <span style={{ color: '#5E5C6E', fontVariantNumeric: 'tabular-nums' }}>{fmtPctShort(ct.pct)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Origin per AI engine */}
            {(data?.engines || []).length > 0 && (
              <div style={{ ...cardStyle, padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '14px', opacity: loading ? 0.6 : 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#1C1B22' }}>Herkomst per AI-zoekmachine</h2>
                    <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                      Welke AI welke bronnen raadpleegt. Klik op een AI om alleen die bronnen te bekijken.
                    </p>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: '10px' }}>
                  {data.engines.map((eng) => {
                    const active = engineFilter.includes(eng.id);
                    return (
                      <button
                        key={eng.id}
                        type="button"
                        onClick={() => toggleEngine(eng.id)}
                        style={{
                          textAlign: 'left',
                          padding: '14px',
                          borderRadius: '10px',
                          border: active ? '1px solid #440099' : '1px solid #EEEDF3',
                          backgroundColor: active ? '#FAF9FE' : '#FFFFFF',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '13.5px', fontWeight: 600, color: '#1C1B22' }}>
                            <EngineIcon id={eng.id} size={16} />
                            {eng.name}
                          </span>
                          {active && <Check size={14} style={{ color: '#440099' }} />}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                          <span style={{ fontSize: '20px', fontWeight: 600, color: '#1C1B22', fontVariantNumeric: 'tabular-nums' }}>{fmtNum(eng.citations)}</span>
                          <span style={{ fontSize: '12px', color: '#6B6979' }}>citaties · {String(eng.avgPerAnswer).replace('.', ',')} per antwoord</span>
                        </div>
                        <div style={{ fontSize: '12px', color: '#5E5C6E' }}>
                          {fmtNum(eng.uniqueDomains)} domeinen · eigen site {fmtNum(eng.ownedCitations)}×
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', borderTop: '1px solid #EEEDF3', paddingTop: '8px' }}>
                          {eng.topDomains.map((td) => (
                            <span key={td.domain} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '12px', color: '#2B2A33' }}>
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                                <DomainFavicon domain={td.domain} size={13} />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{td.domain}</span>
                              </span>
                              <span style={{ color: '#6B6979', flexShrink: 0 }}>{td.count}×</span>
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Top cited domains table */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px', padding: '0 2px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '16px', fontWeight: 600, color: '#1C1B22' }}>Meest geciteerde domeinen</h2>
                  <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                    Websites waar AI-modellen naar verwijzen in hun antwoorden. Klik op een domein om de detailpagina met alle pagina&apos;s, prompts en AI-antwoorden te openen.
                  </p>
                </div>
                <div className="mobile-full-width" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    style={{ height: '36px', padding: '0 12px', borderRadius: '10px', border: '1px solid #DAD8E5', fontSize: '13px', backgroundColor: '#FFFFFF', color: '#1C1B22', flex: '1 1 160px' }}
                  >
                    <option value="all">Alle categorieën</option>
                    {(data?.categoriesMeta || []).map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                  </select>
                  <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px' }}>
                    <Search size={15} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#8C8A99' }} />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Zoek domeinen..."
                      style={{ width: '100%', height: '36px', padding: '0 12px 0 33px', borderRadius: '10px', border: '1px solid #DAD8E5', fontSize: '13px', backgroundColor: '#FFFFFF', color: '#1C1B22', outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
              </div>

              <div style={{ ...cardStyle, overflow: 'hidden', opacity: loading ? 0.6 : 1 }}>
                <div style={{ overflowX: 'auto' }}>
                  <div style={{ minWidth: '1000px' }}>
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: gridTemplate,
                      gap: '12px',
                      alignItems: 'center',
                      padding: '11px 18px',
                      backgroundColor: '#FAFAFC',
                      borderBottom: '1px solid #E6E5EE',
                      fontSize: '12px',
                      fontWeight: 500,
                      color: '#5E5C6E'
                    }}>
                      <div>#</div>
                      <div>Domein</div>
                      <div>Geciteerd door</div>
                      <div style={{ textAlign: 'right' }} title="In hoeveel van de unieke AI-antwoorden met deze bron jouw merk ook wordt genoemd (niet per se op deze website zelf)">Jouw merk in antwoord</div>
                      <div style={{ textAlign: 'right' }}>Keer geciteerd</div>
                      <div style={{ textAlign: 'right' }}>Aandeel</div>
                      <div style={{ textAlign: 'right' }}>Categorie</div>
                      <div />
                    </div>

                    {pagedDomains.length === 0 ? (
                      <div style={{ padding: '36px', textAlign: 'center', fontSize: '13.5px', color: '#5E5C6E' }}>
                        Geen domeinen gevonden voor deze zoekopdracht of categorie.
                      </div>
                    ) : pagedDomains.map((d, idx) => {
                      const rank = pageStart + idx + 1;
                      const cat = effectiveCategory(d);
                      const catMeta = categoriesMeta[cat] || { label: cat, color: '#9CA3AF' };
                      const isOverridden = Boolean(d.categoryOverride);

                      return (
                        <div key={d.domain} style={{ borderBottom: idx < pagedDomains.length - 1 ? '1px solid #EEEDF3' : 'none' }}>
                          <div
                            onClick={() => openDomainPage(d.domain)}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: gridTemplate,
                              gap: '12px',
                              alignItems: 'center',
                              padding: '12px 18px',
                              cursor: 'pointer',
                              backgroundColor: '#FFFFFF',
                              transition: 'background-color 0.12s ease'
                            }}
                            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FAFAFC'; }}
                            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                          >
                            <div style={{ fontSize: '13px', color: '#6B6979', fontVariantNumeric: 'tabular-nums' }}>{rank}</div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                              <DomainFavicon domain={d.domain} size={22} />
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: '13.5px', fontWeight: 500, color: '#1C1B22', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {d.title || d.domain}
                                </div>
                                <div style={{ fontSize: '12px', color: '#6B6979', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span>{d.domain}</span>
                                  {d.isOwned && (
                                    <span style={{ fontSize: '11px', padding: '0 7px', borderRadius: '999px', backgroundColor: '#EAF6F0', color: '#0B5E43', fontWeight: 500 }}>
                                      jouw site
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                              {d.engines.length === 0 ? (
                                <span style={{ fontSize: '12.5px', color: '#8C8A99' }}>—</span>
                              ) : d.engines.map((e) => (
                                <span
                                  key={e.id}
                                  title={`${e.name} (${e.count}×)`}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    width: '22px',
                                    height: '22px',
                                    borderRadius: '50%',
                                    backgroundColor: '#F6F6F9',
                                    border: '1px solid #E6E5EE'
                                  }}
                                >
                                  <EngineIcon id={e.id} size={13} />
                                </span>
                              ))}
                            </div>

                            <div
                              title={`In ${d.mentionedAnswers} van ${d.answers} AI-antwoorden met deze bron wordt ${data?.project?.brandName || 'jouw merk'} genoemd`}
                              style={{ textAlign: 'right', fontSize: '13px', fontWeight: 500, color: visibilityColor(d.visibilityPct), fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                            >
                              {d.visibilityPct}%
                              <span style={{ fontSize: '11.5px', fontWeight: 400, color: '#6B6979', marginLeft: '5px' }}>
                                ({d.mentionedAnswers}/{d.answers})
                              </span>
                            </div>
                            <div style={{ textAlign: 'right', fontSize: '13px', color: '#1C1B22', fontVariantNumeric: 'tabular-nums' }}>
                              {fmtNum(d.timesCited)}
                            </div>
                            <div style={{ textAlign: 'right', fontSize: '13px', color: '#2B2A33', fontVariantNumeric: 'tabular-nums' }}>
                              {fmtPctDecimal(d.share)}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end' }} onClick={(e) => e.stopPropagation()}>
                              {canEdit ? (
                                <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', maxWidth: '100%' }}>
                                  <span style={{ position: 'absolute', left: '10px', width: '8px', height: '8px', borderRadius: '50%', backgroundColor: catMeta.color, pointerEvents: 'none' }} />
                                  <select
                                    value={d.categoryOverride || 'auto'}
                                    disabled={savingDomain === d.domain}
                                    onChange={(e) => handleCategoryChange(d, e.target.value)}
                                    title={categoriesMeta[d.categoryAuto]?.label}
                                    style={{
                                      appearance: 'none',
                                      WebkitAppearance: 'none',
                                      MozAppearance: 'none',
                                      backgroundImage: 'none',
                                      maxWidth: '196px',
                                      height: '30px',
                                      padding: '0 26px 0 24px',
                                      borderRadius: '8px',
                                      border: isOverridden ? '1px solid #DCD7FA' : '1px solid transparent',
                                      backgroundColor: isOverridden ? '#FAF9FE' : 'transparent',
                                      fontSize: '12.5px',
                                      color: '#2B2A33',
                                      cursor: 'pointer',
                                      textOverflow: 'ellipsis'
                                    }}
                                  >
                                    <option value="auto">{`${categoriesMeta[d.categoryAuto]?.label || d.categoryAuto}`}</option>
                                    {(data?.categoriesMeta || []).map((c) => (
                                      <option key={c.key} value={c.key}>{c.label}</option>
                                    ))}
                                  </select>
                                  {savingDomain === d.domain
                                    ? <Loader2 size={13} className="spin" style={{ position: 'absolute', right: '8px', color: '#440099', pointerEvents: 'none' }} />
                                    : <ChevronDown size={13} style={{ position: 'absolute', right: '8px', color: '#6B6979', pointerEvents: 'none' }} />}
                                </div>
                              ) : (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '12.5px', color: '#2B2A33' }}>
                                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: catMeta.color }} />
                                  {catMeta.label}
                                </span>
                              )}
                            </div>

                            <div style={{ color: '#6B6979', display: 'flex', justifyContent: 'flex-end' }} title="Open detailpagina">
                              <ChevronRight size={16} />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Pagination */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 18px',
                  borderTop: '1px solid #E6E5EE',
                  backgroundColor: '#FAFAFC',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontSize: '12.5px',
                  color: '#5E5C6E'
                }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                    Rijen per pagina
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      style={{ height: '30px', padding: '0 8px', borderRadius: '8px', border: '1px solid #DAD8E5', fontSize: '12.5px', backgroundColor: '#FFFFFF' }}
                    >
                      {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {filteredDomains.length === 0 ? '0' : `${pageStart + 1}–${Math.min(pageStart + pageSize, filteredDomains.length)}`} van {fmtNum(filteredDomains.length)}
                    </span>
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      style={{ ...outlineButtonStyle, padding: '5px 10px', fontSize: '12.5px', opacity: safePage <= 1 ? 0.5 : 1, cursor: safePage <= 1 ? 'not-allowed' : 'pointer' }}
                    >
                      <ChevronLeft size={14} />
                      Vorige
                    </button>
                    <button
                      type="button"
                      disabled={safePage >= pageCount}
                      onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                      style={{ ...outlineButtonStyle, padding: '5px 10px', fontSize: '12.5px', opacity: safePage >= pageCount ? 0.5 : 1, cursor: safePage >= pageCount ? 'not-allowed' : 'pointer' }}
                    >
                      Volgende
                      <ChevronRight size={14} />
                    </button>
                  </span>
                </div>
              </div>

              <div style={{ fontSize: '12px', color: '#6B6979', padding: '2px', lineHeight: 1.5 }}>
                <strong style={{ fontWeight: 500, color: '#5E5C6E' }}>Keer geciteerd</strong> = aantal keer dat een AI-antwoord naar dit domein verwijst ·{' '}
                <strong style={{ fontWeight: 500, color: '#5E5C6E' }}>Jouw merk in antwoord</strong> = in hoeveel van de unieke AI-antwoorden met deze bron {data?.project?.brandName || 'jouw merk'} ook wordt genoemd (niet per se op de bronwebsite zelf) ·{' '}
                categorieën worden automatisch herkend{canEdit ? ' en zijn per domein aan te passen' : ''}.
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
