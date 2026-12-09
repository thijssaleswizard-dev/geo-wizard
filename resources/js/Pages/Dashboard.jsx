import { useState, useEffect } from 'react';
import { Head } from '@inertiajs/react';
import Sidebar from '@/Components/Sidebar';
import Overview from '@/Components/Overview';
import Citations from '@/Components/Citations';
import Recommendations from '@/Components/Recommendations';
import AgentsAnalytics from '@/Components/AgentsAnalytics';
import PromptResearch from '@/Components/PromptResearch';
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
import WalkthroughGuide from '@/Components/WalkthroughGuide';
import {
  Bell, HelpCircle, MessageSquare, ShieldAlert, Sparkles, User, LogOut, BookOpen, NewReleases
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
    return savedTab || 'overview';
  });

  const [showNotifications, setShowNotifications] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isTourActive, setIsTourActive] = useState(false);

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
                const isAllowed = prevWs && mappedClients.some(
                  mc => mc.company.toLowerCase() === prevWs.toLowerCase()
                );
                return isAllowed ? prevWs : mappedClients[0].company;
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
      case 'keywords': return 'Keywords';
      case 'citations': return 'Citations';
      case 'recommendations': return 'GEO Recommendations';
      case 'agents': return 'Agents Analytics';
      case 'prompt_research': return 'AI Prompt Research';
      case 'audit_tools': return 'GEO Audit Tools';
      case 'llm_costs': return 'DataForSEO Kosten & Verbruik';
      case 'users': return 'Gebruikers & Toegang';
      case 'account_plan': return 'Account & Plan';
      case 'client_admin': return 'Projects';
      default: return activeTab;
    }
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
      case 'keywords':
        return <Keywords key={activeWorkspace} currentUser={currentUser} activeWorkspace={activeWorkspace} activeClient={activeClient} enabledEngines={enabledEngines} onUpdateAddonPrompts={handleUpdateAddonPrompts} onOpenGuide={() => setIsGuideOpen(true)} />;
      case 'citations':
        return <Citations key={activeWorkspace} activeWorkspace={activeWorkspace} enabledEngines={enabledEngines} />;
      case 'recommendations':
        return <Recommendations key={activeWorkspace} activeWorkspace={activeWorkspace} />;
      case 'agents':
        return <AgentsAnalytics key={activeWorkspace} activeWorkspace={activeWorkspace} enabledEngines={enabledEngines} />;
      case 'prompt_research':
        return <PromptResearch key={activeWorkspace} activeWorkspace={activeWorkspace} enabledEngines={enabledEngines} />;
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
      />

      {/* Main Content Area */}
      <main className="main-content">

        {/* Top Header Bar */}
        <header style={{
          height: 'var(--header-height)',
          backgroundColor: 'var(--bg-card)',
          borderBottom: '1px solid var(--border-light)',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 90
        }}>
          <div>
            <h1 style={{ fontSize: '20px', fontWeight: 800, fontFamily: "'Outfit', sans-serif" }}>
              {getTabTitle()}
            </h1>
          </div>

          {/* Quick actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

            {activeWorkspace && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '5px 11px',
                borderRadius: '8px',
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                fontSize: '12px',
                fontWeight: 600,
                color: '#334155'
              }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#47ca9b' }}></span>
                {activeWorkspace}
              </div>
            )}

            {/* Notifications trigger */}
            <div style={{ position: 'relative' }}>
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                style={{
                  padding: '7px',
                  borderRadius: '8px',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: showNotifications ? '#f1f5f9' : 'transparent'
                }}
              >
                <Bell size={18} />
                {notifications.length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '6px',
                    right: '6px',
                    width: '6px',
                    height: '6px',
                    borderRadius: '50%',
                    backgroundColor: '#64748b'
                  }}></span>
                )}
              </button>

              {showNotifications && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  width: '320px',
                  backgroundColor: 'var(--bg-card)',
                  border: '1px solid var(--border-medium)',
                  borderRadius: 'var(--border-radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  marginTop: '8px',
                  zIndex: 200,
                  overflow: 'hidden'
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', fontWeight: 800, fontSize: '13px' }}>
                    Notifications
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {notifications.map(notif => (
                      <div key={notif.id} style={{
                        padding: '12px 16px',
                        borderBottom: '1px solid var(--border-light)',
                        fontSize: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '2px'
                      }}>
                        <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{notif.text}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '10px' }}>{notif.time}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setShowNotifications(false)}
                    style={{
                      width: '100%',
                      padding: '10px',
                      fontSize: '11px',
                      fontWeight: 700,
                      color: 'var(--brand-primary)',
                      textAlign: 'center',
                      backgroundColor: 'rgba(68,0,153,0.02)'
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
                title="Bekijk What's New & Patch Notes"
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  backgroundColor: activeTab === 'whats_new' ? '#f1f5f9' : '#ffffff',
                  border: '1px solid #e2e8f0',
                  color: '#334155',
                  fontSize: '12px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                <NewReleases size={15} style={{ color: '#64748b' }} />
                Patch Notes
              </button>
            )}

            {/* Legenda & Handleiding button */}
            <button
              type="button"
              data-tour="header-guide-btn"
              onClick={() => setIsGuideOpen(true)}
              title="Open de Legenda, Begrippenlijst & Handleiding"
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                color: '#334155',
                fontSize: '12px',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#f8fafc'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#ffffff'; }}
            >
              <BookOpen size={15} style={{ color: '#64748b' }} />
              Legenda &amp; Handleiding
            </button>

            <div style={{ width: '1px', height: '22px', backgroundColor: '#e2e8f0', margin: '0 4px' }}></div>

            {/* User Profile */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: '#1e293b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontWeight: 700,
                fontSize: '13px'
              }}>
                {currentUser.avatar}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)' }}>{currentUser.name}</span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  {currentUser.role === 'admin' ? 'Beheerder' : (currentUser.role === 'medewerker' ? 'Medewerker' : currentUser.subscription)}
                </span>
              </div>
              <button
                onClick={handleLogout}
                title="Uitloggen"
                style={{
                  padding: '7px',
                  borderRadius: '8px',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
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

