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
      setError('Vul uw e-mailadres in.');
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

      setSuccessMsg(data.message || 'Uw wachtwoord is opgeslagen!');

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

  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: 'radial-gradient(circle at center, #1f143a 0%, #0b0717 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      overflowY: 'auto',
      boxSizing: 'border-box'
    }}>
      <Head title={isInvite ? 'Wachtwoord instellen - GEO-Wizard' : 'Nieuw wachtwoord - GEO-Wizard'} />

      <div className="fade-in" style={{
        width: '100%',
        maxWidth: '440px',
        backgroundColor: 'rgba(21, 15, 36, 0.78)',
        backdropFilter: 'blur(20px)',
        border: '1px solid rgba(167, 139, 250, 0.15)',
        borderRadius: 'var(--border-radius-lg)',
        padding: '40px 32px',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
        boxSizing: 'border-box'
      }}>
        {/* Logo & Heading */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', textAlign: 'center' }}>
          <div style={{
            width: '48px',
            height: '48px',
            background: 'var(--brand-accent-gradient)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 800,
            fontSize: '28px',
            fontFamily: "'Outfit', sans-serif",
            boxShadow: '0 8px 16px rgba(124, 58, 237, 0.3)'
          }}>
            S
          </div>

          {isInvite && (
            <span style={{
              marginTop: '4px',
              padding: '3px 10px',
              borderRadius: '999px',
              backgroundColor: 'rgba(124, 58, 237, 0.2)',
              border: '1px solid rgba(167, 139, 250, 0.3)',
              color: '#ddd6fe',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.4px',
              textTransform: 'uppercase'
            }}>
              Uitnodiging accepteren
            </span>
          )}

          <h2 style={{
            color: 'white',
            fontSize: '23px',
            fontFamily: "'Outfit', sans-serif",
            fontWeight: 800,
            marginTop: '4px'
          }}>
            {isInvite ? 'Stel uw wachtwoord in' : 'Nieuw wachtwoord kiezen'}
          </h2>

          <p style={{ color: 'rgba(255, 255, 255, 0.62)', fontSize: '13px', lineHeight: 1.5 }}>
            {isInvite
              ? 'Kies zelf een persoonlijk wachtwoord om uw Saleswizard GEO-Wizard account te activeren.'
              : 'Voer hieronder een nieuw wachtwoord in voor uw GEO-Wizard account.'}
          </p>
        </div>

        {successMsg && (
          <div style={{
            backgroundColor: 'rgba(71, 202, 155, 0.14)',
            border: '1px solid rgba(71, 202, 155, 0.35)',
            borderRadius: 'var(--border-radius-sm)',
            padding: '12px 14px',
            color: '#a7f3d0',
            fontSize: '12.5px',
            lineHeight: 1.5,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle size={16} style={{ color: '#47ca9b', flexShrink: 0 }} />
            <span>{successMsg} U wordt doorgestuurd...</span>
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.15)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: 'var(--border-radius-sm)',
            padding: '12px 14px',
            color: '#fca5a5',
            fontSize: '12.5px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}>
            <span>{error}</span>
            <a
              href="/?forgot=1"
              style={{ color: '#ddd6fe', fontWeight: 700, textDecoration: 'underline', fontSize: '12px' }}
            >
              Nieuwe herstellink aanvragen &rarr;
            </a>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.7)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              E-mailadres
            </label>
            <div style={{ position: 'relative' }}>
              <Mail size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="naam@bedrijf.nl"
                disabled={loading || Boolean(successMsg)}
                required
                style={{
                  width: '100%',
                  paddingLeft: '38px',
                  backgroundColor: 'rgba(0,0,0,0.2)',
                  borderColor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  borderRadius: 'var(--border-radius-sm)',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.7)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Nieuw wachtwoord (min. 6 tekens)
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kies een veilig wachtwoord"
                disabled={loading || Boolean(successMsg)}
                autoFocus
                required
                style={{
                  width: '100%',
                  paddingLeft: '38px',
                  paddingRight: '40px',
                  backgroundColor: 'rgba(0,0,0,0.2)',
                  borderColor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  borderRadius: 'var(--border-radius-sm)',
                  boxSizing: 'border-box'
                }}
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
                  color: 'rgba(255,255,255,0.5)',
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
            <label style={{ fontSize: '11px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.7)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Bevestig wachtwoord
            </label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                placeholder="Herhaal uw wachtwoord"
                disabled={loading || Boolean(successMsg)}
                required
                style={{
                  width: '100%',
                  paddingLeft: '38px',
                  backgroundColor: 'rgba(0,0,0,0.2)',
                  borderColor: 'rgba(255,255,255,0.1)',
                  color: 'white',
                  borderRadius: 'var(--border-radius-sm)',
                  boxSizing: 'border-box'
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(successMsg)}
            style={{
              marginTop: '8px',
              backgroundColor: 'var(--brand-primary)',
              color: 'white',
              fontWeight: 700,
              padding: '14px',
              borderRadius: 'var(--border-radius-sm)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(68, 0, 153, 0.3)',
              cursor: (loading || Boolean(successMsg)) ? 'not-allowed' : 'pointer',
              opacity: (loading || Boolean(successMsg)) ? 0.7 : 1,
              border: 'none',
              width: '100%',
              fontSize: '14px'
            }}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="spin" />
                Opslaan...
              </>
            ) : (
              <>
                {isInvite ? 'Wachtwoord opslaan & activeren' : 'Nieuw wachtwoord opslaan'}
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div style={{
          textAlign: 'center',
          borderTop: '1px solid rgba(255,255,255,0.1)',
          paddingTop: '16px'
        }}>
          <a
            href="/"
            style={{
              color: '#a78bfa',
              fontWeight: 700,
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
    </div>
  );
}
