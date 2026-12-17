import React, { useState, useEffect } from 'react';
import {
  User, Lock, ArrowRight, ArrowLeft, Loader2,
  Building, Mail, Sparkles, Check, CheckCircle, Eye, EyeOff
} from 'lucide-react';

export default function Login({ onLogin, initialMode = 'login', initialStatus = '' }) {
  const [mode, setMode] = useState(initialMode === 'forgot' ? 'forgot' : (initialMode === 'register' ? 'register' : 'login'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [selectedPackage, setSelectedPackage] = useState('pro');
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState(initialStatus || '');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const isForgot = mode === 'forgot';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('password_reset') === 'success') {
      setStatusMsg('Je wachtwoord is ingesteld. Je kunt nu inloggen.');
      if (params.get('email')) {
        setEmail(params.get('email'));
      }
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (params.get('forgot') === '1') {
      setMode('forgot');
    }
  }, []);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setStatusMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');

    if (isForgot) {
      if (!email.trim()) {
        setError('Vul je e-mailadres in.');
        return;
      }
      setLoading(true);
      try {
        const response = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ email: email.trim() })
        });
        const data = await response.json();

        if (!response.ok || !data.success) {
          setError(data.error || 'Kon geen herstelmail versturen.');
          setLoading(false);
          return;
        }

        setStatusMsg(data.message || 'Als dit e-mailadres bekend is, ontvang je binnen enkele minuten een herstellink.');
        setLoading(false);
      } catch (err) {
        console.error('Forgot password network error:', err);
        setError('Kan geen verbinding maken met de server. Probeer het later opnieuw.');
        setLoading(false);
      }
      return;
    }

    if (isRegister) {
      if (!email || !password || !username || !companyName) {
        setError('Vul alle velden in om te registreren.');
        return;
      }
      setLoading(true);

      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            username,
            email,
            password,
            companyName,
            subscriptionKey: selectedPackage
          })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          setError(data.error || 'Registratie mislukt.');
          setLoading(false);
          return;
        }

        setLoading(false);
        window.location.href = data.checkoutUrl;
      } catch (err) {
        console.error('Registration network error:', err);
        setError('Kan geen verbinding maken met de server. Controleer of de backend draait.');
        setLoading(false);
      }
    } else {
      if (!email || !password) {
        setError('Vul je e-mailadres en wachtwoord in om in te loggen.');
        return;
      }
      setLoading(true);

      try {
        const response = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (response.status === 402 && data.needs_payment) {
          setError(data.error || 'Rond de betaling af.');
          setTimeout(() => {
            window.location.href = data.checkoutUrl;
          }, 1500);
          return;
        }

        if (!response.ok || !data.success) {
          setError(data.error || 'Ongeldige inloggegevens.');
          setLoading(false);
          return;
        }

        setLoading(false);
        if (onLogin) {
          onLogin(data.user);
        } else {
          localStorage.setItem('geo_wizard_user', JSON.stringify(data.user));
          window.location.href = '/';
        }
      } catch (err) {
        console.error('Auth network error:', err);
        setError('Kan geen verbinding maken met de server. Controleer of de backend draait.');
        setLoading(false);
      }
    }
  };

  const packagesInfo = [
    {
      key: 'starter',
      name: 'AI Starter',
      price: '195',
      setup: '750',
      features: [
        '0-meting AI-zichtbaarheid',
        'AI-strategie',
        'Monitoring 15 prompts',
        '1 paginaoptimalisatie p/m',
        'AI-zichtbaarheidsrapport',
        '1 backlink p/m',
        'Max 1,5 uur support p/m',
        'Jaarlijkse evaluatie'
      ]
    },
    {
      key: 'pro',
      name: 'AI Pro',
      price: '350',
      setup: '750',
      features: [
        '0-meting AI-zichtbaarheid',
        'AI-strategie',
        'Monitoring 30 prompts',
        '1 paginaoptimalisatie p/m',
        '1 FAQ-sectie p/m',
        '1 post/pagina extra p/m',
        'AI-zichtbaarheidsrapport',
        '2 backlinks p/m',
        'Max 4 uur support p/m',
        'Halfjaarlijkse evaluatie'
      ],
      popular: true
    },
    {
      key: 'top',
      name: 'AI Enterprise',
      price: '700',
      setup: '750',
      features: [
        '0-meting AI-zichtbaarheid',
        'AI-strategie',
        'Monitoring 60 prompts',
        '2 paginaoptimalisaties p/m',
        '2 FAQ-secties p/m',
        '2 posts/pagina\'s p/m',
        'AI-zichtbaarheidsrapport',
        '4 backlinks p/m',
        'Max 8 uur support p/m',
        'Kwartaalevaluatie'
      ]
    }
  ];

  const headerTitle = isForgot
    ? 'Wachtwoord herstellen'
    : (isRegister ? 'Start met GEO-Wizard' : 'Inloggen bij GEO-Wizard');

  const headerSubtitle = isForgot
    ? 'Vul je e-mailadres in en ontvang direct een link om een nieuw wachtwoord in te stellen.'
    : (isRegister
      ? 'Kies een pakket en activeer jouw AI-zichtbaarheidsdashboard.'
      : 'Bekijk hoe vaak AI-assistenten jouw merk noemen en aanbevelen.');

  const inputBaseStyle = {
    width: '100%',
    height: '42px',
    paddingLeft: '38px',
    paddingRight: '14px',
    backgroundColor: '#FFFFFF',
    border: '1px solid #DAD8E5',
    color: '#1C1B22',
    borderRadius: '10px',
    fontSize: '13.5px',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.14s ease'
  };

  return (
    <div style={{
      width: '100%',
      minHeight: '100dvh',
      backgroundColor: '#F6F6F9',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 14px',
      boxSizing: 'border-box',
      gap: '20px'
    }}>
      <div className="fade-in auth-card-responsive" style={{
        width: '100%',
        maxWidth: isRegister ? '980px' : '430px',
        backgroundColor: '#FFFFFF',
        border: '1px solid #E6E5EE',
        borderRadius: '14px',
        padding: '36px 34px',
        boxShadow: '0 2px 10px rgba(28, 27, 34, 0.03)',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
        boxSizing: 'border-box',
        transition: 'max-width 0.3s ease'
      }}>
        {/* Official Logo & Heading */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textAlign: 'center' }}>
          <img
            src="/images/saleswizard-logo.png"
            alt="SalesWizard"
            style={{ height: '30px', width: 'auto', objectFit: 'contain', marginBottom: '6px' }}
          />

          <h1 style={{
            color: '#1C1B22',
            fontSize: '22px',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            margin: 0
          }}>
            {headerTitle}
          </h1>

          <p style={{ color: '#5E5C6E', fontSize: '13.5px', lineHeight: 1.5, margin: 0 }}>
            {headerSubtitle}
          </p>
        </div>

        {/* Success / Status alert */}
        {statusMsg && (
          <div style={{
            backgroundColor: '#EAF6F0',
            border: '1px solid #BFE3D0',
            borderRadius: '10px',
            padding: '12px 14px',
            color: '#0B5E43',
            fontSize: '13px',
            lineHeight: 1.5,
            display: 'flex',
            alignItems: 'flex-start',
            gap: '9px'
          }}>
            <CheckCircle size={16} style={{ color: '#12805C', flexShrink: 0, marginTop: '2px' }} />
            <span>{statusMsg}</span>
          </div>
        )}

        {/* Error alert */}
        {error && (
          <div style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '10px',
            padding: '11px 14px',
            color: '#B42318',
            fontSize: '13px',
            lineHeight: 1.45
          }}>
            {error}
          </div>
        )}

        {/* Main form and package selector container */}
        <form onSubmit={handleSubmit} style={{
          display: 'flex',
          flexDirection: isRegister ? 'row' : 'column',
          gap: '28px',
          flexWrap: 'wrap'
        }}>
          {/* Form Fields */}
          <div style={{
            flex: '1 1 260px',
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            gap: '15px'
          }}>
            {isRegister && (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
                    Bedrijfsnaam of domein
                  </label>
                  <div style={{ position: 'relative' }}>
                    <Building size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
                    <input
                      type="text"
                      placeholder="Jouw Bedrijf B.V."
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      disabled={loading}
                      required
                      style={inputBaseStyle}
                      onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
                      onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
                    Contactpersoon
                  </label>
                  <div style={{ position: 'relative' }}>
                    <User size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
                    <input
                      type="text"
                      placeholder="Voor- en achternaam"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={loading}
                      required
                      style={inputBaseStyle}
                      onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
                      onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
                    />
                  </div>
                </div>
              </>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
                E-mailadres
              </label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
                <input
                  type="email"
                  placeholder="naam@bedrijf.nl"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  required
                  style={inputBaseStyle}
                  onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
                />
              </div>
            </div>

            {!isForgot && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
                    Wachtwoord
                  </label>
                  {!isRegister && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      style={{
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        fontSize: '12.5px',
                        fontWeight: 500,
                        color: '#440099',
                        cursor: 'pointer'
                      }}
                    >
                      Wachtwoord vergeten?
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    required
                    style={{ ...inputBaseStyle, paddingRight: '40px' }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    title={showPassword ? 'Wachtwoord verbergen' : 'Wachtwoord tonen'}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#6B6979',
                      background: 'none',
                      border: 'none',
                      padding: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      cursor: 'pointer'
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: '6px',
                height: '42px',
                backgroundColor: '#440099',
                color: '#FFFFFF',
                fontWeight: 500,
                padding: '0 18px',
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.72 : 1,
                border: 'none',
                width: '100%',
                fontSize: '14px',
                transition: 'background-color 0.14s ease'
              }}
              onMouseEnter={(e) => { if (!loading) e.currentTarget.style.backgroundColor = '#36007A'; }}
              onMouseLeave={(e) => { if (!loading) e.currentTarget.style.backgroundColor = '#440099'; }}
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  Verwerken...
                </>
              ) : isForgot ? (
                <>
                  Herstellink versturen
                  <ArrowRight size={16} />
                </>
              ) : (
                <>
                  {isRegister ? 'Registreren en betalen' : 'Inloggen'}
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>

          {/* Package Selector (Only shown in register mode) */}
          {isRegister && (
            <div style={{
              flex: '1 1 300px',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '12px'
            }}>
              <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
                Kies een GEO-pakket
              </label>

              <div style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '10px'
              }}>
                {packagesInfo.map((p) => {
                  const isSelected = selectedPackage === p.key;
                  return (
                    <div
                      key={p.key}
                      onClick={() => setSelectedPackage(p.key)}
                      style={{
                        border: isSelected ? '1.5px solid #440099' : '1px solid #E6E5EE',
                        backgroundColor: isSelected ? '#FAF9FE' : '#FFFFFF',
                        borderRadius: '12px',
                        padding: '15px 16px',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        transition: 'all 0.14s ease'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <div style={{
                            width: '16px',
                            height: '16px',
                            borderRadius: '50%',
                            border: isSelected ? '5px solid #440099' : '1.5px solid #C9C7D4',
                            backgroundColor: '#FFFFFF',
                            boxSizing: 'border-box',
                            flexShrink: 0
                          }} />
                          <span style={{ fontWeight: 600, color: '#1C1B22', fontSize: '14.5px' }}>{p.name}</span>
                          {p.popular && (
                            <span style={{
                              backgroundColor: '#F4F1FD',
                              border: '1px solid #DCD7FA',
                              color: '#440099',
                              fontSize: '11px',
                              fontWeight: 500,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              flexShrink: 0
                            }}>
                              <Sparkles size={11} />
                              Meest gekozen
                            </span>
                          )}
                        </div>
                        <div style={{ textAlign: 'right', flexShrink: 0 }}>
                          <span style={{ fontSize: '16px', fontWeight: 600, color: '#1C1B22' }}>€ {p.price} / mnd</span>
                          <div style={{ fontSize: '11px', color: '#6B6979' }}>€ {p.setup} opstartkosten</div>
                        </div>
                      </div>

                      <div style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '6px 12px',
                        marginTop: '2px',
                        borderTop: '1px solid #EEEDF3',
                        paddingTop: '8px'
                      }}>
                        {p.features.slice(0, 4).map((f, idx) => (
                          <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px', color: '#5E5C6E' }}>
                            <Check size={12} style={{ color: '#12805C' }} />
                            {f}
                          </div>
                        ))}
                        {p.features.length > 4 && (
                          <div style={{ fontSize: '12px', color: '#440099', fontWeight: 500 }}>
                            + {p.features.length - 4} meer
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </form>

        {/* Bottom navigation toggle */}
        <div style={{
          textAlign: 'center',
          borderTop: '1px solid #EEEDF3',
          paddingTop: '16px',
          fontSize: '13px',
          color: '#5E5C6E'
        }}>
          {isForgot ? (
            <button
              type="button"
              onClick={() => switchMode('login')}
              style={{
                background: 'none',
                border: 'none',
                color: '#440099',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '13px'
              }}
            >
              <ArrowLeft size={14} />
              Terug naar inloggen
            </button>
          ) : isRegister ? (
            <>
              Heb je al een account?{' '}
              <button
                type="button"
                onClick={() => switchMode('login')}
                style={{ background: 'none', border: 'none', padding: 0, color: '#440099', fontWeight: 500, cursor: 'pointer', fontSize: '13px' }}
              >
                Log hier in
              </button>
            </>
          ) : (
            <>
              Nog geen account?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                style={{ background: 'none', border: 'none', padding: 0, color: '#440099', fontWeight: 500, cursor: 'pointer', fontSize: '13px' }}
              >
                Registreer nu
              </button>
            </>
          )}
        </div>
      </div>

      <span style={{ fontSize: '12px', color: '#8C8A99' }}>
        &copy; {new Date().getFullYear()} SalesWizard &middot; GEO-Wizard
      </span>
    </div>
  );
}
