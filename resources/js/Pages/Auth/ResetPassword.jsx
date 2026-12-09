import React, { useState } from 'react';
import { Head } from '@inertiajs/react';
import { Lock, Mail, ArrowRight, ArrowLeft, Loader2, Eye, EyeOff, CheckCircle } from 'lucide-react';

export default function ResetPassword({ token, email: initialEmail = '', isInvite = false }) {
  const [email, setEmail] = useState(initialEmail || '');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email.trim()) {
      setError('Vul je e-mailadres in.');
      return;
    }
    if (password.length < 6) {
      setError('Kies een wachtwoord van minimaal 6 tekens.');
      return;
    }
    if (password !== passwordConfirmation) {
      setError('De ingevoerde wachtwoorden komen niet overeen.');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          token,
          email: email.trim(),
          password,
          password_confirmation: passwordConfirmation,
          invite: Boolean(isInvite)
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || 'Het instellen van het wachtwoord is mislukt.');
        setLoading(false);
        return;
      }

      setSuccessMsg(data.message || 'Je wachtwoord is opgeslagen.');

      if (data.autoLogin && data.user) {
        localStorage.setItem('geo_wizard_user', JSON.stringify(data.user));
        if (data.user.role === 'klant') {
          localStorage.setItem('geo_wizard_active_workspace', data.user.company);
          localStorage.setItem('geo_wizard_active_tab', 'overview');
        } else {
          localStorage.removeItem('geo_wizard_active_workspace');
          localStorage.setItem('geo_wizard_active_tab', 'client_admin');
        }
        setTimeout(() => {
          window.location.href = '/';
        }, 900);
      } else {
        localStorage.removeItem('geo_wizard_user');
        setTimeout(() => {
          window.location.href = `/?password_reset=success&email=${encodeURIComponent(email.trim())}`;
        }, 1100);
      }
    } catch (err) {
      console.error('Reset password network error:', err);
      setError('Kan geen verbinding maken met de server. Probeer het opnieuw.');
      setLoading(false);
    }
  };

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
      width: '100vw',
      minHeight: '100vh',
      backgroundColor: '#F6F6F9',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '36px 20px',
      overflowY: 'auto',
      boxSizing: 'border-box',
      gap: '20px'
    }}>
      <Head title={isInvite ? 'Wachtwoord instellen - GEO-Wizard' : 'Nieuw wachtwoord - GEO-Wizard'} />

      <div className="fade-in" style={{
        width: '100%',
        maxWidth: '430px',
        backgroundColor: '#FFFFFF',
        border: '1px solid #E6E5EE',
        borderRadius: '14px',
        padding: '36px 34px',
        boxShadow: '0 2px 10px rgba(28, 27, 34, 0.03)',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
        boxSizing: 'border-box'
      }}>
        {/* Logo & Heading */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textAlign: 'center' }}>
          <img
            src="/images/saleswizard-logo.png"
            alt="SalesWizard"
            style={{ height: '30px', width: 'auto', objectFit: 'contain', marginBottom: '4px' }}
          />

          {isInvite && (
            <span style={{
              padding: '3px 11px',
              borderRadius: '999px',
              backgroundColor: '#F4F1FD',
              border: '1px solid #DCD7FA',
              color: '#440099',
              fontSize: '12px',
              fontWeight: 500
            }}>
              Uitnodiging accepteren
            </span>
          )}

          <h1 style={{
            color: '#1C1B22',
            fontSize: '22px',
            fontWeight: 600,
            letterSpacing: '-0.02em',
            margin: '2px 0 0 0'
          }}>
            {isInvite ? 'Stel je wachtwoord in' : 'Nieuw wachtwoord kiezen'}
          </h1>

          <p style={{ color: '#5E5C6E', fontSize: '13.5px', lineHeight: 1.5, margin: 0 }}>
            {isInvite
              ? 'Kies een persoonlijk wachtwoord om jouw SalesWizard GEO-Wizard account te activeren.'
              : 'Voer hieronder een nieuw wachtwoord in voor jouw GEO-Wizard account.'}
          </p>
        </div>

        {successMsg && (
          <div style={{
            backgroundColor: '#EAF6F0',
            border: '1px solid #BFE3D0',
            borderRadius: '10px',
            padding: '12px 14px',
            color: '#0B5E43',
            fontSize: '13px',
            lineHeight: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle size={16} style={{ color: '#12805C', flexShrink: 0 }} />
            <span>{successMsg} Je wordt doorgestuurd...</span>
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            borderRadius: '10px',
            padding: '12px 14px',
            color: '#B42318',
            fontSize: '13px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <span>{error}</span>
            <a
              href="/?forgot=1"
              style={{ color: '#440099', fontWeight: 500, textDecoration: 'underline', fontSize: '12.5px' }}
            >
              Nieuwe herstellink aanvragen &rarr;
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
              E-mailadres
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="naam@bedrijf.nl"
                disabled={loading || Boolean(successMsg)}
                required
                style={inputBaseStyle}
                onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
              Nieuw wachtwoord (min. 6 tekens)
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kies een veilig wachtwoord"
                disabled={loading || Boolean(successMsg)}
                autoFocus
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '13px', fontWeight: 500, color: '#2B2A33' }}>
              Bevestig wachtwoord
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)', color: '#7D7896' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="Herhaal je wachtwoord"
                disabled={loading || Boolean(successMsg)}
                required
                style={inputBaseStyle}
                onFocus={(e) => { e.currentTarget.style.borderColor = '#440099'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = '#DAD8E5'; }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(successMsg)}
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
              cursor: (loading || Boolean(successMsg)) ? 'not-allowed' : 'pointer',
              opacity: (loading || Boolean(successMsg)) ? 0.72 : 1,
              border: 'none',
              width: '100%',
              fontSize: '14px',
              transition: 'background-color 0.14s ease'
            }}
            onMouseEnter={(e) => { if (!(loading || Boolean(successMsg))) e.currentTarget.style.backgroundColor = '#36007A'; }}
            onMouseLeave={(e) => { if (!(loading || Boolean(successMsg))) e.currentTarget.style.backgroundColor = '#440099'; }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                Opslaan...
              </>
            ) : (
              <>
                {isInvite ? 'Wachtwoord opslaan en activeren' : 'Nieuw wachtwoord opslaan'}
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div style={{
          textAlign: 'center',
          borderTop: '1px solid #EEEDF3',
          paddingTop: '16px'
        }}>
          <a
            href="/"
            style={{
              color: '#440099',
              fontWeight: 500,
              fontSize: '13px',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <ArrowLeft size={14} />
            Naar het inlogscherm
          </a>
        </div>
      </div>

      <span style={{ fontSize: '12px', color: '#8C8A99' }}>
        &copy; {new Date().getFullYear()} SalesWizard &middot; GEO-Wizard
      </span>
    </div>
  );
}
