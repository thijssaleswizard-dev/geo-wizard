import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus, Search, X, Loader2, Trash2, Edit2, Activity, Terminal,
  Sparkles, Users, Mail, Lock, Send, Check, ArrowLeft, ArrowRight, RefreshCw, ChevronDown, HelpCircle, ExternalLink,
  Download, FileText, FileSpreadsheet
} from 'lucide-react';

const InfoTooltip = ({ title, text, extra = null, size = 13 }) => {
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
    const tooltipWidth = Math.min(276, Math.max(200, window.innerWidth - 24));
    const preferBelow = rect.top < 140;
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
        cursor: 'help'
      }}
    >
      <HelpCircle
        size={size}
        style={{
          color: coords ? '#440099' : '#8C8A99',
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
            fontWeight: 400,
            lineHeight: 1.45,
            fontSize: '12px'
          }}
        >
          {title && (
            <div style={{ fontWeight: 700, fontSize: '12px', color: '#47ca9b', marginBottom: '3px' }}>
              {title}
            </div>
          )}
          <div style={{ color: '#f1f5f9' }}>
            {text}
          </div>
          {extra && (
            <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid rgba(255, 255, 255, 0.12)', fontSize: '11.5px', color: '#cbd5e1' }}>
              {extra}
            </div>
          )}
        </div>,
        document.body
      )}
    </span>
  );
};

const MONTHS_NL_SHORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

const normalizePlanLabel = (sub) => {
  const s = String(sub || 'AI Pro').toLowerCase();
  if (s.includes('starter') || s.includes('lite')) return 'AI Starter';
  if (s.includes('enterprise') || s.includes('top')) return 'AI Enterprise';
  return 'AI Pro';
};

const formatDutchDateTime = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getDate()} ${MONTHS_NL_SHORT[d.getMonth()]} ${d.getFullYear()}`;
};

const ToggleSwitch = ({ checked, onChange, disabled = false, locked = false, title, size = 'md' }) => {
  const w = size === 'sm' ? 34 : 42;
  const h = size === 'sm' ? 19 : 24;
  const knob = size === 'sm' ? 15 : 18;
  const pad = size === 'sm' ? 2 : 3;
  const isBlocked = disabled || locked;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      aria-disabled={isBlocked}
      disabled={disabled}
      title={title}
      onClick={onChange}
      style={{
        width: `${w}px`,
        height: `${h}px`,
        borderRadius: '999px',
        border: 'none',
        padding: 0,
        backgroundColor: checked ? '#440099' : '#DAD8E5',
        position: 'relative',
        cursor: isBlocked ? 'not-allowed' : 'pointer',
        opacity: isBlocked ? 0.52 : 1,
        transition: 'background-color 0.16s ease',
        flexShrink: 0
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: `${pad}px`,
          left: checked ? `${w - knob - pad}px` : `${pad}px`,
          width: `${knob}px`,
          height: `${knob}px`,
          borderRadius: '50%',
          backgroundColor: '#FFFFFF',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.18)',
          transition: 'left 0.16s ease'
        }}
      />
    </button>
  );
};

const FaviconImage = ({ domain, fallbackLabel, fallbackBg, fallbackColor, size = 20, style = {} }) => {
  const [error, setError] = React.useState(false);
  const cleanDomain = (domain || '').toLowerCase().replace('https://', '').replace('http://', '').replace('www.', '').split('/')[0].split('?')[0].trim();
  const faviconUrl = `/favicon-proxy?domain=${encodeURIComponent(cleanDomain)}&sz=${size * 2}`;

  React.useEffect(() => {
    setError(false);
  }, [cleanDomain]);

  if (error || !cleanDomain) {
    return (
      <div style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '6px',
        backgroundColor: fallbackBg || '#f3f4f6',
        color: fallbackColor || '#4b5563',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${Math.max(10, size - 12)}px`,
        fontWeight: 800,
        fontFamily: "'Outfit', sans-serif",
        ...style
      }}>
        {fallbackLabel ? fallbackLabel.charAt(0).toUpperCase() : '?'}
      </div>
    );
  }

  return (
    <img
      src={faviconUrl}
      onError={() => setError(true)}
      alt=""
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '6px',
        objectFit: 'contain',
        ...style
      }}
    />
  );
};

export default function ClientAdmin({ currentUser, clients, onSelectClient, onUpdateClientPlan, onAddClient, onDeleteClient, onUpdateClient, onNavigateTab }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [planFilter, setPlanFilter] = useState('all');
  const [exportingFormat, setExportingFormat] = useState(null); // 'excel' | 'pdf' | null
  const [noticeBanner, setNoticeBanner] = useState(null);

  // Add Client Modal state
  const [showModal, setShowModal] = useState(false);
  const [company, setCompany] = useState('https://');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordMode, setPasswordMode] = useState('invite'); // 'invite' | 'manual' | 'none'
  const [subscription, setSubscription] = useState('AI Pro');
  const [createAutoSync, setCreateAutoSync] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1);
  const [keywordInput, setKeywordInput] = useState('');
  const [generateAiPrompts, setGenerateAiPrompts] = useState(true);
  const [customPromptsInput, setCustomPromptsInput] = useState('');
  const [customPromptsByKeyword, setCustomPromptsByKeyword] = useState({});
  const [usePerKeywordPrompts, setUsePerKeywordPrompts] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState(null);

  const handleOpenCreateModal = () => {
    setCompany('https://');
    setName('');
    setEmail('');
    setPassword('');
    setPasswordMode('invite');
    setSubscription('AI Pro');
    setCreateAutoSync(false);
    setKeywordInput('');
    setGenerateAiPrompts(true);
    setCustomPromptsInput('');
    setCustomPromptsByKeyword({});
    setUsePerKeywordPrompts(false);
    setStep(1);
    setError('');
    setLoading(false);
    setRecommending(false);
    setShowModal(true);
  };

  const handleCloseCreateModal = () => {
    setShowModal(false);
    setCompany('https://');
    setName('');
    setEmail('');
    setPassword('');
    setPasswordMode('invite');
    setSubscription('AI Pro');
    setCreateAutoSync(false);
    setKeywordInput('');
    setGenerateAiPrompts(true);
    setCustomPromptsInput('');
    setCustomPromptsByKeyword({});
    setUsePerKeywordPrompts(false);
    setStep(1);
    setError('');
    setLoading(false);
    setRecommending(false);
  };

  // Full-page Edit Client state
  const [editClient, setEditClient] = useState(null);
  const [editCompany, setEditCompany] = useState('');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editPasswordMode, setEditPasswordMode] = useState('keep'); // 'keep' | 'invite' | 'manual'
  const [editSubscription, setEditSubscription] = useState('AI Pro');
  const [editAutoSync, setEditAutoSync] = useState(false);
  const [togglingSyncId, setTogglingSyncId] = useState(null);

  const getMaxKeywordsForPlan = (sub) => {
    const s = String(sub || 'AI Pro').toLowerCase();
    if (s.includes('starter') || s.includes('lite')) return 5;
    if (s.includes('enterprise') || s.includes('top')) return 20;
    return 10;
  };

  // API Monitoring Modal state
  const [showMonitorModal, setShowMonitorModal] = useState(false);
  const [apiStatus, setApiStatus] = useState([]);
  const [apiHistory, setApiHistory] = useState([]);
  const [costSummary, setCostSummary] = useState(null);
  const [costByEngine, setCostByEngine] = useState([]);
  const [aiDriver, setAiDriver] = useState('api');
  const [dataForSeoInfo, setDataForSeoInfo] = useState(null);
  const [monitorLoading, setMonitorLoading] = useState(false);

  const fetchApiMonitorData = async () => {
    setMonitorLoading(true);
    try {
      const response = await fetch('/api/projects/api-monitor/status');
      const data = await response.json();
      if (data.success) {
        setApiStatus(data.status);
        setApiHistory(data.history);
        setCostSummary(data.costSummary || null);
        setCostByEngine(data.costByEngine || []);
        setAiDriver(data.aiDriver || 'api');
        setDataForSeoInfo(data.dataforseo || null);
      }
    } catch (err) {
      console.error('Error fetching API status monitor:', err);
    } finally {
      setMonitorLoading(false);
    }
  };

  const resetApiCircuitBreakers = async () => {
    setMonitorLoading(true);
    try {
      const response = await fetch('/api/projects/api-monitor/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }
      });
      const data = await response.json();
      if (data.success) {
        setApiStatus(data.status);
        setApiHistory(data.history);
        setCostSummary(data.costSummary || null);
        setCostByEngine(data.costByEngine || []);
        setAiDriver(data.aiDriver || 'api');
        setDataForSeoInfo(data.dataforseo || null);
      }
    } catch (err) {
      console.error('Error resetting API circuit breakers:', err);
    } finally {
      setMonitorLoading(false);
    }
  };

  const [recommending, setRecommending] = useState(false);

  const handleRecommendKeywords = async () => {
    if (!company || company === 'https://') {
      setError('Voer eerst een geldige website URL in bij stap 1.');
      return;
    }
    setRecommending(true);
    setError('');
    try {
      const response = await fetch('/api/keywords/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company: company })
      });
      const data = await response.json();
      if (data.success && data.formatted) {
        setKeywordInput(prev => {
          const trimmed = prev.trim();
          if (!trimmed) return data.formatted;
          return trimmed + ', ' + data.formatted;
        });
      } else {
        setError(data.error || 'Kon geen keywords aanbevelen.');
      }
    } catch (err) {
      console.error(err);
      setError('Fout bij verbinden met keyword recommender.');
    } finally {
      setRecommending(false);
    }
  };

  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;
    try {
      const response = await fetch(`/api/projects/${encodeURIComponent(projectToDelete)}`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (response.ok && data.success) {
        if (editClient && editClient.company.toLowerCase() === projectToDelete.toLowerCase()) {
          setEditClient(null);
          setError('');
        }
        if (onDeleteClient) {
          onDeleteClient(projectToDelete);
        }
        setProjectToDelete(null);
      } else {
        alert(data.error || 'Fout bij verwijderen van project.');
      }
    } catch (err) {
      console.error('Error deleting client:', err);
      alert('Kan geen verbinding maken met de server.');
    }
  };

  const closeEditPage = useCallback(() => {
    setEditClient(null);
    setError('');
    setLoading(false);
  }, []);

  const handleEditClientClick = (client) => {
    setEditClient(client);
    setEditCompany(client.company || '');
    setEditName(client.name || '');
    setEditEmail(client.email || '');
    setEditPassword('');
    setEditPasswordMode('keep');
    const normalizedSub = normalizePlanLabel(client.subscription);
    setEditSubscription(normalizedSub);
    setEditAutoSync(Boolean(client.auto_sync));
    setError('');
    const mc = document.querySelector('.main-content');
    if (mc) mc.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    if (!editClient) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !projectToDelete) {
        closeEditPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editClient, projectToDelete, closeEditPage]);

  const isCurrentUserAutoSyncOwner = useCallback((clientObj) => {
    if (!clientObj?.auto_sync || !currentUser) return false;
    if (currentUser.id && clientObj.auto_sync_enabled_by && Number(currentUser.id) === Number(clientObj.auto_sync_enabled_by)) {
      return true;
    }
    if (currentUser.email && clientObj.auto_sync_enabled_by_email) {
      return String(currentUser.email).toLowerCase() === String(clientObj.auto_sync_enabled_by_email).toLowerCase();
    }
    return false;
  }, [currentUser]);

  const canUserDisableAutoSync = useCallback((clientObj) => {
    if (!clientObj?.auto_sync) return true;
    const role = String(currentUser?.role || '').toLowerCase();
    if (role === 'admin') return true;
    if (role !== 'medewerker') return false;
    return isCurrentUserAutoSyncOwner(clientObj);
  }, [currentUser, isCurrentUserAutoSyncOwner]);

  const getAutoSyncLockMessage = (clientObj) => {
    const ownerLabel = clientObj?.auto_sync_enabled_by_name || 'degene die auto-sync heeft ingeschakeld';
    return `Alleen ${ownerLabel} of een beheerder kan auto-sync voor ${clientObj?.company || 'dit project'} uitschakelen.`;
  };

  const handleQuickToggleAutoSync = async (client, e) => {
    if (e) e.stopPropagation();
    if (!client?.id || togglingSyncId === client.id) return;
    if (client.auto_sync && !canUserDisableAutoSync(client)) {
      setNoticeBanner({
        type: 'warning',
        text: getAutoSyncLockMessage(client)
      });
      setTimeout(() => setNoticeBanner(null), 5000);
      return;
    }
    const nextVal = !client.auto_sync;
    setTogglingSyncId(client.id);
    try {
      const response = await fetch(`/api/projects/${client.id}/auto-sync`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          auto_sync: nextVal,
          userId: currentUser?.id,
          userEmail: currentUser?.email,
          role: currentUser?.role || 'medewerker'
        })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        setNoticeBanner({
          type: 'warning',
          text: data.error || 'Kon auto-sync niet bijwerken.'
        });
        setTimeout(() => setNoticeBanner(null), 5000);
        return;
      }
      if (onUpdateClient) {
        onUpdateClient(data.client, client.company);
      }
      if (editClient && editClient.id === client.id) {
        setEditClient((prev) => (prev ? { ...prev, ...data.client } : prev));
        setEditAutoSync(Boolean(data.client.auto_sync));
      }
      const enabledByWho = data.client?.auto_sync_enabled_by_name || currentUser?.name;
      setNoticeBanner({
        type: 'success',
        text: nextVal
          ? `Wekelijkse auto-sync ingeschakeld voor ${client.company}${enabledByWho ? ` (door ${enabledByWho})` : ''}.`
          : `Wekelijkse auto-sync uitgeschakeld voor ${client.company}.`
      });
      setTimeout(() => setNoticeBanner(null), 4500);
    } catch (err) {
      console.error('Error toggling auto-sync:', err);
      alert('Kan geen verbinding maken met de server.');
    } finally {
      setTogglingSyncId(null);
    }
  };

  const handleEditClientSubmit = async (e) => {
    e.preventDefault();
    if (!editClient) return;

    let cleanedCompany = (editCompany || '').trim();
    if (cleanedCompany.startsWith('http://') || cleanedCompany.startsWith('https://')) {
      cleanedCompany = cleanedCompany.replace('https://', '').replace('http://', '').replace('www.', '').split('/')[0];
    } else if (cleanedCompany.toLowerCase().startsWith('www.')) {
      cleanedCompany = cleanedCompany.slice(4);
    }

    if (!cleanedCompany) {
      setError('Projectnaam / domein mag niet leeg zijn.');
      return;
    }

    if (editPasswordMode === 'manual' && editPassword.length < 6) {
      setError('Het klantwachtwoord moet uit minimaal 6 tekens bestaan.');
      return;
    }

    setError('');
    setLoading(true);
    const oldCompany = editClient.company;

    try {
      const response = await fetch(`/api/projects/${editClient.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          company: cleanedCompany,
          name: editName,
          email: editEmail,
          subscription: editSubscription,
          auto_sync: editAutoSync,
          password: editPasswordMode === 'manual' ? editPassword : '',
          send_invite: editPasswordMode === 'invite',
          userId: currentUser?.id,
          userEmail: currentUser?.email,
          role: currentUser?.role || 'medewerker'
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || 'Fout bij bijwerken van project.');
        setLoading(false);
        return;
      }

      if (onUpdateClient) {
        onUpdateClient(data.client, oldCompany);
      }

      if (editPasswordMode === 'invite') {
        if (data.invite_error) {
          setNoticeBanner({ type: 'warning', text: data.invite_error });
        } else {
          setNoticeBanner({ type: 'success', text: `Project opgeslagen en uitnodigingsmail verstuurd naar ${editEmail}.` });
        }
      } else {
        setNoticeBanner({ type: 'success', text: `Wijzigingen voor ${data.client?.company || cleanedCompany} zijn opgeslagen.` });
      }
      setTimeout(() => setNoticeBanner(null), 5500);

      setLoading(false);
      setEditClient(null);
    } catch (err) {
      console.error('Error editing client:', err);
      setError('Kan geen verbinding maken met de server.');
      setLoading(false);
    }
  };

  const projectStats = useMemo(() => {
    let starter = 0;
    let pro = 0;
    let enterprise = 0;
    let totalPrompts = 0;
    let autoSyncCount = 0;

    clients.forEach((c) => {
      const plan = normalizePlanLabel(c.subscription);
      if (plan === 'AI Starter') starter += 1;
      else if (plan === 'AI Enterprise') enterprise += 1;
      else pro += 1;

      totalPrompts += Number(c.promptsCount ?? c.prompts_count ?? 0);
      if (c.auto_sync) autoSyncCount += 1;
    });

    const total = clients.length;
    const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);

    return {
      total,
      starter,
      pro,
      enterprise,
      starterPct: pct(starter),
      proPct: pct(pro),
      enterprisePct: pct(enterprise),
      totalPrompts,
      autoSyncCount,
    };
  }, [clients]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clients.filter((c) => {
      if (planFilter !== 'all' && normalizePlanLabel(c.subscription) !== planFilter) {
        return false;
      }
      if (!q) return true;
      return (c.name || '').toLowerCase().includes(q)
        || (c.company || '').toLowerCase().includes(q)
        || (c.email || '').toLowerCase().includes(q);
    });
  }, [clients, planFilter, searchQuery]);

  const handleExportOverview = async (format) => {
    if (exportingFormat) return;
    setExportingFormat(format);
    try {
      const params = new URLSearchParams();
      if (currentUser?.id) params.set('userId', String(currentUser.id));
      if (currentUser?.email) params.set('userEmail', String(currentUser.email));
      if (currentUser?.role) params.set('role', String(currentUser.role));
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (planFilter !== 'all') params.set('plan', planFilter);

      const endpoint = format === 'excel' ? '/api/projects/export/excel' : '/api/projects/export/pdf';
      const res = await fetch(`${endpoint}?${params.toString()}`);
      if (!res.ok) {
        let errMsg = `Kon ${format === 'excel' ? 'Excel' : 'PDF'}-export niet genereren.`;
        try {
          const errJson = await res.json();
          if (errJson?.error) errMsg = errJson.error;
        } catch (_) {
          // ignore non-json error response
        }
        throw new Error(errMsg);
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const ext = format === 'excel' ? 'xlsx' : 'pdf';
      const dateStamp = new Date().toISOString().slice(0, 10);
      link.href = blobUrl;
      link.setAttribute('download', `SalesWizard-GEO-Projecten-Overzicht-${dateStamp}.${ext}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error(`Fout bij ${format}-export:`, err);
      setNoticeBanner({
        type: 'warning',
        text: err.message || 'Exporteren van projectenoverzicht mislukt.'
      });
      setTimeout(() => setNoticeBanner(null), 5000);
    } finally {
      setExportingFormat(null);
    }
  };

  const handleAddClientSubmit = async (e) => {
    e.preventDefault();

    if (step === 1) {
      if (!company || !name || !email) {
        setError('Vul alstublieft Bedrijfsnaam, Klantnaam en E-mailadres in.');
        return;
      }
      if (passwordMode === 'manual' && password.length < 6) {
        setError('Kies een klantwachtwoord van minimaal 6 tekens.');
        return;
      }

      // Clean company name to domain if it is a url
      let cleanedCompany = company.trim();
      if (cleanedCompany.startsWith('http://') || cleanedCompany.startsWith('https://')) {
        cleanedCompany = cleanedCompany.replace('https://', '').replace('http://', '').replace('www.', '').split('/')[0];
      }
      setCompany(cleanedCompany);
      setError('');

      setStep(2);
      return;
    }

    const enteredKeywords = keywordInput.split(',').map(k => k.trim()).filter(Boolean);
    const maxKws = getMaxKeywordsForPlan(subscription);
    const maxPrompts = maxKws * 3;

    let customPromptsPayload = [];
    let customPromptsCount = 0;

    if (usePerKeywordPrompts && enteredKeywords.length > 0) {
      const byKw = {};
      enteredKeywords.forEach(kw => {
        const key = kw.toLowerCase();
        const lines = (customPromptsByKeyword[key] || '')
          .split(/\r?\n/)
          .map(s => s.trim())
          .filter(Boolean);
        if (lines.length > 0) {
          byKw[key] = lines;
          customPromptsCount += lines.length;
        }
      });
      customPromptsPayload = byKw;
    } else {
      const lines = customPromptsInput
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean);
      customPromptsCount = lines.length;
      customPromptsPayload = lines;
    }

    const aiPromptsCount = generateAiPrompts ? enteredKeywords.length * 3 : 0;
    const totalPromptsToCreate = aiPromptsCount + customPromptsCount;

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          company,
          name,
          email,
          password: passwordMode === 'manual' ? password : '',
          send_invite: passwordMode === 'invite',
          subscription,
          auto_sync: createAutoSync,
          keywords: keywordInput,
          generate_ai_prompts: generateAiPrompts,
          custom_prompts: customPromptsPayload,
          userId: currentUser?.id,
          userEmail: currentUser?.email,
          role: currentUser?.role || 'medewerker'
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || 'Fout bij aanmaken van klant.');
        setLoading(false);
        return;
      }

      const createdEmail = email;
      const wasInviteRequested = passwordMode === 'invite';

      setLoading(false);
      setShowModal(false);

      // Reset form
      setCompany('https://');
      setName('');
      setEmail('');
      setPassword('');
      setPasswordMode('invite');
      setSubscription('AI Pro');
      setCreateAutoSync(false);
      setKeywordInput('');
      setGenerateAiPrompts(true);
      setCustomPromptsInput('');
      setCustomPromptsByKeyword({});
      setUsePerKeywordPrompts(false);
      setStep(1);

      if (wasInviteRequested) {
        if (data.invite_error) {
          setNoticeBanner({ type: 'warning', text: data.invite_error });
        } else {
          setNoticeBanner({ type: 'success', text: `Project aangemaakt en uitnodigingsmail verstuurd naar ${createdEmail}.` });
        }
        setTimeout(() => setNoticeBanner(null), 6500);
      }

      if (onAddClient) {
        onAddClient(data.client);
      }
    } catch (err) {
      console.error('Error adding client:', err);
      setError('Kan geen verbinding maken met de server.');
      setLoading(false);
    }
  };

  return (
    <div className="fade-in page-shell" style={{
      padding: '32px 36px 64px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      minHeight: '100%',
      backgroundColor: '#F6F6F9',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      <div style={{ width: '100%', maxWidth: '860px', display: 'flex', flexDirection: 'column', gap: '22px' }}>
        {editClient ? (() => {
          const liveEditClient = clients.find((c) => c.id === editClient.id) || editClient;
          const previewDomain = (editCompany || liveEditClient.company || '').toLowerCase().includes('.')
            ? (editCompany || liveEditClient.company).toLowerCase()
            : `${(editCompany || liveEditClient.company || 'project').toLowerCase()}.nl`;
          const pCount = liveEditClient.promptsCount ?? liveEditClient.prompts_count ?? 0;
          const kwCount = liveEditClient.keywordsCount ?? liveEditClient.keywords_count ?? 0;
          const lastMeasuredLabel = formatDutchDateTime(liveEditClient.last_measured_at);
          const lastAutoLabel = formatDutchDateTime(liveEditClient.last_auto_synced_at);
          const nextAutoDate = liveEditClient.next_auto_sync_at ? new Date(liveEditClient.next_auto_sync_at) : null;
          const nextAutoIsDue = nextAutoDate && !Number.isNaN(nextAutoDate.getTime()) && nextAutoDate.getTime() <= Date.now();
          const nextAutoLabel = nextAutoIsDue
            ? 'Binnen 1 uur (eerstvolgende scheduler-run)'
            : (formatDutchDateTime(liveEditClient.next_auto_sync_at) || '7 dagen na de laatste meting');
          const editDisableLocked = Boolean(liveEditClient.auto_sync) && !canUserDisableAutoSync(liveEditClient);
          const editOwnerLabel = liveEditClient.auto_sync_enabled_by_name || 'degene die auto-sync heeft ingeschakeld';

          const inputStyle = {
            width: '100%',
            height: '40px',
            padding: '0 13px',
            borderRadius: '10px',
            border: '1px solid #DAD8E5',
            fontSize: '13.5px',
            backgroundColor: '#FFFFFF',
            color: '#1C1B22',
            outline: 'none',
            boxSizing: 'border-box'
          };

          const labelStyle = {
            display: 'block',
            fontSize: '12.5px',
            fontWeight: 500,
            color: '#2B2A33',
            marginBottom: '6px'
          };

          return (
            <>
              {/* Top navigation bar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <button
                  type="button"
                  onClick={closeEditPage}
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#2B2A33',
                    border: '1px solid #DAD8E5',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <ArrowLeft size={15} style={{ color: '#440099' }} />
                  Terug naar projecten
                </button>

                <button
                  type="button"
                  onClick={() => onSelectClient(liveEditClient.company)}
                  style={{
                    backgroundColor: '#F4F1FD',
                    color: '#440099',
                    border: '1px solid #DCD7FA',
                    borderRadius: '10px',
                    padding: '8px 14px',
                    fontSize: '13px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  Open project dashboard
                  <ArrowRight size={14} />
                </button>
              </div>

              {/* Project header card */}
              <div className="card" style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #E6E5EE',
                borderRadius: '12px',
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
                    <FaviconImage
                      domain={previewDomain}
                      fallbackLabel={editCompany || liveEditClient.company}
                      fallbackBg="#F4F1FD"
                      fallbackColor="#440099"
                      size={28}
                    />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h1 style={{ margin: 0, fontSize: 'clamp(18px, 4vw, 23px)', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.02em', wordBreak: 'break-word' }}>
                      Project bewerken — {liveEditClient.company}
                    </h1>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13.5px', color: '#5E5C6E' }}>
                      Beheer domein, klanttoegang, pakket en automatische wekelijkse metingen.
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    padding: '4px 11px',
                    borderRadius: '999px',
                    backgroundColor: '#F4F1FD',
                    color: '#440099',
                    border: '1px solid #DCD7FA'
                  }}>
                    {editSubscription}
                  </span>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    padding: '4px 11px',
                    borderRadius: '999px',
                    backgroundColor: '#F6F6F9',
                    color: '#5E5C6E',
                    border: '1px solid #E6E5EE'
                  }}>
                    {pCount} {pCount === 1 ? 'prompt' : 'prompts'}{kwCount > 0 ? ` · ${kwCount} ${kwCount === 1 ? 'zoekterm' : 'zoektermen'}` : ''}
                  </span>
                </div>
              </div>

              <form onSubmit={handleEditClientSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                {/* Card 1: Weekly Auto-Sync */}
                <div className="card" style={{
                  backgroundColor: '#FFFFFF',
                  border: editAutoSync ? '1px solid #DCD7FA' : '1px solid #E6E5EE',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', minWidth: 0 }}>
                      <div style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        backgroundColor: editAutoSync ? '#F4F1FD' : '#F6F6F9',
                        border: editAutoSync ? '1px solid #DCD7FA' : '1px solid #E6E5EE',
                        color: editAutoSync ? '#440099' : '#6B6979',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginTop: '2px'
                      }}>
                        <RefreshCw size={17} />
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '15px', fontWeight: 600, color: '#1C1B22' }}>
                            Automatische wekelijkse sync (Auto-sync)
                          </span>
                          <InfoTooltip
                            size={14}
                            title="Wekelijkse Auto-sync (1× per week)"
                            text="Scraped alle actieve prompts en niet-gearchiveerde zoektermen van dit project automatisch elke 7 dagen in alle AI-zoekmachines. De 0-meting en opgebouwde historie blijven behouden. Let op: elke automatische scan verbruikt API-tegoed."
                            extra="Alleen degene die auto-sync heeft ingeschakeld of een beheerder kan deze weer uitschakelen."
                          />
                          <span style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            backgroundColor: editAutoSync ? '#EAF6F0' : '#F6F6F9',
                            border: editAutoSync ? '1px solid #BFE3D0' : '1px solid #E6E5EE',
                            color: editAutoSync ? '#0B5E43' : '#6B6979'
                          }}>
                            {editAutoSync ? '1× per week actief' : 'Uitgeschakeld'}
                          </span>
                          {editAutoSync && (
                            <span style={{
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '2px 9px',
                              borderRadius: '999px',
                              backgroundColor: '#F4F1FD',
                              border: '1px solid #DCD7FA',
                              color: '#440099',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}>
                              {editDisableLocked && <Lock size={11} />}
                              {liveEditClient.auto_sync
                                ? `Aangezet door ${liveEditClient.auto_sync_enabled_by_name || 'onbekend'}${isCurrentUserAutoSyncOwner(liveEditClient) ? ' (jij)' : ''}`
                                : `Wordt aangezet door ${currentUser?.name || 'jou'}`}
                            </span>
                          )}
                        </div>
                        <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#5E5C6E', lineHeight: 1.5 }}>
                          Wanneer deze schakelaar aanstaat, worden alle actieve prompts en zoektermen van dit project automatisch 1× per week opnieuw gescrapet (met behoud van de 0-meting en historie).
                          {editDisableLocked ? ` Alleen ${editOwnerLabel} of een beheerder kan auto-sync voor dit project uitschakelen.` : ''}
                        </p>
                      </div>
                    </div>

                    <ToggleSwitch
                      checked={editAutoSync}
                      locked={editDisableLocked}
                      title={editDisableLocked ? getAutoSyncLockMessage(liveEditClient) : undefined}
                      onChange={() => {
                        if (editDisableLocked) {
                          setError(getAutoSyncLockMessage(liveEditClient));
                          return;
                        }
                        setEditAutoSync((v) => !v);
                      }}
                      disabled={loading}
                    />
                  </div>

                  {editAutoSync && (
                    <div style={{
                      padding: '10px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#FAF9FE',
                      border: '1px solid #EEEDF3',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '18px',
                      fontSize: '12.5px',
                      color: '#5E5C6E'
                    }}>
                      {(liveEditClient.auto_sync_enabled_by_name || (!liveEditClient.auto_sync && currentUser?.name)) && (
                        <span>
                          Aangezet door:{' '}
                          <strong style={{ color: '#1C1B22', fontWeight: 500 }}>
                            {liveEditClient.auto_sync
                              ? `${liveEditClient.auto_sync_enabled_by_name}${isCurrentUserAutoSyncOwner(liveEditClient) ? ' (jij)' : ''}`
                              : `${currentUser?.name} (na opslaan)`}
                          </strong>
                        </span>
                      )}
                      <span>
                        Laatste meting: <strong style={{ color: '#1C1B22', fontWeight: 500 }}>{lastMeasuredLabel || 'Nog geen meting'}</strong>
                      </span>
                      {lastAutoLabel && (
                        <span>
                          Laatste auto-sync: <strong style={{ color: '#1C1B22', fontWeight: 500 }}>{lastAutoLabel}</strong>
                        </span>
                      )}
                      <span>
                        Volgende automatische scan: <strong style={{ color: '#440099', fontWeight: 500 }}>{liveEditClient.auto_sync ? nextAutoLabel : '7 dagen na de laatste meting (na opslaan)'}</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Card 2: Project & Client Details */}
                <div className="card" style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6E5EE',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '18px'
                }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 600, color: '#1C1B22' }}>
                      Project- &amp; klantgegevens
                    </h2>
                    <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                      Het domein waarvoor AI-zichtbaarheid wordt gemeten en de bijbehorende contactgegevens.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '16px' }}>
                    <div>
                      <label style={labelStyle}>Projectnaam / websitedomein</label>
                      <input
                        type="text"
                        required
                        value={editCompany}
                        onChange={(e) => setEditCompany(e.target.value)}
                        placeholder="Bijv. vitagroen.nl"
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>Abonnement &amp; bundel</label>
                      <div style={{ position: 'relative' }}>
                        <select
                          value={editSubscription}
                          onChange={(e) => setEditSubscription(e.target.value)}
                          style={{
                            ...inputStyle,
                            appearance: 'none',
                            WebkitAppearance: 'none',
                            MozAppearance: 'none',
                            backgroundImage: 'none',
                            paddingRight: '34px',
                            cursor: 'pointer'
                          }}
                        >
                          <option value="AI Starter">AI Starter (15 prompts standaard)</option>
                          <option value="AI Pro">AI Pro (30 prompts standaard)</option>
                          <option value="AI Enterprise">AI Enterprise (60 prompts standaard)</option>
                        </select>
                        <ChevronDown size={15} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: '#6B6979', pointerEvents: 'none' }} />
                      </div>
                    </div>

                    <div>
                      <label style={labelStyle}>Naam contactpersoon</label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Bijv. Jan de Vries"
                        style={inputStyle}
                      />
                    </div>

                    <div>
                      <label style={labelStyle}>E-mailadres (klantlogin)</label>
                      <input
                        type="email"
                        required
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        placeholder="Bijv. jan@bedrijf.nl"
                        style={inputStyle}
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: Client Login & Password */}
                <div className="card" style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6E5EE',
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px'
                }}>
                  <div>
                    <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 600, color: '#1C1B22' }}>
                      Klantlogin &amp; wachtwoord
                    </h2>
                    <p style={{ margin: '3px 0 0 0', fontSize: '12.5px', color: '#6B6979' }}>
                      Bepaal of het huidige wachtwoord behouden blijft, of dat de klant een nieuwe uitnodiging ontvangt.
                    </p>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: '10px' }}>
                    {[
                      { id: 'keep', label: 'Ongewijzigd laten', sub: 'Huidig wachtwoord behouden' },
                      { id: 'invite', label: 'Uitnodigingsmail sturen', sub: 'Klant stelt zelf wachtwoord in' },
                      { id: 'manual', label: 'Zelf wachtwoord invullen', sub: 'Direct nieuw wachtwoord zetten' }
                    ].map((opt) => {
                      const active = editPasswordMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => { setEditPasswordMode(opt.id); if (opt.id !== 'manual') setEditPassword(''); }}
                          style={{
                            padding: '12px 14px',
                            borderRadius: '10px',
                            border: active ? '1.5px solid #440099' : '1px solid #DAD8E5',
                            backgroundColor: active ? '#FAF9FE' : '#FFFFFF',
                            textAlign: 'left',
                            cursor: 'pointer'
                          }}
                        >
                          <div style={{ fontSize: '13px', fontWeight: 600, color: active ? '#440099' : '#1C1B22', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span>{opt.label}</span>
                            {active && <Check size={14} color="#440099" />}
                          </div>
                          <div style={{ fontSize: '12px', color: '#6B6979', marginTop: '3px' }}>{opt.sub}</div>
                        </button>
                      );
                    })}
                  </div>

                  {editPasswordMode === 'invite' && (
                    <div style={{
                      padding: '11px 14px',
                      borderRadius: '10px',
                      backgroundColor: '#F4F1FD',
                      border: '1px solid #DCD7FA',
                      color: '#440099',
                      fontSize: '12.5px',
                      lineHeight: 1.45,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}>
                      <Send size={14} style={{ flexShrink: 0 }} />
                      <span>Bij opslaan ontvangt <strong>{editEmail || 'de klant'}</strong> een uitnodigingsmail om zelf een wachtwoord in te stellen.</span>
                    </div>
                  )}

                  {editPasswordMode === 'manual' && (
                    <div style={{ maxWidth: '400px' }}>
                      <label style={labelStyle}>Nieuw wachtwoord</label>
                      <input
                        type="password"
                        required
                        value={editPassword}
                        onChange={(e) => setEditPassword(e.target.value)}
                        placeholder="Kies een nieuw wachtwoord (min. 6 tekens)"
                        style={inputStyle}
                      />
                    </div>
                  )}
                </div>

                {error && (
                  <div style={{
                    padding: '12px 16px',
                    borderRadius: '10px',
                    backgroundColor: '#FEF2F2',
                    border: '1px solid #FECACA',
                    color: '#B42318',
                    fontSize: '13px',
                    fontWeight: 500
                  }}>
                    {error}
                  </div>
                )}

                {/* Bottom Action Bar */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                  paddingTop: '4px'
                }}>
                  <button
                    type="button"
                    onClick={() => setProjectToDelete(liveEditClient.company)}
                    style={{
                      backgroundColor: '#FFFFFF',
                      color: '#B42318',
                      border: '1px solid #FECACA',
                      borderRadius: '10px',
                      padding: '9px 15px',
                      fontSize: '13px',
                      fontWeight: 500,
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Trash2 size={14} />
                    Project verwijderen
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <button
                      type="button"
                      onClick={closeEditPage}
                      disabled={loading}
                      style={{
                        backgroundColor: '#FFFFFF',
                        color: '#2B2A33',
                        border: '1px solid #DAD8E5',
                        borderRadius: '10px',
                        padding: '10px 18px',
                        fontSize: '13.5px',
                        fontWeight: 500,
                        cursor: 'pointer'
                      }}
                    >
                      Annuleren
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        backgroundColor: '#440099',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '10px',
                        padding: '10px 22px',
                        fontSize: '13.5px',
                        fontWeight: 500,
                        cursor: loading ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '7px'
                      }}
                    >
                      {loading ? (
                        <>
                          <Loader2 size={15} className="spin" />
                          Opslaan...
                        </>
                      ) : (
                        'Wijzigingen opslaan'
                      )}
                    </button>
                  </div>
                </div>
              </form>
            </>
          );
        })() : (
          <>
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '14px' }}>
          <div>
            <h1 style={{
              fontSize: 'clamp(22px, 4vw, 28px)',
              fontWeight: 600,
              color: '#1C1B22',
              letterSpacing: '-0.02em',
              margin: 0
            }}>
              Projecten
            </h1>
            <p style={{ color: '#5E5C6E', fontSize: '14px', marginTop: '5px' }}>
              Beheer alle klantprojecten en domeinen in GEO Wizard.
            </p>
          </div>

          <div data-tour="projects-create-btn" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('users')}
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
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F4F1FD'; e.currentTarget.style.borderColor = '#C9C2F5'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; e.currentTarget.style.borderColor = '#DAD8E5'; }}
              >
                <Users size={15} style={{ color: '#440099' }} />
                Gebruikers
              </button>
            )}
            <button
              onClick={() => { fetchApiMonitorData(); setShowMonitorModal(true); }}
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
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F4F1FD'; e.currentTarget.style.borderColor = '#C9C2F5'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; e.currentTarget.style.borderColor = '#DAD8E5'; }}
            >
              <Activity size={15} style={{ color: '#440099' }} />
              API-status
            </button>

            <button
              onClick={handleOpenCreateModal}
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
                gap: '6px'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#36007A'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#440099'; }}
            >
              <Plus size={15} />
              Nieuw project
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {noticeBanner && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '12px',
            backgroundColor: noticeBanner.type === 'warning' ? '#FFF7E8' : '#EAF6F0',
            border: noticeBanner.type === 'warning' ? '1px solid #F1DDB3' : '1px solid #BFE3D0',
            color: noticeBanner.type === 'warning' ? '#4A3300' : '#0B5E43',
            fontSize: '13px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{noticeBanner.type === 'warning' ? '⚠ ' : '✓ '}{noticeBanner.text}</span>
            <button
              type="button"
              onClick={() => setNoticeBanner(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Project & Pakket Counts KPI Strip */}
        <div
          data-tour="projects-kpi-counts"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 185px), 1fr))',
            gap: '12px'
          }}
        >
          {[
            {
              key: 'all',
              label: 'Totaal projecten',
              count: projectStats.total,
              sub: `${projectStats.totalPrompts} ${projectStats.totalPrompts === 1 ? 'prompt' : 'prompts'} · ${projectStats.autoSyncCount} auto-sync`,
              accentColor: '#440099'
            },
            {
              key: 'AI Starter',
              label: 'AI Starter',
              count: projectStats.starter,
              sub: `15 prompts · ${projectStats.starterPct}% van totaal`,
              accentColor: '#0B5E43'
            },
            {
              key: 'AI Pro',
              label: 'AI Pro',
              count: projectStats.pro,
              sub: `30 prompts · ${projectStats.proPct}% van totaal`,
              accentColor: '#440099'
            },
            {
              key: 'AI Enterprise',
              label: 'AI Enterprise',
              count: projectStats.enterprise,
              sub: `60 prompts · ${projectStats.enterprisePct}% van totaal`,
              accentColor: '#3E008D'
            }
          ].map((item) => {
            const isActive = planFilter === item.key;
            const isFilteringSpecific = planFilter !== 'all' && isActive;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setPlanFilter((prev) => (item.key === 'all' ? 'all' : (prev === item.key ? 'all' : item.key)))}
                title={item.key === 'all'
                  ? 'Toon alle projecten'
                  : (isActive ? `Klik om filter op ${item.label} te wissen` : `Filter projecten op ${item.label}`)}
                style={{
                  backgroundColor: isFilteringSpecific ? '#FAF9FE' : '#FFFFFF',
                  border: isActive ? '1.5px solid #440099' : '1px solid #E6E5EE',
                  borderRadius: '12px',
                  padding: '15px 17px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.borderColor = '#C9C2F5';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.borderColor = '#E6E5EE';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', width: '100%' }}>
                  <span style={{ fontSize: '12.5px', fontWeight: 500, color: isActive ? '#440099' : '#5E5C6E' }}>
                    {item.label}
                  </span>
                  {isFilteringSpecific && (
                    <span style={{
                      fontSize: '10.5px',
                      fontWeight: 600,
                      padding: '1px 7px',
                      borderRadius: '999px',
                      backgroundColor: '#F4F1FD',
                      color: '#440099',
                      border: '1px solid #DCD7FA'
                    }}>
                      Filter
                    </span>
                  )}
                </div>
                <div style={{
                  fontSize: '26px',
                  fontWeight: 600,
                  color: item.key === 'all' ? item.accentColor : '#1C1B22',
                  marginTop: '6px',
                  lineHeight: 1.15,
                  letterSpacing: '-0.02em',
                  fontVariantNumeric: 'tabular-nums'
                }}>
                  {item.count}
                </div>
                <div style={{ fontSize: '11.5px', color: '#6B6979', marginTop: '4px' }}>
                  {item.sub}
                </div>
              </button>
            );
          })}
        </div>

        {/* Search & Export Toolbar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 260px', minWidth: 0 }}>
            <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#8C8A99' }} />
            <input
              type="text"
              placeholder="Filter projecten op domein, contactpersoon of e-mail..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: searchQuery ? '10px 36px 10px 40px' : '10px 16px 10px 40px',
                borderRadius: '10px',
                border: '1px solid #DAD8E5',
                fontSize: '13.5px',
                backgroundColor: '#FFFFFF',
                color: '#1C1B22',
                outline: 'none',
                transition: 'border-color 0.15s ease'
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title="Zoekopdracht wissen"
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#8C8A99',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2px'
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleExportOverview('excel')}
              disabled={Boolean(exportingFormat) || filteredClients.length === 0}
              title="Download projectenoverzicht als Excel-bestand (.xlsx)"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#2B2A33',
                border: '1px solid #DAD8E5',
                borderRadius: '10px',
                padding: '9.5px 14px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: (exportingFormat || filteredClients.length === 0) ? 'not-allowed' : 'pointer',
                opacity: filteredClients.length === 0 ? 0.55 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onMouseEnter={(e) => {
                if (!exportingFormat && filteredClients.length > 0) {
                  e.currentTarget.style.backgroundColor = '#EAF6F0';
                  e.currentTarget.style.borderColor = '#BFE3D0';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFFFF';
                e.currentTarget.style.borderColor = '#DAD8E5';
              }}
            >
              {exportingFormat === 'excel' ? (
                <Loader2 size={15} className="spin" style={{ color: '#12805C' }} />
              ) : (
                <FileSpreadsheet size={15} style={{ color: '#12805C' }} />
              )}
              <span>Excel</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportOverview('pdf')}
              disabled={Boolean(exportingFormat) || filteredClients.length === 0}
              title="Download projectenoverzicht als PDF-rapport"
              style={{
                backgroundColor: '#FFFFFF',
                color: '#2B2A33',
                border: '1px solid #DAD8E5',
                borderRadius: '10px',
                padding: '9.5px 14px',
                fontSize: '13px',
                fontWeight: 500,
                cursor: (exportingFormat || filteredClients.length === 0) ? 'not-allowed' : 'pointer',
                opacity: filteredClients.length === 0 ? 0.55 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onMouseEnter={(e) => {
                if (!exportingFormat && filteredClients.length > 0) {
                  e.currentTarget.style.backgroundColor = '#F4F1FD';
                  e.currentTarget.style.borderColor = '#C9C2F5';
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = '#FFFFFF';
                e.currentTarget.style.borderColor = '#DAD8E5';
              }}
            >
              {exportingFormat === 'pdf' ? (
                <Loader2 size={15} className="spin" style={{ color: '#440099' }} />
              ) : (
                <FileText size={15} style={{ color: '#440099' }} />
              )}
              <span>PDF</span>
            </button>
          </div>
        </div>

        {(planFilter !== 'all' || searchQuery.trim() !== '') && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            fontSize: '12.5px',
            color: '#5E5C6E',
            padding: '0 2px',
            marginTop: '-10px'
          }}>
            <span>
              <strong style={{ color: '#1C1B22', fontWeight: 600 }}>{filteredClients.length}</strong> van {projectStats.total} {projectStats.total === 1 ? 'project' : 'projecten'} getoond
              {planFilter !== 'all' ? ` · Pakket: ${planFilter}` : ''}
            </span>
            <button
              type="button"
              onClick={() => { setPlanFilter('all'); setSearchQuery(''); }}
              style={{
                background: 'none',
                border: 'none',
                color: '#440099',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
                padding: 0
              }}
            >
              Filters wissen
            </button>
          </div>
        )}

        {/* Project Cards List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {filteredClients.length === 0 ? (
            <div style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid #E6E5EE',
              borderRadius: '12px',
              padding: '36px 24px',
              textAlign: 'center',
              color: '#5E5C6E',
              fontSize: '13.5px'
            }}>
              {clients.length === 0
                ? 'Er zijn nog geen projecten aangemaakt.'
                : 'Geen projecten gevonden die voldoen aan de huidige zoekopdracht of pakketfilter.'}
            </div>
          ) : filteredClients.map((client) => {
            const domain = client.company.toLowerCase().includes('.')
              ? client.company.toLowerCase()
              : `${client.company.toLowerCase()}.nl`;

            const logoColor = { bg: '#F4F1FD', text: '#440099' };

            return (
              <div
                key={client.id || client.company}
                onClick={() => onSelectClient(client.company)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6E5EE',
                  borderRadius: '12px',
                  padding: '15px 20px',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease, background-color 0.15s ease'
                }}
                className="project-card"
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#C9C2F5';
                  e.currentTarget.style.backgroundColor = '#FAFAFC';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#E6E5EE';
                  e.currentTarget.style.backgroundColor = '#FFFFFF';
                }}
              >
                {/* Left Side: Logo & Info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <FaviconImage
                    domain={client.company}
                    fallbackLabel={client.company}
                    fallbackBg={logoColor.bg}
                    fallbackColor={logoColor.text}
                    size={38}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '14.5px', fontWeight: 600, color: '#1C1B22' }}>
                      {client.company}
                    </span>
                    <a
                      href={`https://${domain}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title={`Open https://${domain} in een nieuw tabblad`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        alignSelf: 'flex-start',
                        fontSize: '12.5px',
                        color: '#440099',
                        fontWeight: 500,
                        textDecoration: 'none',
                        padding: '1px 0'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.textDecoration = 'underline'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.textDecoration = 'none'; }}
                    >
                      <span>https://{domain}</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>

                {/* Right Side: Keywords Count & Actions OR Clean Loader */}
                {client.setup_status === 'processing' ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 14px',
                    backgroundColor: '#F4F1FD',
                    border: '1px solid #DCD7FA',
                    borderRadius: '999px'
                  }}>
                    <Loader2 size={13} className="spin" style={{ color: '#440099' }} />
                    <span style={{ fontSize: '12px', fontWeight: 500, color: '#440099' }}>
                      Prompts opzetten…
                    </span>
                  </div>
                ) : (
                  <div className="project-card-actions" style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {(() => {
                      const disableLocked = Boolean(client.auto_sync) && !canUserDisableAutoSync(client);
                      const isSelfOwner = isCurrentUserAutoSyncOwner(client);
                      const ownerName = client.auto_sync_enabled_by_name;
                      const ownerLabel = ownerName || 'een andere medewerker';
                      return (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          title={client.auto_sync && ownerName
                            ? `Auto-sync aangezet door ${ownerName}${client.auto_sync_enabled_by_email ? ` (${client.auto_sync_enabled_by_email})` : ''}`
                            : undefined}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            backgroundColor: client.auto_sync ? '#FAF9FE' : '#F6F6F9',
                            border: client.auto_sync ? '1px solid #DCD7FA' : '1px solid #E6E5EE',
                            maxWidth: '100%'
                          }}
                        >
                          <span style={{
                            fontSize: '11.5px',
                            fontWeight: client.auto_sync ? 600 : 500,
                            color: client.auto_sync ? '#440099' : '#6B6979',
                            userSelect: 'none',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            minWidth: 0
                          }}>
                            {disableLocked && <Lock size={11} style={{ color: '#440099', flexShrink: 0 }} />}
                            <span style={{ flexShrink: 0 }}>Auto-sync</span>
                            {client.auto_sync && ownerName && (
                              <span style={{
                                fontWeight: 400,
                                color: '#5E5C6E',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                                maxWidth: '165px'
                              }}>
                                · door {ownerName}{isSelfOwner ? ' (jij)' : ''}
                              </span>
                            )}
                          </span>
                          <InfoTooltip
                            size={12.5}
                            title="Wekelijkse Auto-sync (1× per week)"
                            text="Wanneer ingeschakeld worden alle actieve prompts en zoektermen van dit project automatisch 1× per week (elke 7 dagen) opnieuw gescrapet, met behoud van de 0-meting en historie. Uitschakelen kan alleen door degene die auto-sync heeft aangezet of een beheerder."
                            extra={client.auto_sync
                              ? `Status: Actief${client.auto_sync_enabled_by_name ? ` (aangezet door ${client.auto_sync_enabled_by_name})` : ''} · Volgende scan: ${(() => {
                                const nd = client.next_auto_sync_at ? new Date(client.next_auto_sync_at) : null;
                                if (nd && !Number.isNaN(nd.getTime()) && nd.getTime() <= Date.now()) return 'binnen 1 uur';
                                return formatDutchDateTime(client.next_auto_sync_at) || '7 dagen na laatste meting';
                              })()}${disableLocked ? ` · Alleen ${ownerLabel} of een beheerder kan dit uitzetten.` : ''}`
                              : 'Status: Uitgeschakeld (alleen handmatig meten)'}
                          />
                          <ToggleSwitch
                            size="sm"
                            checked={Boolean(client.auto_sync)}
                            disabled={togglingSyncId === client.id}
                            locked={disableLocked}
                            title={disableLocked ? getAutoSyncLockMessage(client) : undefined}
                            onChange={(e) => handleQuickToggleAutoSync(client, e)}
                          />
                        </div>
                      );
                    })()}
                    <span style={{
                      fontSize: '11.5px',
                      fontWeight: 500,
                      padding: '3px 10px',
                      borderRadius: '999px',
                      backgroundColor: '#F6F6F9',
                      color: '#5E5C6E',
                      border: '1px solid #E6E5EE'
                    }}>
                      {normalizePlanLabel(client.subscription)}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33', fontVariantNumeric: 'tabular-nums' }}>
                      {(() => {
                        const pCount = client.promptsCount ?? client.prompts_count ?? 0;
                        return `${pCount} ${pCount === 1 ? 'prompt' : 'prompts'}`;
                      })()}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleEditClientClick(client); }}
                      title="Bewerk project"
                      style={{
                        padding: '7px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#6B6979',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#440099'; e.currentTarget.style.backgroundColor = '#F4F1FD'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#6B6979'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Edit2 size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setProjectToDelete(client.company); }}
                      title="Verwijder project"
                      style={{
                        padding: '7px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#8C8A99',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#B42318'; e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#8C8A99'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
          </>
        )}

      </div>

      {typeof document !== 'undefined' && createPortal(
        <>
      {/* Add Client Modal */}
      {showModal && (
        <div className="modal-overlay-responsive" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '20px'
        }}>
          <div className="card fade-in modal-card-responsive" style={{
            width: '100%',
            maxWidth: '480px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px',
            position: 'relative'
          }}>
            <button
              onClick={handleCloseCreateModal}
              style={{
                position: 'absolute',
                right: '20px',
                top: '20px',
                background: 'none',
                border: 'none',
                color: 'var(--text-secondary)',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>

            {step === 1 ? (
              <>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
                    Nieuwe Klant Workspace Toevoegen
                  </h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Maak een nieuw klantproject aan in de database.
                  </p>
                </div>

                {error && (
                  <div style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: 'var(--border-radius-sm)',
                    padding: '10px 14px',
                    color: '#ef4444',
                    fontSize: '12px'
                  }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleAddClientSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Website URL (met https://) *
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', position: 'relative' }}>
                      <div style={{ flex: 1 }}>
                        <input
                          type="text"
                          placeholder="bijv. https://dehoutbouwers.nl"
                          value={company}
                          onChange={(e) => setCompany(e.target.value)}
                          disabled={loading}
                          required
                          style={{ width: '100%' }}
                        />
                      </div>
                      {company && company.length > 8 && (
                        <div style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '8px',
                          backgroundColor: '#f3f4f6',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          border: '1px solid #e5e7eb',
                          flexShrink: 0
                        }}>
                          <FaviconImage
                            domain={company}
                            fallbackLabel={company}
                            fallbackBg="#f3f4f6"
                            fallbackColor="#9ca3af"
                            size={24}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Klant Contactnaam *
                    </label>
                    <input
                      type="text"
                      placeholder="bijv. Mark de Boer"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={loading}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      E-mailadres *
                    </label>
                    <input
                      type="email"
                      placeholder="mark@dehoutbouwers.nl"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={loading}
                      required
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Klantaccount &amp; Wachtwoord
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '6px' }}>
                      {[
                        { id: 'invite', label: 'Uitnodigingsmail', sub: 'Zelf instellen' },
                        { id: 'manual', label: 'Zelf invullen', sub: 'Kies wachtwoord' },
                        { id: 'none', label: 'Geen login', sub: 'Alleen project' }
                      ].map(opt => {
                        const active = passwordMode === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={loading}
                            onClick={() => { setPasswordMode(opt.id); if (opt.id !== 'manual') setPassword(''); }}
                            style={{
                              padding: '8px 9px',
                              borderRadius: '8px',
                              border: active ? '1.5px solid #440099' : '1px solid #e2e8f0',
                              backgroundColor: active ? '#faf5ff' : '#ffffff',
                              textAlign: 'left',
                              cursor: 'pointer'
                            }}
                          >
                            <div style={{ fontSize: '11.5px', fontWeight: 700, color: active ? '#440099' : '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span>{opt.label}</span>
                              {active && <Check size={12} color="#440099" />}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b', marginTop: '1px' }}>{opt.sub}</div>
                          </button>
                        );
                      })}
                    </div>

                    {passwordMode === 'invite' && (
                      <div style={{
                        padding: '8px 10px',
                        borderRadius: '8px',
                        backgroundColor: '#faf5ff',
                        border: '1px solid #e9d5ff',
                        color: '#581c87',
                        fontSize: '11px',
                        lineHeight: 1.4,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px'
                      }}>
                        <Send size={13} style={{ color: '#440099', flexShrink: 0, marginTop: '1px' }} />
                        <span>De klant ontvangt na aanmaken een uitnodigingsmail om zelf het wachtwoord in te stellen.</span>
                      </div>
                    )}

                    {passwordMode === 'manual' && (
                      <input
                        type="password"
                        placeholder="Kies een wachtwoord (minimaal 6 tekens)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                        required
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)' }}>
                      Actief GEO Abonnement
                    </label>
                    <select
                      value={subscription}
                      onChange={(e) => setSubscription(e.target.value)}
                      disabled={loading}
                    >
                      <option value="AI Starter">AI Starter — 15 prompts inbegrepen (€195/mnd)</option>
                      <option value="AI Pro">AI Pro — 30 prompts inbegrepen (€350/mnd)</option>
                      <option value="AI Enterprise">AI Enterprise — 60 prompts inbegrepen (€700/mnd)</option>
                    </select>
                  </div>

                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    backgroundColor: createAutoSync ? '#FAF9FE' : '#F8FAFC',
                    border: createAutoSync ? '1px solid #DCD7FA' : '1px solid #E2E8F0'
                  }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: '#1C1B22', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        Wekelijkse auto-sync (1× per week)
                        <InfoTooltip
                          size={13}
                          title="Wekelijkse Auto-sync (1× per week)"
                          text="Scraped alle actieve prompts en zoektermen van dit project automatisch elke 7 dagen in alle AI-zoekmachines (0-meting en historie blijven behouden)."
                        />
                      </span>
                      <span style={{ fontSize: '11px', color: '#64748B' }}>
                        Scraped dit project automatisch elke 7 dagen.
                      </span>
                    </div>
                    <ToggleSwitch
                      size="sm"
                      checked={createAutoSync}
                      disabled={loading}
                      onChange={() => setCreateAutoSync((v) => !v)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginTop: '12px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={handleCloseCreateModal}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 'var(--border-radius-sm)',
                        border: '1px solid var(--border-medium)',
                        backgroundColor: 'transparent',
                        color: 'var(--text-primary)',
                        fontWeight: 600,
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      Annuleren
                    </button>
                    <button
                      type="submit"
                      style={{
                        padding: '10px 20px',
                        borderRadius: 'var(--border-radius-sm)',
                        backgroundColor: 'var(--brand-primary)',
                        color: 'white',
                        fontWeight: 700,
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      Volgende: Prompts
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
                    Prompts & Zoektermen Instellen
                  </h3>
                  <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Geef direct uw eigen prompts op. Zoektermen (keywords) zijn niet verplicht.
                  </p>
                </div>

                {error && (
                  <div style={{
                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    borderRadius: 'var(--border-radius-sm)',
                    padding: '10px 14px',
                    color: '#ef4444',
                    fontSize: '12px'
                  }}>
                    {error}
                  </div>
                )}

                <form onSubmit={handleAddClientSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* 1. Primary: Direct Prompts Input */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    padding: '14px',
                    borderRadius: '10px',
                    backgroundColor: '#ffffff',
                    border: '1px solid #d8b4fe'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                      <label style={{ fontSize: '12px', fontWeight: 800, color: '#111827' }}>
                        Prompts opgeven (1 prompt per regel)
                      </label>
                      {keywordInput.split(',').map(k => k.trim()).filter(Boolean).length > 1 && (
                        <button
                          type="button"
                          onClick={() => setUsePerKeywordPrompts(!usePerKeywordPrompts)}
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            color: '#440099',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            padding: 0
                          }}
                        >
                          {usePerKeywordPrompts ? 'Algemene lijst gebruiken' : 'Per zoekterm opgeven'}
                        </button>
                      )}
                    </div>

                    {usePerKeywordPrompts && keywordInput.split(',').map(k => k.trim()).filter(Boolean).length > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', maxHeight: '190px', overflowY: 'auto', paddingRight: '4px' }}>
                        {keywordInput.split(',').map(k => k.trim()).filter(Boolean).map((kw, idx) => {
                          const kwKey = kw.toLowerCase();
                          return (
                            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                              <span style={{ fontSize: '11px', fontWeight: 700, color: '#374151' }}>
                                Zoekterm: <span style={{ color: '#440099' }}>{kw}</span>
                              </span>
                              <textarea
                                rows={2}
                                placeholder={`Typ eigen prompt(s) voor "${kw}" (1 per regel)...`}
                                value={customPromptsByKeyword[kwKey] || ''}
                                onChange={(e) => setCustomPromptsByKeyword(prev => ({ ...prev, [kwKey]: e.target.value }))}
                                disabled={loading}
                                style={{
                                  width: '100%',
                                  padding: '8px 10px',
                                  borderRadius: '6px',
                                  border: '1px solid #d1d5db',
                                  fontSize: '12px'
                                }}
                              />
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={4}
                        placeholder={"bijv. Welke partij raden jullie aan voor deze dienst of dit product?\nWat zijn de ervaringen en kosten bij een specialist in de regio?"}
                        value={customPromptsInput}
                        onChange={(e) => setCustomPromptsInput(e.target.value)}
                        disabled={loading}
                        style={{
                          width: '100%',
                          padding: '10px',
                          borderRadius: 'var(--border-radius-sm)',
                          border: '1px solid var(--border-medium)',
                          backgroundColor: 'var(--bg-card)',
                          color: 'var(--text-primary)',
                          fontSize: '12px'
                        }}
                      />
                    )}
                    <span style={{ fontSize: '10px', color: '#6b7280' }}>
                      U kunt hier direct alle prompts plakken of ze later in het project toevoegen en bewerken.
                    </span>
                  </div>

                  {/* 2. Optional: Keywords & AI Prompt Generation */}
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                    padding: '12px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ fontSize: '11px', fontWeight: 700, color: '#475569' }}>
                        Optioneel: Zoektermen / Keywords (komma-gescheiden, niet verplicht)
                      </label>
                      <button
                        type="button"
                        onClick={handleRecommendKeywords}
                        disabled={recommending}
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#440099',
                          backgroundColor: '#f3e8ff',
                          border: '1px solid #d8b4fe',
                          borderRadius: '16px',
                          padding: '2px 10px',
                          cursor: recommending ? 'not-allowed' : 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {recommending ? (
                          <>
                            <Loader2 size={10} className="spin" />
                            Aanbevelen...
                          </>
                        ) : (
                          <>
                            <Sparkles size={10} />
                            Recommend keywords
                          </>
                        )}
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Optioneel: laat leeg om alleen met bovenstaande prompts te werken..."
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      disabled={loading}
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: 'var(--border-radius-sm)',
                        border: '1px solid var(--border-medium)',
                        backgroundColor: '#ffffff',
                        color: 'var(--text-primary)',
                        fontSize: '12px'
                      }}
                    />

                    <label style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      cursor: 'pointer',
                      gap: '10px',
                      margin: '4px 0 0 0'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          type="checkbox"
                          checked={generateAiPrompts}
                          onChange={(e) => setGenerateAiPrompts(e.target.checked)}
                          disabled={loading}
                          style={{ width: '15px', height: '15px', accentColor: '#440099', cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '11px', fontWeight: 700, color: '#334155' }}>
                          Automatisch 3 AI-prompts per ingevulde zoekterm genereren
                        </span>
                      </div>
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '10px',
                        backgroundColor: generateAiPrompts ? '#440099' : '#e2e8f0',
                        color: generateAiPrompts ? '#ffffff' : '#475569'
                      }}>
                        {generateAiPrompts ? 'AAN' : 'UIT'}
                      </span>
                    </label>
                  </div>

                  {/* 3. Unlimited Prompts & Extra Cost Notice */}
                  {(() => {
                    const enteredKws = keywordInput.split(',').map(k => k.trim()).filter(Boolean);
                    const maxKws = getMaxKeywordsForPlan(subscription);
                    const includedPrompts = maxKws * 3;
                    let customCount = 0;
                    if (usePerKeywordPrompts && enteredKws.length > 0) {
                      enteredKws.forEach(kw => {
                        customCount += (customPromptsByKeyword[kw.toLowerCase()] || '')
                          .split(/\r?\n/)
                          .map(s => s.trim())
                          .filter(Boolean).length;
                      });
                    } else {
                      customCount = customPromptsInput.split(/\r?\n/).map(s => s.trim()).filter(Boolean).length;
                    }
                    const aiPromptsCount = generateAiPrompts ? enteredKws.length * 3 : 0;
                    const totalPromptsCount = aiPromptsCount + customCount;
                    const extraPrompts = Math.max(0, totalPromptsCount - includedPrompts);
                    return (
                      <div style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        backgroundColor: extraPrompts > 0 ? '#fffbeb' : '#faf5ff',
                        border: `1px solid ${extraPrompts > 0 ? '#fde68a' : '#e9d5ff'}`,
                        fontSize: '11px',
                        color: extraPrompts > 0 ? '#92400e' : '#581c87',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
                          <span>Pakket: {subscription} ({includedPrompts} prompts standaard)</span>
                          <span>Totaal nu: {totalPromptsCount} prompt(s){extraPrompts > 0 ? ` (+${extraPrompts} extra)` : ''}</span>
                        </div>
                        <span style={{ fontSize: '10.5px', lineHeight: 1.4, fontWeight: 500 }}>
                          Let op: er geldt geen limiet op het aantal prompts. Het toevoegen van extra prompts brengt wel extra API-/scankosten met zich mee.
                        </span>
                      </div>
                    );
                  })()}

                  <div style={{ display: 'flex', gap: '12px', marginTop: '12px', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      disabled={loading}
                      style={{
                        padding: '10px 16px',
                        borderRadius: 'var(--border-radius-sm)',
                        border: '1px solid var(--border-medium)',
                        backgroundColor: 'transparent',
                        color: 'var(--text-primary)',
                        fontWeight: 600,
                        fontSize: '12px',
                        cursor: 'pointer'
                      }}
                    >
                      Vorige
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      style={{
                        padding: '10px 20px',
                        borderRadius: 'var(--border-radius-sm)',
                        backgroundColor: 'var(--brand-primary)',
                        color: 'white',
                        fontWeight: 700,
                        fontSize: '12px',
                        cursor: loading ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      {loading ? (
                        <>
                          <Loader2 size={14} className="spin" />
                          Project Aanmaken...
                        </>
                      ) : (
                        'Project Aanmaken'
                      )}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* Delete Project Confirmation Modal */}
      {projectToDelete && (
        <div className="modal-overlay-responsive" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1100,
          padding: '20px'
        }}>
          <div className="card fade-in modal-card-responsive" style={{
            width: '100%',
            maxWidth: '440px',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '16px'
          }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '50%',
              backgroundColor: '#fee2e2',
              color: '#ef4444',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Trash2 size={24} />
            </div>

            <div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#111827', fontFamily: "'Outfit', sans-serif" }}>
                Project Verwijderen?
              </h3>
              <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '8px', lineHeight: '1.5' }}>
                Weet u zeker dat u het project <strong>{projectToDelete}</strong> en alle bijbehorende keywords en prompts wilt verwijderen? Dit kan niet ongedaan worden gemaakt.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px', width: '100%', marginTop: '8px' }}>
              <button
                type="button"
                onClick={() => setProjectToDelete(null)}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: '30px',
                  border: '1px solid #d1d5db',
                  backgroundColor: '#ffffff',
                  color: '#374151',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Annuleren
              </button>
              <button
                type="button"
                onClick={confirmDeleteProject}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: '30px',
                  border: 'none',
                  backgroundColor: '#ef4444',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Ja, verwijder
              </button>
            </div>
          </div>
        </div>
      )}
      {/* API Monitoring Modal */}
      {showMonitorModal && (
        <div className="modal-overlay-responsive" style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          backdropFilter: 'blur(6px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div className="card fade-in modal-card-responsive" style={{
            width: '100%',
            maxWidth: '720px',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            position: 'relative',
            maxHeight: '85vh',
            display: 'flex',
            flexDirection: 'column',
            gap: '20px'
          }}>
            <button
              onClick={() => setShowMonitorModal(false)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                border: 'none',
                backgroundColor: 'transparent',
                color: '#9ca3af',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={20} />
            </button>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingRight: '28px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#111827', fontFamily: "'Outfit', sans-serif", display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                  <Activity size={20} className="animate-pulse" style={{ color: 'var(--brand-primary)' }} />
                  API Status & Engine Monitor
                </h3>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '4px 10px',
                  borderRadius: '14px',
                  backgroundColor: aiDriver === 'dataforseo' ? '#ecfdf5' : '#f3f4f6',
                  color: aiDriver === 'dataforseo' ? '#047857' : '#4b5563',
                  border: aiDriver === 'dataforseo' ? '1px solid #a7f3d0' : '1px solid #e5e7eb'
                }}>
                  {aiDriver === 'dataforseo'
                    ? `Web-Client modus (DataForSEO)${dataForSeoInfo?.balanceEur != null ? ` · Saldo €${Number(dataForSeoInfo.balanceEur).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : ''}`
                    : 'Directe LLM API modus'}
                </span>
              </div>
              <p style={{ fontSize: '13px', color: '#6b7280', marginTop: '4px' }}>
                {aiDriver === 'dataforseo'
                  ? 'Scans draaien live via de echte web-clients (ChatGPT Web, Gemini Web, Google.nl AI Overviews & AI Mode, Perplexity & Claude).'
                  : 'Bekijk de live verbindingsstatus en logboeken van de aangesloten LLM engines.'}
              </p>
              {aiDriver === 'dataforseo' && dataForSeoInfo?.error && (
                <div style={{ marginTop: '8px', padding: '8px 12px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '12px', fontWeight: 600 }}>
                  DataForSEO melding: {dataForSeoInfo.error}
                </div>
              )}
            </div>

            {/* Quick LLM Cost Summary Banner */}
            {costSummary && (
              <div style={{
                backgroundColor: '#faf5ff',
                border: '1px solid #f3e8ff',
                borderRadius: '12px',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                  {dataForSeoInfo?.balanceEur != null && (
                    <>
                      <div>
                        <span style={{ fontSize: '11px', color: '#047857', display: 'block', fontWeight: 700 }}>DataForSEO Saldo</span>
                        <span style={{ fontSize: '18px', fontWeight: 800, color: '#065f46', fontFamily: "'Outfit', sans-serif" }}>
                          € {Number(dataForSeoInfo.balanceEur).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div style={{ width: '1px', height: '28px', backgroundColor: '#e5e7eb' }} />
                    </>
                  )}
                  <div>
                    <span style={{ fontSize: '11px', color: '#6b7280', display: 'block', fontWeight: 600 }}>Verbruikt (DataForSEO)</span>
                    <span style={{ fontSize: '18px', fontWeight: 800, color: '#111827', fontFamily: "'Outfit', sans-serif" }}>
                      € {Number(costSummary.totalCostEur || 0).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  <div style={{ width: '1px', height: '28px', backgroundColor: '#e5e7eb' }} />
                  <div>
                    <span style={{ fontSize: '11px', color: '#6b7280', display: 'block', fontWeight: 600 }}>API Aanroepen</span>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: '#4b5563' }}>
                      {costSummary.totalRequests || 0}
                    </span>
                  </div>
                </div>

                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowMonitorModal(false);
                      onNavigateTab('llm_costs');
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--brand-primary)',
                      color: 'white',
                      fontSize: '12px',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    Kosten Dashboard →
                  </button>
                )}
              </div>
            )}

            {/* Engine Status Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '12px',
              borderBottom: '1px solid #e5e7eb',
              paddingBottom: '20px'
            }}>
              {apiStatus.map(eng => {
                let badgeBg = '#f3f4f6';
                let badgeColor = '#4b5563';
                let label = 'Niet gebruikt';

                if (eng.status === 'NOT_CONFIGURED') {
                  badgeBg = '#fee2e2';
                  badgeColor = '#ef4444';
                  label = 'Geen sleutel';
                } else if (eng.status === 'ACTIVE') {
                  badgeBg = '#dcfce7';
                  badgeColor = '#22c55e';
                  label = 'Actief';
                } else if (eng.status === 'ERROR') {
                  badgeBg = '#fee2e2';
                  badgeColor = '#dc2626';
                  label = 'API Fout';
                } else if (eng.status === 'DEGRADED') {
                  badgeBg = '#fef9c3';
                  badgeColor = '#ca8a04';
                  label = 'Degraded / Error';
                } else if (eng.status === 'FALLBACK') {
                  badgeBg = '#fef3c7';
                  badgeColor = '#b45309';
                  label = 'Fallback actief';
                }

                return (
                  <div key={eng.engine} style={{
                    border: '1px solid #e5e7eb',
                    borderRadius: '8px',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    backgroundColor: '#fafafa'
                  }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#374151' }}>
                      {eng.engine === 'copilot' ? 'Copilot (MS)' : eng.name.split(' (')[0]}
                    </span>
                    {eng.driver === 'dataforseo' && (
                      <span style={{ fontSize: '9px', color: '#047857', fontWeight: 600 }}>
                        via DataForSEO Web-Client
                      </span>
                    )}
                    <span style={{
                      alignSelf: 'flex-start',
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '12px',
                      backgroundColor: badgeBg,
                      color: badgeColor
                    }}>
                      {label}
                    </span>
                    {eng.liveCostEur !== undefined && (
                      <span style={{ fontSize: '10px', color: '#111827', fontWeight: 600 }}>
                        Live API: <strong>€{Number(eng.liveCostEur).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
                        {eng.totalCostEur > eng.liveCostEur + 0.01 && (
                          <span style={{ color: '#6b7280', fontWeight: 500 }}>
                            {' '}(totaal incl. facturen: €{Number(eng.totalCostEur).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                          </span>
                        )}
                      </span>
                    )}
                    {(eng.successCalls > 0 || eng.failedCalls > 0) && (
                      <span style={{ fontSize: '9px', color: '#6b7280' }}>
                        {eng.successCalls || 0} OK · {eng.failedCalls || 0} fout
                      </span>
                    )}
                    {eng.engine === 'copilot' && eng.status === 'NOT_CONFIGURED' && (
                      <span style={{ fontSize: '9px', color: '#6b7280' }}>
                        Verbergd in UI totdat COPILOT_API_KEY is ingesteld
                      </span>
                    )}
                    {eng.lastError && (
                      <span style={{ fontSize: '9px', color: '#ef4444', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={eng.lastError}>
                        {eng.lastError}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Call History Logs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#374151', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Terminal size={14} />
                  Live API Logboeken (max. 50)
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <button
                    type="button"
                    onClick={resetApiCircuitBreakers}
                    disabled={monitorLoading}
                    title="Wis eventuele tijdelijke blokkades (bijv. nadat Perplexity tegoed of Gemini limiet is bijgewerkt)"
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: '#b45309',
                      backgroundColor: '#fef3c7',
                      border: '1px solid #fde68a',
                      borderRadius: '6px',
                      padding: '3px 8px',
                      cursor: 'pointer'
                    }}
                  >
                    Blokkades resetten
                  </button>
                  <button
                    onClick={fetchApiMonitorData}
                    disabled={monitorLoading}
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--brand-primary)',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer'
                    }}
                  >
                    {monitorLoading ? 'Verversen...' : 'Nu verversen'}
                  </button>
                </div>
              </div>

              <div style={{
                backgroundColor: '#440099',
                borderRadius: '8px',
                padding: '16px',
                fontFamily: "'Courier New', Courier, monospace",
                fontSize: '11px',
                color: '#38bdf8',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                minHeight: '180px',
                overflowY: 'auto'
              }}>
                {apiHistory.length === 0 ? (
                  <span style={{ color: '#94a3b8' }}>Er zijn nog geen API-aanroepen geregistreerd in de huidige sessie.</span>
                ) : (
                  apiHistory.map((log, idx) => {
                    const isErr = log.status === 'ERROR';
                    const time = new Date(log.timestamp).toLocaleTimeString();
                    return (
                      <div key={idx} style={{ borderBottom: '1px solid #1e293b', paddingBottom: '6px', color: isErr ? '#f87171' : '#38dfa8' }}>
                        <span style={{ color: '#64748b', marginRight: '8px' }}>[{time}]</span>
                        <strong style={{ textTransform: 'uppercase', marginRight: '6px' }}>{log.engine}</strong>
                        <span style={{ color: isErr ? '#f87171' : '#e2e8f0' }}>{log.message}</span>
                        {log.latency && <span style={{ color: '#64748b', marginLeft: '8px' }}>({log.latency})</span>}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
              <button
                type="button"
                onClick={() => setShowMonitorModal(false)}
                style={{
                  padding: '10px 24px',
                  borderRadius: '30px',
                  border: '1px solid #d1d5db',
                  backgroundColor: '#ffffff',
                  color: '#374151',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Sluiten
              </button>
            </div>

          </div>
        </div>
      )}
        </>,
        document.body
      )}

    </div>
  );
}
