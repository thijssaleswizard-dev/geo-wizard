import React, { useState } from 'react';
import {
  ChevronDown, ChevronUp, LayoutDashboard, Award,
  HelpCircle, Settings, Users, ExternalLink, Coins, FileText, NewReleases, Globe, Link2, X
} from 'lucide-react';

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
        backgroundColor: fallbackBg || '#F4F1FD',
        color: fallbackColor || '#440099',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${Math.max(10, size - 11)}px`,
        fontWeight: 600,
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
        borderRadius: '5px',
        objectFit: 'contain',
        ...style
      }}
    />
  );
};

export default function Sidebar({
  activeTab,
  setActiveTab,
  currentUser,
  activeWorkspace,
  onWorkspaceChange,
  clients = [],
  onOpenGuide,
  isMobileOpen = false,
  onCloseMobile,
}) {
  const [isWorkspaceOpen, setIsWorkspaceOpen] = useState(false);
  const isStaff = currentUser.role === 'medewerker' || currentUser.role === 'admin';

  const brandReportItems = [
    { id: 'overview', label: 'Prompts en zoektermen', icon: LayoutDashboard },
    { id: 'source_tracker', label: 'Source tracker', icon: Link2 },
    { id: 'report', label: 'Rapportage', icon: FileText }
  ];

  const generalItems = isStaff
    ? [
      { id: 'llm_costs', label: 'DataForSEO kosten', icon: Coins },
      { id: 'whats_new', label: "What's new", icon: NewReleases, badge: 'v2.9.4' }
    ]
    : [];

  const adminItems = isStaff
    ? [
      { id: 'client_admin', label: 'Projecten', icon: Globe, badge: clients.length > 0 ? String(clients.length) : null },
      { id: 'users', label: 'Gebruikers en toegang', icon: Users }
    ]
    : [
      { id: 'account_plan', label: 'Account en pakket', icon: Settings }
    ];

  const canSwitchWorkspace = isStaff || (clients && clients.length > 1);

  const renderNavItem = (item, onClickOverride = null) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id || (item.id === 'overview' && activeTab === 'keywords');
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          if (onClickOverride) {
            onClickOverride();
          } else {
            setActiveTab(item.id);
          }
          if (onCloseMobile) onCloseMobile();
        }}
        style={{
          width: '100%',
          padding: '9px 12px',
          borderRadius: '10px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          fontSize: '13.5px',
          fontWeight: isActive ? 600 : 400,
          color: isActive ? '#1C1B22' : '#5E5C6E',
          backgroundColor: isActive ? '#F4F1FD' : 'transparent',
          border: isActive ? '1px solid #E5E0FA' : '1px solid transparent',
          textAlign: 'left',
          cursor: 'pointer',
          transition: 'all 0.14s ease'
        }}
        onMouseEnter={(e) => {
          if (!isActive) {
            e.currentTarget.style.backgroundColor = '#F6F6F9';
            e.currentTarget.style.color = '#1C1B22';
          }
        }}
        onMouseLeave={(e) => {
          if (!isActive) {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.color = '#5E5C6E';
          }
        }}
      >
        <Icon
          size={17}
          style={{
            color: isActive ? '#440099' : '#7D7896',
            flexShrink: 0
          }}
        />
        <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {item.label}
        </span>
        {item.badge && (
          <span style={{
            fontSize: '11px',
            padding: '1px 7px',
            borderRadius: '999px',
            backgroundColor: '#F4F1FD',
            color: '#440099',
            border: '1px solid #DCD7FA',
            fontWeight: 600
          }}>
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => onCloseMobile && onCloseMobile()}
          aria-hidden="true"
        />
      )}
      <aside style={{
        width: 'var(--sidebar-width)',
        backgroundColor: '#FFFFFF',
        color: '#1C1B22',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        zIndex: 100,
        borderRight: '1px solid #E6E5EE',
        overflowY: 'auto'
      }} className={`sidebar-nav${isMobileOpen ? ' sidebar-open' : ''}`}>

        {/* Saleswizard Brand Header */}
        <div style={{
          height: 'var(--header-height)',
          padding: '0 16px 0 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '11px',
          borderBottom: '1px solid #E6E5EE',
          flexShrink: 0
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            backgroundColor: '#440099',
            borderRadius: '9px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '15px',
            flexShrink: 0
          }}>
            S
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1 }}>
            <span style={{
              fontSize: '15px',
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: '#1C1B22',
              lineHeight: 1.2
            }}>
              Saleswizard
            </span>
            <span style={{
              fontSize: '11.5px',
              fontWeight: 400,
              color: '#5E5C6E',
              marginTop: '1px'
            }}>
              GEO Wizard
            </span>
          </div>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={() => onCloseMobile && onCloseMobile()}
            aria-label="Sluit menu"
            title="Menu sluiten"
            style={{
              width: '34px',
              height: '34px',
              borderRadius: '9px',
              border: '1px solid #E6E5EE',
              backgroundColor: '#FAFAFC',
              color: '#4A4858',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              cursor: 'pointer'
            }}
          >
            <X size={17} />
          </button>
        </div>

        {/* Workspace Selector */}
        <div data-tour="sidebar-workspace" style={{ padding: '16px 14px 8px', position: 'relative' }}>
          <button
            type="button"
            onClick={() => {
              if (canSwitchWorkspace) {
                setIsWorkspaceOpen(!isWorkspaceOpen);
              }
            }}
            disabled={!canSwitchWorkspace}
            style={{
              width: '100%',
              padding: '10px 12px',
              borderRadius: '10px',
              backgroundColor: '#FAFAFC',
              border: '1px solid #E6E5EE',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              textAlign: 'left',
              cursor: canSwitchWorkspace ? 'pointer' : 'default'
            }}
            onMouseEnter={(e) => {
              if (canSwitchWorkspace) e.currentTarget.style.borderColor = '#C9C2F5';
            }}
            onMouseLeave={(e) => {
              if (canSwitchWorkspace) e.currentTarget.style.borderColor = '#E6E5EE';
            }}
          >
            {activeWorkspace ? (
              <FaviconImage
                domain={activeWorkspace}
                fallbackLabel={activeWorkspace}
                fallbackBg="#F4F1FD"
                fallbackColor="#440099"
                size={22}
              />
            ) : (
              <div style={{
                width: '22px',
                height: '22px',
                borderRadius: '6px',
                backgroundColor: '#F4F1FD',
                color: '#440099',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Globe size={14} />
              </div>
            )}

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '11px', color: '#6B6979', fontWeight: 400, lineHeight: 1.2 }}>
                {isStaff ? 'Actief project' : 'Uw project'}
              </div>
              <div style={{
                fontSize: '13.5px',
                fontWeight: 600,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: '#1C1B22',
                marginTop: '1px'
              }}>
                {activeWorkspace || (isStaff ? 'Alle projecten' : 'Geen project gekoppeld')}
              </div>
            </div>
            {canSwitchWorkspace && (
              isWorkspaceOpen
                ? <ChevronUp size={15} style={{ color: '#5E5C6E' }} />
                : <ChevronDown size={15} style={{ color: '#5E5C6E' }} />
            )}
          </button>

          {/* Workspace Dropdown */}
          {isWorkspaceOpen && canSwitchWorkspace && (
            <div style={{
              position: 'absolute',
              top: '100%',
              left: 14,
              right: 14,
              backgroundColor: '#FFFFFF',
              border: '1px solid #E6E5EE',
              borderRadius: '10px',
              boxShadow: '0 12px 28px rgba(28, 27, 34, 0.08)',
              zIndex: 20,
              marginTop: '4px',
              overflow: 'hidden',
              maxHeight: '300px',
              overflowY: 'auto'
            }}>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => {
                    onWorkspaceChange(null);
                    setIsWorkspaceOpen(false);
                    if (onCloseMobile) onCloseMobile();
                  }}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    textAlign: 'left',
                    fontSize: '13px',
                    fontWeight: !activeWorkspace ? 600 : 400,
                    backgroundColor: !activeWorkspace ? '#F4F1FD' : '#FFFFFF',
                    color: !activeWorkspace ? '#440099' : '#2B2A33',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    borderBottom: '1px solid #EEEDF3'
                  }}
                  onMouseEnter={(e) => { if (activeWorkspace) e.currentTarget.style.backgroundColor = '#F6F6F9'; }}
                  onMouseLeave={(e) => { if (activeWorkspace) e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                >
                  <Globe size={14} style={{ color: '#440099' }} />
                  <span>Alle projecten</span>
                </button>
              )}
              {clients.map((client) => {
                const isSelected = activeWorkspace === client.company;
                return (
                  <button
                    type="button"
                    key={client.id || client.company}
                    onClick={() => {
                      onWorkspaceChange(client.company);
                      setIsWorkspaceOpen(false);
                      if (onCloseMobile) onCloseMobile();
                    }}
                    style={{
                      width: '100%',
                      padding: '9px 12px',
                      textAlign: 'left',
                      fontSize: '13px',
                      fontWeight: isSelected ? 600 : 400,
                      backgroundColor: isSelected ? '#F4F1FD' : '#FFFFFF',
                      color: isSelected ? '#440099' : '#2B2A33',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                    onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = '#F6F6F9'; }}
                    onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                  >
                    <FaviconImage
                      domain={client.company}
                      fallbackLabel={client.company}
                      fallbackBg="#F4F1FD"
                      fallbackColor="#440099"
                      size={16}
                    />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {client.company}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation Groups */}
        <div style={{ flex: 1, padding: '8px 14px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {!activeWorkspace && isStaff ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <div style={{ padding: '6px 10px 4px', fontSize: '11.5px', fontWeight: 500, color: '#6B6979' }}>
                Beheer
              </div>
              {[
                { id: 'client_admin', label: 'Projecten', icon: LayoutDashboard },
                { id: 'users', label: 'Gebruikers en toegang', icon: Users },
                { id: 'llm_costs', label: 'DataForSEO kosten', icon: Coins },
                { id: 'whats_new', label: "What's new", icon: NewReleases, badge: 'v2.9.3' }
              ].map(nav => renderNavItem(nav))}
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div style={{ padding: '6px 10px 4px', fontSize: '11.5px', fontWeight: 500, color: '#6B6979' }}>
                  Dashboard
                </div>
                {brandReportItems.map(item => renderNavItem(item))}
              </div>

              {generalItems.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                  <div style={{ padding: '4px 10px', fontSize: '11.5px', fontWeight: 500, color: '#6B6979' }}>
                    Tools en verbruik
                  </div>
                  {generalItems.map(item => renderNavItem(item))}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                <div style={{ padding: '4px 10px', fontSize: '11.5px', fontWeight: 500, color: '#6B6979' }}>
                  {isStaff ? 'Beheer' : 'Account'}
                </div>
                {adminItems.map(item =>
                  renderNavItem(item, () => {
                    if (item.id === 'client_admin') {
                      onWorkspaceChange(null);
                    }
                    setActiveTab(item.id);
                  })
                )}
              </div>
            </>
          )}
        </div>

        {/* Help & Legenda Quick Access */}
        <div style={{ padding: '10px 14px 14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            type="button"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              if (onOpenGuide) onOpenGuide();
            }}
            style={{
              width: '100%',
              padding: '9px 12px',
              borderRadius: '10px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #DAD8E5',
              color: '#2B2A33',
              fontSize: '13px',
              fontWeight: 500,
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              cursor: 'pointer',
              textAlign: 'left'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#F4F1FD'; e.currentTarget.style.borderColor = '#C9C2F5'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFFFFF'; e.currentTarget.style.borderColor = '#DAD8E5'; }}
          >
            <HelpCircle size={16} style={{ color: '#440099', flexShrink: 0 }} />
            <span>Help en legenda</span>
          </button>

          {currentUser.role === 'klant' && (
            <div style={{
              backgroundColor: '#FAF9FE',
              border: '1px solid #DCD7FA',
              borderRadius: '12px',
              padding: '14px'
            }}>
              <div style={{ color: '#1C1B22', fontSize: '13px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Award size={15} style={{ color: '#440099' }} />
                <span>Zichtbaarheid verhogen?</span>
              </div>
              <p style={{ color: '#5E5C6E', fontSize: '12px', marginTop: '4px', lineHeight: 1.45 }}>
                Bespreek uw AI-resultaten en nieuwe kansen met uw Saleswizard specialist.
              </p>
              <a
                href="https://saleswizard.nl/contact"
                target="_blank"
                rel="noreferrer"
                style={{
                  marginTop: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  backgroundColor: '#440099',
                  color: '#FFFFFF',
                  fontSize: '12px',
                  fontWeight: 500,
                  padding: '8px 12px',
                  borderRadius: '10px',
                  textDecoration: 'none'
                }}
              >
                Contact opnemen
                <ExternalLink size={12} />
              </a>
            </div>
          )}
        </div>

      </aside>
    </>
  );
}
