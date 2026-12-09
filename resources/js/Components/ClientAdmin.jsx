import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, X, Loader2, Trash2, Edit2, Activity, Terminal, Sparkles, Users, Mail, Lock, Send, Check } from 'lucide-react';

const FaviconImage = ({ domain, fallbackLabel, fallbackBg, fallbackColor, size = 20, style = {} }) => {
  const [error, setError] = React.useState(false);
  const cleanDomain = (domain || '').toLowerCase().replace('https://', '').replace('http://', '').replace('www.', '').split('/')[0].split('?')[0].trim();
  const faviconUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=${size * 2}`;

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
  const [noticeBanner, setNoticeBanner] = useState(null);

  // Add Client Modal state
  const [showModal, setShowModal] = useState(false);
  const [company, setCompany] = useState('https://');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordMode, setPasswordMode] = useState('invite'); // 'invite' | 'manual' | 'none'
  const [subscription, setSubscription] = useState('AI Pro');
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

  // Edit Client Modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editClient, setEditClient] = useState(null);
  const [editCompany, setEditCompany] = useState('');
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [editPasswordMode, setEditPasswordMode] = useState('keep'); // 'keep' | 'invite' | 'manual'
  const [editSubscription, setEditSubscription] = useState('AI Pro');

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

  const handleEditClientClick = (client) => {
    setEditClient(client);
    setEditCompany(client.company || '');
    setEditName(client.name || '');
    setEditEmail(client.email || '');
    setEditPassword('');
    setEditPasswordMode('keep');
    const normalizedSub = client.subscription === 'AI Lite' ? 'AI Starter' : (client.subscription || 'AI Pro');
    setEditSubscription(normalizedSub);
    setError('');
    setShowEditModal(true);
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
          password: editPasswordMode === 'manual' ? editPassword : '',
          send_invite: editPasswordMode === 'invite',
          userId: currentUser?.id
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
          setNoticeBanner({ type: 'success', text: `Uitnodigingsmail verstuurd naar ${editEmail}.` });
        }
        setTimeout(() => setNoticeBanner(null), 6500);
      }

      setLoading(false);
      setShowEditModal(false);
      setEditClient(null);
    } catch (err) {
      console.error('Error editing client:', err);
      setError('Kan geen verbinding maken met de server.');
      setLoading(false);
    }
  };

  const filteredClients = clients.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.company.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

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
          keywords: keywordInput,
          generate_ai_prompts: generateAiPrompts,
          custom_prompts: customPromptsPayload,
          userId: currentUser?.id,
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
    <div className="fade-in" style={{
      padding: '40px 24px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      minHeight: '100vh',
      backgroundColor: '#f9fafb',
      width: '100%'
    }}>
      <div style={{ width: '100%', maxWidth: '680px', display: 'flex', flexDirection: 'column', gap: '32px' }}>

        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 style={{
              fontSize: '28px',
              fontWeight: 800,
              color: '#111827',
              fontFamily: "'Outfit', sans-serif",
              letterSpacing: '-0.5px'
            }}>
              Projects
            </h1>
            <p style={{ color: '#6b7280', fontSize: '13px', marginTop: '4px' }}>
              View and manage your brands in Saleswizard.
            </p>
          </div>

          <div data-tour="projects-create-btn" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab('users')}
                style={{
                  backgroundColor: '#ffffff',
                  color: '#334155',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '8px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
              >
                <Users size={15} style={{ color: '#64748b' }} />
                Gebruikers
              </button>
            )}
            <button
              onClick={() => { fetchApiMonitorData(); setShowMonitorModal(true); }}
              style={{
                backgroundColor: '#ffffff',
                color: '#334155',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '8px 14px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <Activity size={15} style={{ color: '#64748b' }} />
              API Status
            </button>

            <button
              onClick={handleOpenCreateModal}
              style={{
                backgroundColor: '#440099',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '8px 16px',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#5a1bb8'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#440099'}
            >
              <Plus size={15} />
              Nieuw Project
            </button>
          </div>
        </div>

        {/* Feedback Banner */}
        {noticeBanner && (
          <div style={{
            padding: '12px 16px',
            borderRadius: '10px',
            backgroundColor: noticeBanner.type === 'warning' ? '#fffbeb' : '#f0fdf4',
            border: noticeBanner.type === 'warning' ? '1px solid #fde68a' : '1px solid #86efac',
            color: noticeBanner.type === 'warning' ? '#92400e' : '#15803d',
            fontSize: '13px',
            fontWeight: 700,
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

        {/* Search Box */}
        <div style={{ position: 'relative', width: '100%' }}>
          <Search size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            type="text"
            placeholder="Zoek projecten op bedrijfsnaam of klantnaam..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 16px 12px 42px',
              borderRadius: '24px',
              border: '1px solid #e5e7eb',
              fontSize: '14px',
              backgroundColor: '#ffffff',
              color: '#1f2937',
              boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
              outline: 'none',
              transition: 'border-color 0.15s ease'
            }}
            onFocus={(e) => e.currentTarget.style.borderColor = 'var(--brand-primary)'}
            onBlur={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
          />
        </div>

        {/* Project Cards List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {filteredClients.map((client) => {
            const domain = client.company.toLowerCase().includes('.')
              ? client.company.toLowerCase()
              : `${client.company.toLowerCase()}.nl`;

            // Calm neutral fallback icon style
            const logoColor = { bg: '#f1f5f9', text: '#475569' };

            return (
              <div
                key={client.id || client.company}
                onClick={() => onSelectClient(client.company)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#ffffff',
                  border: '1px solid #e5e7eb',
                  borderRadius: '12px',
                  padding: '16px 20px',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.02)'
                }}
                className="project-card"
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--brand-primary)';
                  e.currentTarget.style.transform = 'translateY(-1px)';
                  e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0,0,0,0.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#e5e7eb';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.02)';
                }}
              >
                {/* Left Side: Logo & Info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <FaviconImage
                    domain={client.company}
                    fallbackLabel={client.company}
                    fallbackBg={logoColor.bg}
                    fallbackColor={logoColor.text}
                    size={40}
                  />
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span style={{ fontSize: '15px', fontWeight: 700, color: '#111827' }}>
                      {client.company}
                    </span>
                    <span style={{ fontSize: '12px', color: '#6b7280' }}>
                      {domain}
                    </span>
                  </div>
                </div>

                {/* Right Side: Keywords Count & Actions OR Clean Loader */}
                {client.setup_status === 'processing' ? (
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '6px 14px',
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '20px',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                  }}>
                    <Loader2 size={13} className="spin" style={{ color: '#16a34a' }} />
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#15803d' }}>
                      AI Prompts opzetten...
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '12px',
                      backgroundColor: '#f3f4f6',
                      color: '#4b5563',
                      border: '1px solid #e5e7eb'
                    }}>
                      {client.subscription === 'AI Lite' ? 'AI Starter' : (client.subscription || 'AI Pro')}
                    </span>
                    <span style={{ fontSize: '13px', fontWeight: 600, color: '#374151' }}>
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
                        padding: '8px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#9ca3af',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--brand-primary)'; e.currentTarget.style.backgroundColor = 'var(--brand-light)'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#9ca3af'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); setProjectToDelete(client.company); }}
                      title="Verwijder project"
                      style={{
                        padding: '8px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: 'transparent',
                        color: '#9ca3af',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.backgroundColor = '#fee2e2'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = '#9ca3af'; e.currentTarget.style.backgroundColor = 'transparent'; }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>

      {typeof document !== 'undefined' && createPortal(
        <>
      {/* Add Client Modal */}
      {showModal && (
        <div style={{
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
          <div className="card fade-in" style={{
            width: '100%',
            maxWidth: '480px',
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
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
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
        <div style={{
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
          <div className="card fade-in" style={{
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
      {/* Edit Client Modal */}
      {showEditModal && editClient && (
        <div style={{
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
          <div className="card fade-in" style={{
            width: '100%',
            maxWidth: '520px',
            maxHeight: '90vh',
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '32px',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            position: 'relative'
          }}>
            <button
              onClick={() => { setShowEditModal(false); setEditClient(null); }}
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

            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#111827', marginBottom: '8px', fontFamily: "'Outfit', sans-serif" }}>
              Project Bewerken
            </h3>
            <p style={{ fontSize: '13px', color: '#6b7280', marginBottom: '24px' }}>
              Pas de contactgegevens of het abonnement van het geselecteerde project aan.
            </p>

            <form onSubmit={handleEditClientSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  Projectnaam / Website Domein
                </label>
                <input
                  type="text"
                  required
                  value={editCompany}
                  onChange={(e) => setEditCompany(e.target.value)}
                  placeholder="Bijv. bedrijf.nl"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '30px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  Contactpersoon Naam
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Bijv. Jan de Vries"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '30px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  E-mailadres (Klantlogin)
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  placeholder="Bijv. jan@bedrijf.nl"
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '30px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px'
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  Klantlogin &amp; Wachtwoord
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: editPasswordMode !== 'keep' ? '10px' : 0 }}>
                  {[
                    { id: 'keep', label: 'Ongewijzigd', sub: 'Huidig behouden' },
                    { id: 'invite', label: 'Uitnodigingsmail', sub: 'Zelf instellen' },
                    { id: 'manual', label: 'Zelf invullen', sub: 'Nieuw wachtwoord' }
                  ].map(opt => {
                    const active = editPasswordMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => { setEditPasswordMode(opt.id); if (opt.id !== 'manual') setEditPassword(''); }}
                        style={{
                          padding: '9px 10px',
                          borderRadius: '10px',
                          border: active ? '1.5px solid #440099' : '1px solid #d1d5db',
                          backgroundColor: active ? '#faf5ff' : '#ffffff',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontSize: '11.5px', fontWeight: 700, color: active ? '#440099' : '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{opt.label}</span>
                          {active && <Check size={12} color="#440099" />}
                        </div>
                        <div style={{ fontSize: '10px', color: '#6b7280', marginTop: '2px' }}>{opt.sub}</div>
                      </button>
                    );
                  })}
                </div>

                {editPasswordMode === 'invite' && (
                  <div style={{
                    padding: '9px 12px',
                    borderRadius: '10px',
                    backgroundColor: '#faf5ff',
                    border: '1px solid #e9d5ff',
                    color: '#581c87',
                    fontSize: '11.5px',
                    lineHeight: 1.4
                  }}>
                    Bij opslaan ontvangt <strong>{editEmail || 'de klant'}</strong> een uitnodigingsmail om zelf een wachtwoord in te stellen.
                  </div>
                )}

                {editPasswordMode === 'manual' && (
                  <input
                    type="password"
                    required
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Kies een nieuw wachtwoord (min. 6 tekens)"
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: '30px',
                      border: '1px solid #d1d5db',
                      fontSize: '13px'
                    }}
                  />
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
                  Abonnement & Limiet
                </label>
                <select
                  value={editSubscription}
                  onChange={(e) => setEditSubscription(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: '30px',
                    border: '1px solid #d1d5db',
                    fontSize: '13px',
                    backgroundColor: '#ffffff'
                  }}
                >
                  <option value="AI Starter">AI Starter (15 prompts standaard)</option>
                  <option value="AI Pro">AI Pro (30 prompts standaard)</option>
                  <option value="AI Enterprise">AI Enterprise (60 prompts standaard)</option>
                </select>
              </div>

              {error && (
                <div style={{ color: '#ef4444', fontSize: '12px', fontWeight: 600, textAlign: 'center', marginTop: '4px' }}>
                  {error}
                </div>
              )}

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => { setShowEditModal(false); setEditClient(null); }}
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
                  type="submit"
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: '12px 16px',
                    borderRadius: '30px',
                    border: 'none',
                    backgroundColor: 'var(--brand-primary)',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px'
                  }}
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      Opslaan...
                    </>
                  ) : (
                    'Opslaan'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* API Monitoring Modal */}
      {showMonitorModal && (
        <div style={{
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
          <div className="card fade-in" style={{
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
