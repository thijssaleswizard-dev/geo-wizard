import React from 'react';
import { Head } from '@inertiajs/react';
import PortalLogin from '@/Components/Login';

export default function Login({ status }) {
  return (
    <>
      <Head title="Inloggen - GEO-Wizard" />
      <PortalLogin
        initialMode="login"
        initialStatus={status || ''}
        onLogin={(user) => {
          localStorage.setItem('geo_wizard_user', JSON.stringify(user));
          window.location.href = '/';
        }}
      />
    </>
  );
}
