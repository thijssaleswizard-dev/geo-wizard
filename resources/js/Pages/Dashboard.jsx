import { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import Sidebar from '@/Components/Sidebar';
import Overview from '@/Components/Overview';
import Citations from '@/Components/Citations';
import Recommendations from '@/Components/Recommendations';
import AgentsAnalytics from '@/Components/AgentsAnalytics';
import AuditTools from '@/Components/AuditTools';
import Login from '@/Components/Login';
import AccountManagement from '@/Components/AccountManagement';
import ClientAdmin from '@/Components/ClientAdmin';
import UserManagement from '@/Components/UserManagement';
import Keywords from '@/Components/Keywords';
import PromptReport from '@/Components/PromptReport';
import PaymentSimulator from '@/Components/PaymentSimulator';
import LlmCosts from '@/Components/LlmCosts';
import WhatsNew from '@/Components/WhatsNew';
import SourceTracker from '@/Components/SourceTracker';
import WalkthroughGuide from '@/Components/WalkthroughGuide';
import {
  Bell, HelpCircle, MessageSquare, ShieldAlert, Sparkles, User, LogOut, BookOpen, NewReleases, Menu
} from 'lucide-react';

export default function Dashboard({ auth, projects: initialProjects, enabledEngines: initialEnabledEngines }) {
  const enabledEngines = initialEnabledEngines || {
    chatgpt: true,
    gemini: true,
    perplexity: true,
    claude: true,
    aio: true,
    copilot: false,
    meta: false
  };

  // Check for simulated payment parameters
  const [simulationParams, setSimulationParams] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('simulate_payment') === 'true') {
      setSimulationParams({
        paymentId: params.get('payment_id'),
        customerId: params.get('customer_id'),
        amount: params.get('amount'),
        description: params.get('description'),
        userId: params.get('userId')
      });
    } else if (params.get('payment_success') === 'true') {
      alert('Betaling succesvol ontvangen! U kunt nu inloggen.');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (params.get('forgot') === '1' || params.get('password_reset') === 'success') {
      setCurrentUser(null);
      localStorage.removeItem('geo_wizard_user');
    }
  }, []);

  // Authentication & Workspace session state
  const [currentUser, setCurrentUser] = useState(() => {
    if (auth?.user) {
      return {
        id: auth.user.id,
        role: auth.user.role || 'klant',
        name: auth.user.name,
        company: auth.user.company_name || 'Saleswizard',
        email: auth.user.email,
        subscription: auth.user.subscription || 'AI Pro',
        addonPrompts: auth.user.addon_prompts || 0,
        avatar: (auth.user.company_name || auth.user.name || 'S')[0].toUpperCase(),
      };
    }
    const saved = localStorage.getItem('geo_wizard_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeWorkspace, setActiveWorkspace] = useState(() => {
    const savedWs = localStorage.getItem('geo_wizard_active_workspace');
    if (savedWs && savedWs !== 'null') return savedWs;

    if (auth?.user) {
      return auth.user.role === 'klant' ? (auth.user.company_name || 'Saleswizard.nl') : null;
    }
    const savedUser = localStorage.getItem('geo_wizard_user');
    if (savedUser) {
      const parsed = JSON.parse(savedUser);
      return parsed.role === 'klant' ? parsed.company : null;
    }
    return null;
  });

  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('geo_wizard_active_tab');
    if (!savedTab || savedTab === 'prompt_research') return 'overview';
    return savedTab;
  });

  const [showNotifications, setShowNotifications] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isTourActive, setIsTourActive] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Close mobile sidebar drawer on tab/workspace change or Escape key
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [activeTab, activeWorkspace]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobileMenuOpen]);

  // Automatically start interactive tooltip tour on first login
  useEffect(() => {
    if (!currentUser) return;
    const storageKey = `geo_wizard_tour_completed_${currentUser.id || currentUser.email || currentUser.role}`;
    const hasSeenTour = localStorage.getItem(storageKey);
    if (!hasSeenTour) {
      const timer = setTimeout(() => {
        setIsTourActive(true);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [currentUser]);

  useEffect(() => {
    if (activeWorkspace) {
      localStorage.setItem('geo_wizard_active_workspace', activeWorkspace);
    } else {
      localStorage.removeItem('geo_wizard_active_workspace');
    }
  }, [activeWorkspace]);

  useEffect(() => {
    if (activeTab) {
      localStorage.setItem('geo_wizard_active_tab', activeTab);
    }
  }, [activeTab]);

  const [clients, setClients] = useState(initialProjects || []);
  const [notifications, setNotifications] = useState([]);

  const fetchProjects = (activeUser) => {
    const userToUse = activeUser || currentUser;
    if (!userToUse) return;

    fetch(`/api/projects?userId=${userToUse.id}&role=${userToUse.role}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.clients) {
          const mappedClients = data.clients.map(c => ({
            id: c.id,
            company: c.company,
            name: c.name,
            email: c.email,
            subscription: c.subscription,
            promptsLimit: c.promptsLimit,
            promptsCount: c.promptsCount,
            keywordsCount: c.keywordsCount,
            visibilityIndex: c.visibility_index,
            setup_status: c.setup_status,
            setup_progress: c.setup_progress
          }));
          setClients(mappedClients);

          // Strict client workspace lock: ensure a 'klant' ONLY ever has their own assigned project active
          if (userToUse.role === 'klant') {
            if (mappedClients.length === 0) {
              setActiveWorkspace(null);
            } else {
              setActiveWorkspace(prevWs => {
                const matched = (prevWs && mappedClients.find(
                  mc => mc.company.toLowerCase() === prevWs.toLowerCase()
                )) || mappedClients[0];
                if (matched?.subscription) {
                  setCurrentUser(prevUser => {
                    if (!prevUser || prevUser.subscription === matched.subscription) return prevUser;
                    const synced = { ...prevUser, subscription: matched.subscription };
                    localStorage.setItem('geo_wizard_user', JSON.stringify(synced));
                    return synced;
                  });
                }
                return matched ? matched.company : null;
              });
            }
          }
        }
      })
      .catch(console.error);
  };

  useEffect(() => {
    if (currentUser) {
      fetchProjects(currentUser);
    }

    const notifWs = currentUser?.role === 'klant' ? (activeWorkspace || currentUser?.company || '') : (activeWorkspace || 'all');
    fetch(`/api/notifications?company=${encodeURIComponent(notifWs)}`)
      .then(res => res.json())
      .then(data => {
        if (data.success && data.notifications) {
          setNotifications(data.notifications);
        }
      })
      .catch(console.error);
  }, [currentUser]);

  useEffect(() => {
    const hasProcessing = clients.some(c => c.setup_status === 'processing');
    if (!hasProcessing) return;

    const interval = setInterval(() => {
      fetchProjects(currentUser);
    }, 1200);

    return () => clearInterval(interval);
  }, [clients, currentUser]);

  const handleLogin = (user) => {
    setCurrentUser(user);
    localStorage.setItem('geo_wizard_user', JSON.stringify(user));
    if (user.role === 'klant') {
      setActiveWorkspace(user.company);
      setActiveTab('overview');
    } else {
      setActiveWorkspace(null);
      setActiveTab('client_admin');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('geo_wizard_user');
    localStorage.removeItem('geo_wizard_active_workspace');
    localStorage.removeItem('geo_wizard_active_tab');
    setActiveWorkspace(null);
    setActiveTab('overview');
  };

  const handleUpdateSubscription = (newPlan) => {
    if (!currentUser) return;

    setCurrentUser(prev => {
      const updated = { ...prev, subscription: newPlan };
      localStorage.setItem('geo_wizard_user', JSON.stringify(updated));
      return updated;
    });

    setClients(clients.map(c => {
      if (c.company === currentUser.company) {
        return { ...c, subscription: newPlan };
      }
      return c;
    }));
  };

  const handleUpdateAddonPrompts = (count) => {
    if (!currentUser) return;
    setCurrentUser(prev => {
      const updated = { ...prev, addonPrompts: count };
      localStorage.setItem('geo_wizard_user', JSON.stringify(updated));
      return updated;
    });
  };

  const handleUpdateClientPlan = (company, newPlan) => {
    setClients(clients.map(c => {
      if (c.company === company) {
        return { ...c, subscription: newPlan };
      }
      return c;
    }));

    if (currentUser && currentUser.role === 'klant' && currentUser.company === company) {
      setCurrentUser(prev => ({ ...prev, subscription: newPlan }));
    }
  };

  const handleDeleteClient = (companyToDelete) => {
    setClients(prev => prev.filter(c => c.company.toLowerCase() !== companyToDelete.toLowerCase()));
    if (activeWorkspace && activeWorkspace.toLowerCase() === companyToDelete.toLowerCase()) {
      setActiveWorkspace(null);
      setActiveTab('client_admin');
    }
  };

  const handleAddClient = (newClient) => {
    setClients(prev => [newClient, ...prev]);
  };

  const handleUpdateClient = (updatedClient, oldCompany) => {
    setClients(prev => prev.map(c => c.id === updatedClient.id ? { ...c, ...updatedClient } : c));
    if (oldCompany && updatedClient?.company && oldCompany !== updatedClient.company) {
      if (activeWorkspace && activeWorkspace.toLowerCase() === oldCompany.toLowerCase()) {
        setActiveWorkspace(updatedClient.company);
      }
      if (currentUser && currentUser.company && currentUser.company.toLowerCase() === oldCompany.toLowerCase()) {
        setCurrentUser(prev => {
          const next = { ...prev, company: updatedClient.company };
          localStorage.setItem('geo_wizard_user', JSON.stringify(next));
          return next;
        });
      }
    }
  };

  const handleSelectClient = (company) => {
    setActiveWorkspace(company);
    setActiveTab('overview');
  };

  if (simulationParams) {
    return (
      <PaymentSimulator
        paymentId={simulationParams.paymentId}
        customerId={simulationParams.customerId}
        amount={simulationParams.amount}
        description={simulationParams.description}
        userId={simulationParams.userId}
        onPaymentComplete={() => {
          window.location.href = `/?payment_success=true&userId=${simulationParams.userId}`;
        }}
      />
    );
  }

  if (!currentUser) {
    return <Login onLogin={handleLogin} />;
  }

  const getTabTitle = () => {
    if (activeTab === 'llm_costs') {
      return 'DataForSEO Kosten & Verbruik';
    }
    if (activeTab === 'users') {
      return 'Gebruikers & Toegang';
    }
    if (activeTab === 'whats_new') {
      return "What's New & Patch Notes";
    }
    if ((currentUser.role === 'medewerker' || currentUser.role === 'admin') && !activeWorkspace) {
      return 'Projects';
    }
    switch (activeTab) {
      case 'overview': return 'Overview Dashboard';
      case 'report': return 'Rapportage';
      case 'source_tracker': return 'Source tracker';
      case 'keywords': return 'Keywords';
      case 'citations': return 'Citations';
      case 'recommendations': return 'GEO Recommendations';
      case 'agents': return 'Agents Analytics';
      case 'audit_tools': return 'GEO Audit Tools';
      case 'llm_costs': return 'DataForSEO Kosten & Verbruik';
      case 'users': return 'Gebruikers & Toegang';
      case 'account_plan': return 'Account & Plan';
      case 'client_admin': return 'Projects';
      default: return activeTab;
    }
  };

  const normalizePlanLabel = (sub) => {
    const s = String(sub || 'AI Pro').toLowerCase();
    if (s.includes('starter') || s.includes('lite')) return 'AI Starter';
    if (s.includes('enterprise') || s.includes('top')) return 'AI Enterprise';
    return 'AI Pro';
  };

  const activeClient = clients.find(c => {
    if (!activeWorkspace || !c.company) return false;
    const cleanA = c.company.toLowerCase().replace(/\.(nl|com|eu|de|be|org|net|io|co|info|biz|[a-z]{2,8})$/i, '').trim();
    const cleanB = activeWorkspace.toLowerCase().replace(/\.(nl|com|eu|de|be|org|net|io|co|info|biz|[a-z]{2,8})$/i, '').trim();
    return c.company.toLowerCase() === activeWorkspace.toLowerCase() || cleanA === cleanB;
  }) || null;

  const renderContent = () => {
    if (currentUser.role === 'klant') {
      if (activeTab === 'account_plan') {
        return <AccountManagement currentUser={currentUser} activeClient={activeClient} onUpdateSubscription={handleUpdateSubscription} onUpdateAddonPrompts={handleUpdateAddonPrompts} />;
      }
      if (!activeWorkspace) {
        return (
          <div className="fade-in" style={{ padding: '64px 24px', textAlign: 'center', color: '#475569' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a' }}>Nog geen project gekoppeld</h3>
            <p style={{ fontSize: '13px', marginTop: '6px' }}>Neem contact op met Saleswizard om uw project te activeren.</p>
          </div>
        );
      }
      if (activeTab === 'report') {
        return <PromptReport key={`report_${activeWorkspace}`} activeWorkspace={activeWorkspace} currentUser={currentUser} />;
      }
      if (activeTab === 'source_tracker') {
        return <SourceTracker key={`sources_${activeWorkspace}`} activeWorkspace={activeWorkspace} currentUser={currentUser} />;
      }
      return <Keywords key={activeWorkspace} currentUser={currentUser} activeWorkspace={activeWorkspace} activeClient={activeClient} enabledEngines={enabledEngines} onUpdateAddonPrompts={handleUpdateAddonPrompts} onOpenGuide={() => setIsGuideOpen(true)} />;
    }
    if (activeTab === 'llm_costs') {
      return <LlmCosts currentUser={currentUser} enabledEngines={enabledEngines} />;
    }
    if (activeTab === 'users') {
      return <UserManagement currentUser={currentUser} clients={clients} onSelectClient={handleSelectClient} />;
    }
    if (activeTab === 'whats_new') {
      return <WhatsNew currentUser={currentUser} />;
    }
    if ((currentUser.role === 'medewerker' || currentUser.role === 'admin') && !activeWorkspace) {
      return <ClientAdmin currentUser={currentUser} clients={clients} onNavigateTab={setActiveTab} onSelectClient={handleSelectClient} onUpdateClientPlan={handleUpdateClientPlan} onAddClient={handleAddClient} onDeleteClient={handleDeleteClient} onUpdateClient={handleUpdateClient} />;
    }
    switch (activeTab) {
      case 'overview':
        return <Keywords key={activeWorkspace} currentUser={currentUser} activeWorkspace={activeWorkspace} activeClient={activeClient} enabledEngines={enabledEngines} onUpdateAddonPrompts={handleUpdateAddonPrompts} onOpenGuide={() => setIsGuideOpen(true)} />;
      case 'report':
        return <PromptReport key={`report_${activeWorkspace}`} activeWorkspace={activeWorkspace} currentUser={currentUser} />;
      case 'source_tracker':
        return <SourceTracker key={`sources_${activeWorkspace}`} activeWorkspace={activeWorkspace} currentUser={currentUser} />;
      case 'keywords':
        return <Keywords key={activeWorkspace} currentUser={currentUser} activeWorkspace={activeWorkspace} activeClient={activeClient} enabledEngines={enabledEngines} onUpdateAddonPrompts={handleUpdateAddonPrompts} onOpenGuide={() => setIsGuideOpen(true)} />;
      case 'citations':
        return <Citations key={activeWorkspace} activeWorkspace={activeWorkspace} enabledEngines={enabledEngines} />;
      case 'recommendations':
        return <Recommendations key={activeWorkspace} activeWorkspace={activeWorkspace} />;
      case 'agents':
        return <AgentsAnalytics key={activeWorkspace} activeWorkspace={activeWorkspace} enabledEngines={enabledEngines} />;
      case 'audit_tools':
        return <AuditTools key={activeWorkspace} activeWorkspace={activeWorkspace} />;
      case 'llm_costs':
        return <LlmCosts currentUser={currentUser} enabledEngines={enabledEngines} />;
      case 'account_plan':
        return <AccountManagement currentUser={currentUser} activeClient={activeClient} onUpdateSubscription={handleUpdateSubscription} onUpdateAddonPrompts={handleUpdateAddonPrompts} />;
      case 'client_admin':
        return <ClientAdmin currentUser={currentUser} clients={clients} onNavigateTab={setActiveTab} enabledEngines={enabledEngines} onSelectClient={handleSelectClient} onUpdateClientPlan={handleUpdateClientPlan} onAddClient={handleAddClient} onDeleteClient={handleDeleteClient} onUpdateClient={handleUpdateClient} />;
      default:
        return (
          <div className="fade-in" style={{
            padding: '48px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '60vh',
            gap: '16px',
            textAlign: 'center'
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '12px',
              backgroundColor: 'var(--brand-light)',
              color: 'var(--brand-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              <Sparkles size={28} />
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 800 }}>Coming Soon</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '6px', maxWidth: '400px' }}>
                The <strong>{activeTab}</strong> component is currently in active development.
              </p>
            </div>
            <button
              onClick={() => setActiveTab('overview')}
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'white',
                fontWeight: 700,
                fontSize: '13px',
                padding: '10px 20px',
                borderRadius: 'var(--border-radius-sm)',
                marginTop: '12px'
              }}
            >
              Back to Overview
            </button>
          </div>
        );
    }
  };

  return (
    <div className="app-container">
      <Head title="GEO-Wizard - Saleswizard" />

      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        activeWorkspace={activeWorkspace}
        onWorkspaceChange={setActiveWorkspace}
        onLogout={handleLogout}
        clients={clients}
        onOpenGuide={() => setIsGuideOpen(true)}
        onStartTour={() => setIsTourActive(true)}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <main className="main-content">

        {/* Top Header Bar */}
        <header className="top-app-header" style={{
          height: 'var(--header-height)',
          backgroundColor: '#FFFFFF',
          borderBottom: '1px solid #E6E5EE',
          padding: '0 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          position: 'sticky',
          top: 0,
          zIndex: 90,
          flexShrink: 0
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: 1 }}>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open navigatiemenu"
              title="Menu openen"
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                border: '1px solid #E6E5EE',
                backgroundColor: '#FFFFFF',
                color: '#1C1B22',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                cursor: 'pointer'
              }}
            >
              <Menu size={19} />
            </button>
            <h1 style={{
              fontSize: '19px',
              fontWeight: 600,
              color: '#1C1B22',
              letterSpacing: '-0.01em',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {getTabTitle()}
            </h1>
          </div>

          {/* Quick actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>

            {activeWorkspace && (
              <div className="hide-on-xs" style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '7px',
                padding: '6px 12px',
                borderRadius: '999px',
                backgroundColor: '#EAF6F0',
                color: '#0B5E43',
                fontSize: '13px',
                fontWeight: 500,
                maxWidth: '185px'
              }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#12805C', flexShrink: 0 }}></span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeWorkspace}
                </span>
              </div>
            )}

            {/* Notifications trigger */}
            <div style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="Meldingen"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  border: '1px solid #E6E5EE',
                  color: showNotifications ? '#440099' : '#4A4858',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: showNotifications ? '#F4F1FD' : '#FFFFFF',
                  cursor: 'pointer'
                }}
              >
                <Bell size={17} />
                {notifications.length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '8px',
                    right: '9px',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#440099'
                  }}></span>
                )}
              </button>

              {showNotifications && (
                <div className="notifications-popover" style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  width: '320px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E6E5EE',
                  borderRadius: '12px',
                  boxShadow: '0 12px 28px rgba(28, 27, 34, 0.08)',
                  marginTop: '8px',
                  zIndex: 200,
                  overflow: 'hidden'
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid #EEEDF3', fontWeight: 600, fontSize: '13.5px', color: '#1C1B22' }}>
                    Meldingen
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {notifications.length === 0 ? (
                      <div style={{ padding: '16px', fontSize: '13px', color: '#5E5C6E' }}>
                        Geen nieuwe meldingen.
                      </div>
                    ) : notifications.map(notif => (
                      <div key={notif.id} style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid #EEEDF3',
                        fontSize: '12.5px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px'
                      }}>
                        <span style={{ color: '#1C1B22', fontWeight: 500 }}>{notif.text}</span>
                        <span style={{ color: '#6B6979', fontSize: '11px' }}>{notif.time}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#440099',
                      textAlign: 'center',
                      backgroundColor: '#FAFAFC'
                    }}
                  >
                    Sluiten
                  </button>
                </div>
              )}
            </div>

            {/* Staff What's New / Patch Notes shortcut */}
            {(currentUser.role === 'medewerker' || currentUser.role === 'admin') && (
              <button
                type="button"
                onClick={() => setActiveTab('whats_new')}
                title="Bekijk What's new & patch notes"
                className="hide-on-mobile"
                style={{
                  padding: '9px 13px',
                  borderRadius: '10px',
                  backgroundColor: activeTab === 'whats_new' ? '#F4F1FD' : '#FFFFFF',
                  border: activeTab === 'whats_new' ? '1px solid #DCD7FA' : '1px solid #DAD8E5',
                  color: '#2B2A33',
                  fontSize: '13px',
                  fontWeight: 500,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <NewReleases size={15} style={{ color: '#440099' }} />
                <span className="hide-on-tablet">Patch notes</span>
              </button>
            )}

            {/* Help en legenda button */}
            <button
              type="button"
              data-tour="header-guide-btn"
              onClick={() => setIsGuideOpen(true)}
              title="Open de legenda, begrippenlijst & handleiding"
              style={{
                padding: '9px 11px',
                borderRadius: '10px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #DAD8E5',
                color: '#2B2A33',
                fontSize: '13px',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F4F1FD'; e.currentTarget.style.borderColor = '#C9C2F5'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; e.currentTarget.style.borderColor = '#DAD8E5'; }}
            >
              <BookOpen size={15} style={{ color: '#440099' }} />
              <span className="hide-on-mobile">Help en legenda</span>
            </button>

            {/* User Profile */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingLeft: '2px' }}>
              <div style={{
                width: '34px',
                height: '34px',
                borderRadius: '50%',
                backgroundColor: '#1C1B22',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF',
                fontWeight: 500,
                fontSize: '13.5px',
                flexShrink: 0
              }}>
                {currentUser.avatar}
              </div>
              <div className="hide-on-mobile" style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#1C1B22', lineHeight: 1.25 }}>
                  {currentUser.name}
                </span>
                <span style={{ fontSize: '12px', color: '#5E5C6E', lineHeight: 1.25 }}>
                  {currentUser.role === 'admin'
                    ? 'Beheerder'
                    : (currentUser.role === 'medewerker'
                      ? 'Medewerker'
                      : normalizePlanLabel(activeClient?.subscription || currentUser.subscription))}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Uitloggen"
                style={{
                  width: '34px',
                  height: '34px',
                  borderRadius: '10px',
                  color: '#5E5C6E',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0
                }}
                onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F6F6F9'; e.currentTarget.style.color = '#1C1B22'; }}
                onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; e.currentTarget.style.color = '#5E5C6E'; }}
              >
                <LogOut size={16} />
              </button>
            </div>

          </div>
        </header>

        {/* Dynamic subview */}
        <div style={{ flex: 1, width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {renderContent()}
        </div>

      </main>

      {/* Interactive Walkthrough Tour & Non-Technical Guide Modal */}
      <WalkthroughGuide
        currentUser={currentUser}
        activeWorkspace={activeWorkspace}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isGuideOpen={isGuideOpen}
        setIsGuideOpen={setIsGuideOpen}
        isTourActive={isTourActive}
        setIsTourActive={setIsTourActive}
      />

    </div>
  );
}

