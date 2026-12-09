import React from 'react';
import { Head } from '@inertiajs/react';
import PortalLogin from '@/Components/Login';

export default function ForgotPassword({ status }) {
  return (
    <>
      <Head title="Wachtwoord herstellen - GEO-Wizard" />
      <PortalLogin
        initialMode="forgot"
        initialStatus={status || ''}
        onLogin={(user) => {
          localStorage.setItem('geo_wizard_user', JSON.stringify(user));
          window.location.href = '/';
        }}
      />
    </>
  );
}
