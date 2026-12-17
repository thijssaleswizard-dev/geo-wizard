import React, { useState, useEffect } from 'react';
import {
  Users, UserPlus, Shield, Building2, Mail, Lock, Search,
  Edit2, Trash2, X, Check, Loader2, LockKeyhole, ExternalLink, Globe, Send
} from 'lucide-react';

export default function UserManagement({ currentUser, clients = [], onSelectClient }) {
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState(clients || []);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerMsg, setBannerMsg] = useState(null);
  const [bannerType, setBannerType] = useState('success');
  const [invitingUserId, setInvitingUserId] = useState(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordMode, setPasswordMode] = useState('invite'); // 'invite' | 'manual' | 'keep'
  const [role, setRole] = useState('medewerker');
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);
  const [projectSearch, setProjectSearch] = useState('');

  const isStaff = currentUser?.role === 'medewerker' || currentUser?.role === 'admin';

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (currentUser?.id) params.set('userId', String(currentUser.id));
      if (currentUser?.role) params.set('role', String(currentUser.role));

      const res = await fetch(`/api/users?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(data.users || []);
        if (Array.isArray(data.projects) && data.projects.length > 0) {
          setProjects(data.projects);
        }
      }
    } catch (err) {
      console.error('Fout bij laden gebruikers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const showBanner = (msg, type = 'success') => {
    setBannerMsg(msg);
    setBannerType(type);
    setTimeout(() => setBannerMsg(null), 6500);
  };

  const openCreateModal = (defaultRole = 'medewerker') => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setPasswordMode('invite');
    setRole(defaultRole);
    setSelectedProjectIds([]);
    setProjectSearch('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (u) => {
    setEditingUser(u);
    setName(u.name || '');
    setEmail(u.email || '');
    setPassword('');
    setPasswordMode('keep');
    setRole(u.role || 'klant');
    setSelectedProjectIds(Array.isArray(u.project_ids) ? u.project_ids : (u.projects || []).map(p => p.id));
    setProjectSearch('');
    setFormError('');
    setModalOpen(true);
  };

  const toggleProjectSelection = (projId) => {
    setSelectedProjectIds(prev => {
      if (prev.includes(projId)) {
        return prev.filter(id => id !== projId);
      }
      return [...prev, projId];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !email.trim()) {
      setFormError('Vul zowel een naam als een e-mailadres in.');
      return;
    }
    if (passwordMode === 'manual' && password.length < 6) {
      setFormError('Kies een wachtwoord van minimaal 6 tekens.');
      return;
    }
    if (role === 'klant' && selectedProjectIds.length === 0) {
      setFormError('Selecteer minimaal één project dat deze klant mag inzien.');
      return;
    }

    setSubmitting(true);
    try {
      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';
      const sendInvite = passwordMode === 'invite';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password: passwordMode === 'manual' ? password : '',
          send_invite: sendInvite,
          role,
          project_ids: role === 'klant' ? selectedProjectIds : [],
          userId: currentUser?.id,
          callerRole: currentUser?.role
        })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setFormError(data.error || 'Opslaan van gebruiker mislukt.');
        setSubmitting(false);
        return;
      }

      if (editingUser) {
        setUsers(prev => prev.map(u => u.id === data.user.id ? data.user : u));
      } else {
        setUsers(prev => [data.user, ...prev]);
      }

      setModalOpen(false);
      if (data.invite_error) {
        showBanner(`${data.message} (${data.invite_error})`, 'warning');
      } else {
        showBanner(data.message || 'Gebruiker succesvol opgeslagen.', 'success');
      }
    } catch (err) {
      console.error(err);
      setFormError('Kan geen verbinding maken met de server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendInvite = async (u) => {
    setInvitingUserId(u.id);
    try {
      const res = await fetch(`/api/users/${u.id}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          userId: currentUser?.id,
          callerRole: currentUser?.role
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.user) {
          setUsers(prev => prev.map(item => item.id === data.user.id ? data.user : item));
        }
        showBanner(data.message || `Uitnodigingsmail verstuurd naar ${u.email}.`, 'success');
      } else {
        showBanner(data.error || 'Versturen van uitnodigingsmail mislukt.', 'warning');
      }
    } catch (err) {
      console.error(err);
      showBanner('Kan geen verbinding maken met de server.', 'warning');
    } finally {
      setInvitingUserId(null);
    }
  };

  const handleDeleteUser = async (u) => {
    if (u.id === currentUser?.id) return;
    if (!window.confirm(`Weet u zeker dat u gebruiker "${u.name}" (${u.email}) definitief wilt verwijderen?`)) {
      return;
    }

    try {
      const params = new URLSearchParams({
        userId: String(currentUser?.id || ''),
        role: String(currentUser?.role || 'medewerker')
      });
      const res = await fetch(`/api/users/${u.id}?${params.toString()}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(prev => prev.filter(item => item.id !== u.id));
        showBanner(data.message || 'Gebruiker verwijderd.', 'success');
      } else {
        alert(data.error || 'Verwijderen mislukt.');
      }
    } catch (err) {
      console.error(err);
      alert('Kan geen verbinding maken met de server.');
    }
  };

  if (!isStaff) {
    return (
      <div style={{ padding: '60px 24px', textAlign: 'center', color: '#475569' }}>
        Geen toegang tot gebruikersbeheer.
      </div>
    );
  }

  const staffCount = users.filter(u => u.role === 'medewerker' || u.role === 'admin').length;
  const clientCount = users.filter(u => u.role === 'klant').length;

  const filteredUsers = users.filter(u => {
    if (roleFilter === 'staff' && !(u.role === 'medewerker' || u.role === 'admin')) return false;
    if (roleFilter === 'klant' && u.role !== 'klant') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (u.name || '').toLowerCase().includes(q);
      const matchEmail = (u.email || '').toLowerCase().includes(q);
      const matchProj = (u.projects || []).some(p => (p.company || '').toLowerCase().includes(q));
      return matchName || matchEmail || matchProj;
    }
    return true;
  });

  const filteredModalProjects = projects.filter(p => {
    if (!projectSearch.trim()) return true;
    const q = projectSearch.toLowerCase();
    return (p.company || '').toLowerCase().includes(q) || (p.name || '').toLowerCase().includes(q);
  });

  return (
    <div className="fade-in page-shell" style={{ padding: '32px 36px 64px', display: 'flex', flexDirection: 'column', gap: '22px', backgroundColor: '#F6F6F9', minHeight: '100%' }}>
      <div style={{ maxWidth: '1120px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '22px' }}>

        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ flex: '1 1 240px', minWidth: 0 }}>
            <h2 style={{ fontSize: 'clamp(22px, 4vw, 28px)', fontWeight: 600, color: '#1C1B22', letterSpacing: '-0.02em', margin: 0 }}>
              Gebruikers en toegang
            </h2>
            <p style={{ color: '#5E5C6E', fontSize: '14px', margin: '5px 0 0 0' }}>
              Voeg medewerkers toe voor volledig beheer of maak klantaccounts aan die uitsluitend hun eigen project zien.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => openCreateModal('klant')}
              style={{
                backgroundColor: '#FFFFFF',
                color: '#2B2A33',
                border: '1px solid #DAD8E5',
                borderRadius: '10px',
                padding: '9px 15px',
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
              <Building2 size={15} style={{ color: '#440099' }} />
              Klant toevoegen
            </button>
            <button
              type="button"
              onClick={() => openCreateModal('medewerker')}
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
              <UserPlus size={15} />
              Medewerker toevoegen
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div style={{
            padding: '12px 18px',
            borderRadius: '12px',
            backgroundColor: bannerType === 'warning' ? '#FFF7E8' : '#EAF6F0',
            border: bannerType === 'warning' ? '1px solid #F1DDB3' : '1px solid #BFE3D0',
            color: bannerType === 'warning' ? '#4A3300' : '#0B5E43',
            fontSize: '13px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{bannerType === 'warning' ? '⚠ ' : '✓ '}{bannerMsg}</span>
            <button type="button" onClick={() => setBannerMsg(null)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer' }}>
              <X size={15} />
            </button>
          </div>
        )}

        {/* KPI Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: '14px' }}>
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E5EE', borderRadius: '12px', padding: '18px 20px' }}>
            <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Totaal accounts</div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
              {users.length}
            </div>
            <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>Actieve logins in GEO Wizard</div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E5EE', borderRadius: '12px', padding: '18px 20px' }}>
            <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Medewerkers en beheerders</div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
              {staffCount}
            </div>
            <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>Toegang tot alle projecten en instellingen</div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E5EE', borderRadius: '12px', padding: '18px 20px' }}>
            <div style={{ fontSize: '13px', color: '#5E5C6E' }}>Klantaccounts</div>
            <div style={{ fontSize: '30px', fontWeight: 600, color: '#1C1B22', marginTop: '6px', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
              {clientCount}
            </div>
            <div style={{ fontSize: '12.5px', color: '#6B6979', marginTop: '6px' }}>Afgeschermd tot alleen eigen project(en)</div>
          </div>
        </div>

        {/* Filters & Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `Alle · ${users.length}` },
              { id: 'staff', label: `Medewerkers · ${staffCount}` },
              { id: 'klant', label: `Klanten · ${clientCount}` }
            ].map(tab => {
              const active = roleFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: '10px',
                    fontSize: '13px',
                    fontWeight: 500,
                    backgroundColor: active ? '#440099' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#2B2A33',
                    border: active ? '1px solid #440099' : '1px solid #DAD8E5',
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mobile-full-width" style={{ position: 'relative', flex: '1 1 260px', maxWidth: '320px' }}>
            <Search size={15} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#8C8A99' }} />
            <input
              type="text"
              placeholder="Filter op naam, e-mail of project"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                height: '38px',
                padding: '0 14px 0 36px',
                borderRadius: '10px',
                border: '1px solid #DAD8E5',
                backgroundColor: '#FFFFFF',
                color: '#1C1B22',
                fontSize: '13px',
                outline: 'none'
              }}
            />
          </div>
        </div>

        {/* Users Table */}
        <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E6E5EE', borderRadius: '12px', overflow: 'hidden' }}>
          {loading ? (
            <div style={{ padding: '48px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '10px', color: '#5E5C6E', fontSize: '13px' }}>
              <Loader2 size={18} className="spin" style={{ color: '#440099' }} /> Gebruikers laden...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div style={{ padding: '48px', textAlign: 'center', color: '#5E5C6E', fontSize: '13.5px' }}>
              Geen gebruikers gevonden voor deze selectie.
            </div>
          ) : (
            <div className="table-scroll-x">
              <table style={{ width: '100%', minWidth: '640px', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#FAFAFC', borderBottom: '1px solid #E6E5EE', textAlign: 'left', color: '#5E5C6E', fontSize: '12px' }}>
                    <th style={{ padding: '12px 18px', fontWeight: 500 }}>Gebruiker</th>
                    <th style={{ padding: '12px 18px', fontWeight: 500 }}>Rol</th>
                    <th style={{ padding: '12px 18px', fontWeight: 500 }}>Projecttoegang</th>
                    <th style={{ padding: '12px 18px', fontWeight: 500, textAlign: 'right' }}>Acties</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u, uIdx) => {
                    const isSelf = u.id === currentUser?.id;
                    const isUserStaff = u.role === 'medewerker' || u.role === 'admin';

                    return (
                      <tr key={u.id} style={{ borderBottom: uIdx < filteredUsers.length - 1 ? '1px solid #EEEDF3' : 'none' }}>
                        <td style={{ padding: '14px 18px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '34px',
                              height: '34px',
                              borderRadius: '50%',
                              backgroundColor: isUserStaff ? '#1C1B22' : '#F4F1FD',
                              color: isUserStaff ? '#FFFFFF' : '#440099',
                              border: isUserStaff ? 'none' : '1px solid #DCD7FA',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontWeight: 600,
                              fontSize: '13px',
                              flexShrink: 0
                            }}>
                              {(u.name || u.email || 'U')[0].toUpperCase()}
                            </div>
                            <div>
                              <div style={{ fontWeight: 500, color: '#1C1B22', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                {u.name}
                                {isSelf && (
                                  <span style={{ fontSize: '11px', padding: '1px 8px', borderRadius: '999px', backgroundColor: '#F6F6F9', border: '1px solid #E6E5EE', color: '#5E5C6E', fontWeight: 500 }}>
                                    Jij
                                  </span>
                                )}
                                {u.invitation_pending && (
                                  <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '999px', backgroundColor: '#F4F1FD', border: '1px solid #DCD7FA', color: '#440099', fontWeight: 500 }}>
                                    Uitnodiging verstuurd
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '12px', color: '#6B6979' }}>{u.email}</div>
                            </div>
                          </div>
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          {u.role === 'admin' ? (
                            <span style={{
                              fontSize: '12px',
                              fontWeight: 500,
                              padding: '3px 10px',
                              borderRadius: '999px',
                              backgroundColor: '#F4F1FD',
                              color: '#440099',
                              border: '1px solid #DCD7FA',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px'
                            }}>
                              <Shield size={12} style={{ color: '#440099' }} /> Beheerder
                            </span>
                          ) : u.role === 'medewerker' ? (
                            <span style={{
                              fontSize: '12px',
                              fontWeight: 500,
                              padding: '3px 10px',
                              borderRadius: '999px',
                              backgroundColor: '#FAFAFC',
                              color: '#2B2A33',
                              border: '1px solid #E6E5EE',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px'
                            }}>
                              <Users size={12} style={{ color: '#440099' }} /> Medewerker
                            </span>
                          ) : (
                            <span style={{
                              fontSize: '12px',
                              fontWeight: 500,
                              padding: '3px 10px',
                              borderRadius: '999px',
                              backgroundColor: '#FFFFFF',
                              color: '#5E5C6E',
                              border: '1px solid #E6E5EE',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px'
                            }}>
                              <LockKeyhole size={12} style={{ color: '#6B6979' }} /> Klant
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '14px 18px' }}>
                          {isUserStaff ? (
                            <span style={{ fontSize: '12.5px', color: '#5E5C6E', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                              <Globe size={14} style={{ color: '#440099' }} /> Alle projecten
                            </span>
                          ) : (u.projects && u.projects.length > 0) ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                              {u.projects.map(p => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => onSelectClient && onSelectClient(p.company)}
                                  title={`Open project ${p.company}`}
                                  style={{
                                    fontSize: '12px',
                                    fontWeight: 500,
                                    padding: '4px 11px',
                                    borderRadius: '999px',
                                    backgroundColor: '#EAF6F0',
                                    color: '#0B5E43',
                                    border: 'none',
                                    cursor: onSelectClient ? 'pointer' : 'default',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '5px'
                                  }}
                                >
                                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#12805C' }} />
                                  {p.company}
                                  {onSelectClient && <ExternalLink size={11} />}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '12.5px', color: '#B42318', fontWeight: 500 }}>
                              Geen project gekoppeld
                            </span>
                          )}
                        </td>

                        <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => handleResendInvite(u)}
                              disabled={invitingUserId === u.id}
                              title="Stuur uitnodigingsmail zodat gebruiker zelf wachtwoord kan instellen"
                              style={{
                                padding: '6px 11px',
                                borderRadius: '10px',
                                border: '1px solid #DAD8E5',
                                backgroundColor: '#FFFFFF',
                                color: '#440099',
                                fontSize: '12px',
                                fontWeight: 500,
                                cursor: invitingUserId === u.id ? 'wait' : 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                            >
                              {invitingUserId === u.id ? <Loader2 size={12} className="spin" /> : <Send size={12} />}
                              Uitnodigen
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(u)}
                              title="Gebruiker of projecttoegang bewerken"
                              style={{
                                padding: '6px 11px',
                                borderRadius: '10px',
                                border: '1px solid #DAD8E5',
                                backgroundColor: '#FFFFFF',
                                color: '#2B2A33',
                                fontSize: '12px',
                                fontWeight: 500,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                            >
                              <Edit2 size={12} style={{ color: '#440099' }} /> Bewerken
                            </button>
                            {!isSelf && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u)}
                                title="Gebruiker verwijderen"
                                style={{
                                  padding: '6px 9px',
                                  borderRadius: '10px',
                                  border: '1px solid #DAD8E5',
                                  backgroundColor: '#FFFFFF',
                                  color: '#6B6979',
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.color = '#B42318'; e.currentTarget.style.borderColor = '#FECACA'; e.currentTarget.style.backgroundColor = '#FEF2F2'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.color = '#6B6979'; e.currentTarget.style.borderColor = '#DAD8E5'; e.currentTarget.style.backgroundColor = '#FFFFFF'; }}
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit User Modal */}
      {modalOpen && (
        <div className="modal-overlay-responsive" style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '20px'
        }}>
          <div className="modal-card-responsive" style={{
            width: '100%',
            maxWidth: '540px',
            maxHeight: '90vh',
            overflowY: 'auto',
            backgroundColor: '#ffffff',
            borderRadius: '16px',
            padding: '28px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            position: 'relative'
          }}>
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              style={{ position: 'absolute', top: '20px', right: '20px', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer' }}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: '20px', fontWeight: 800, color: '#111827', fontFamily: "'Outfit', sans-serif", margin: '0 0 4px 0' }}>
              {editingUser ? 'Gebruiker bewerken' : 'Nieuwe gebruiker toevoegen'}
            </h3>
            <p style={{ fontSize: '12.5px', color: '#6b7280', margin: '0 0 20px 0' }}>
              Kies de rol en bepaal tot welke omgeving de gebruiker toegang krijgt.
            </p>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Role Selection Cards */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>
                  1. Rol selecteren
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))', gap: '8px' }}>
                  {[
                    { id: 'medewerker', title: 'Medewerker', desc: 'Alle projecten & prompts beheren' },
                    { id: 'klant', title: 'Klant', desc: 'Ziet alleen eigen project' },
                    { id: 'admin', title: 'Admin', desc: 'Volledige rechten' }
                  ].map(rOpt => {
                    const active = role === rOpt.id;
                    return (
                      <button
                        key={rOpt.id}
                        type="button"
                        onClick={() => {
                          setRole(rOpt.id);
                        }}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: active ? '1.5px solid #18181b' : '1px solid #e5e7eb',
                          backgroundColor: active ? '#f8fafc' : '#ffffff',
                          textAlign: 'left',
                          cursor: 'pointer'
                        }}
                      >
                        <div style={{ fontSize: '12.5px', fontWeight: 700, color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span>{rOpt.title}</span>
                          {active && <Check size={13} color="#18181b" />}
                        </div>
                        <div style={{ fontSize: '10.5px', color: '#6b7280', marginTop: '3px', lineHeight: 1.3 }}>
                          {rOpt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Name & Email */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '5px' }}>
                    Naam
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={role === 'klant' ? 'Naam contactpersoon' : 'Naam medewerker'}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '5px' }}>
                    E-mailadres (Login)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Mail size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                    <input
                      type="email"
                      required
                      placeholder={role === 'klant' ? 'klant@bedrijf.nl' : 'naam@saleswizard.nl'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      style={{ width: '100%', padding: '9px 12px 9px 32px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Password / Invitation Option */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>
                  Wachtwoord &amp; Uitnodiging
                </label>

                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: '8px',
                  marginBottom: '10px'
                }}>
                  {editingUser && (
                    <button
                      type="button"
                      onClick={() => { setPasswordMode('keep'); setPassword(''); }}
                      style={{
                        padding: '9px 10px',
                        borderRadius: '8px',
                        border: passwordMode === 'keep' ? '1.5px solid #18181b' : '1px solid #e5e7eb',
                        backgroundColor: passwordMode === 'keep' ? '#f8fafc' : '#ffffff',
                        textAlign: 'left',
                        cursor: 'pointer'
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span>Ongewijzigd</span>
                        {passwordMode === 'keep' && <Check size={13} color="#18181b" />}
                      </div>
                      <div style={{ fontSize: '10.5px', color: '#6b7280', marginTop: '2px', lineHeight: 1.3 }}>
                        Huidig wachtwoord behouden
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => { setPasswordMode('invite'); setPassword(''); }}
                    style={{
                      padding: '9px 10px',
                      borderRadius: '8px',
                      border: passwordMode === 'invite' ? '1.5px solid #440099' : '1px solid #e5e7eb',
                      backgroundColor: passwordMode === 'invite' ? '#faf5ff' : '#ffffff',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, color: passwordMode === 'invite' ? '#440099' : '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Send size={12} /> Uitnodigingsmail
                      </span>
                      {passwordMode === 'invite' && <Check size={13} color="#440099" />}
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#6b7280', marginTop: '2px', lineHeight: 1.3 }}>
                      Zelf wachtwoord laten instellen via e-mail
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPasswordMode('manual')}
                    style={{
                      padding: '9px 10px',
                      borderRadius: '8px',
                      border: passwordMode === 'manual' ? '1.5px solid #18181b' : '1px solid #e5e7eb',
                      backgroundColor: passwordMode === 'manual' ? '#f8fafc' : '#ffffff',
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        <Lock size={12} /> Zelf invullen
                      </span>
                      {passwordMode === 'manual' && <Check size={13} color="#18181b" />}
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#6b7280', marginTop: '2px', lineHeight: 1.3 }}>
                      Handmatig een wachtwoord kiezen
                    </div>
                  </button>
                </div>

                {passwordMode === 'invite' && (
                  <div style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#faf5ff',
                    border: '1px solid #e9d5ff',
                    color: '#581c87',
                    fontSize: '11.5px',
                    lineHeight: 1.45,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '8px'
                  }}>
                    <Mail size={14} style={{ color: '#440099', flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      De {role === 'klant' ? 'klant' : 'medewerker'} ontvangt direct een uitnodigingsmail op <strong>{email.trim() || 'het opgegeven e-mailadres'}</strong> met een persoonlijke link (7 dagen geldig) om zelf een wachtwoord te kiezen.
                    </span>
                  </div>
                )}

                {passwordMode === 'manual' && (
                  <div style={{ position: 'relative' }}>
                    <Lock size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
                    <input
                      type="password"
                      required
                      placeholder="Kies een wachtwoord (minimaal 6 tekens)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={{ width: '100%', padding: '9px 12px 9px 32px', borderRadius: '8px', border: '1px solid #d1d5db', fontSize: '13px' }}
                    />
                  </div>
                )}
              </div>

              {/* Project Assignment (Strictly for Klant!) */}
              {role === 'klant' ? (
                <div style={{
                  padding: '14px',
                  borderRadius: '10px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 700, color: '#1e293b' }}>
                      Gekoppeld project voor deze klant ({selectedProjectIds.length} geselecteerd)
                    </label>
                    <span style={{ fontSize: '10.5px', fontWeight: 600, color: '#475569', backgroundColor: '#f1f5f9', padding: '2px 8px', borderRadius: '6px' }}>
                      Alleen eigen project
                    </span>
                  </div>

                  {projects.length > 5 && (
                    <input
                      type="text"
                      placeholder="Filter projecten..."
                      value={projectSearch}
                      onChange={(e) => setProjectSearch(e.target.value)}
                      style={{ width: '100%', padding: '7px 10px', borderRadius: '6px', border: '1px solid #d1d5db', fontSize: '12px', backgroundColor: '#ffffff' }}
                    />
                  )}

                  {projects.length === 0 ? (
                    <div style={{ fontSize: '12px', color: '#dc2626', padding: '8px 0' }}>
                      Er zijn nog geen projecten aangemaakt. Maak eerst een project aan onder Projects.
                    </div>
                  ) : (
                    <div style={{ maxHeight: '175px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {filteredModalProjects.map(proj => {
                        const checked = selectedProjectIds.includes(proj.id);
                        return (
                          <label
                            key={proj.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              backgroundColor: checked ? '#f8fafc' : '#ffffff',
                              border: checked ? '1px solid #64748b' : '1px solid #e2e8f0',
                              cursor: 'pointer',
                              fontSize: '12.5px'
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleProjectSelection(proj.id)}
                                style={{ width: '15px', height: '15px', accentColor: '#18181b', cursor: 'pointer' }}
                              />
                              <span style={{ fontWeight: 700, color: '#0f172a' }}>{proj.company}</span>
                              {proj.name && <span style={{ color: '#64748b', fontSize: '11.5px' }}>({proj.name})</span>}
                            </div>
                            <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#64748b' }}>
                              {proj.subscription}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  <div style={{ fontSize: '11px', color: '#475569', lineHeight: 1.4 }}>
                    🔒 Deze klant ziet na inloggen <strong>uitsluitend het geselecteerde project</strong> (prompts, nulmeting en rapportages) en heeft geen toegang tot andere klanten of inkoopkosten.
                  </div>
                </div>
              ) : (
                <div style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  color: '#475569',
                  fontSize: '12px'
                }}>
                  Saleswizard medewerkers en beheerders hebben automatisch toegang tot alle projecten, prompts, rapportages en gebruikersbeheer.
                </div>
              )}

              {formError && (
                <div style={{ padding: '10px 12px', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#dc2626', fontSize: '12px', fontWeight: 600 }}>
                  {formError}
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    backgroundColor: '#ffffff',
                    color: '#334155',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  Annuleren
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    padding: '8px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#440099',
                    color: '#ffffff',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: submitting ? 'wait' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {submitting && <Loader2 size={14} className="spin" />}
                  {editingUser
                    ? (passwordMode === 'invite' ? 'Opslaan & uitnodiging sturen' : 'Wijzigingen opslaan')
                    : (passwordMode === 'invite' ? 'Aanmaken & uitnodiging sturen' : 'Gebruiker aanmaken')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
