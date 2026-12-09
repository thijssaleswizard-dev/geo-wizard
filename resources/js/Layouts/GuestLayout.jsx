import { Link } from '@inertiajs/react';

export default function GuestLayout({ children }) {
  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#F6F6F9',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '32px 20px',
      gap: '20px'
    }}>
      <Link href="/" style={{ display: 'inline-flex', alignItems: 'center' }}>
        <img
          src="/images/saleswizard-logo.png"
          alt="SalesWizard"
          style={{ height: '30px', width: 'auto', objectFit: 'contain' }}
        />
      </Link>

      <div style={{
        width: '100%',
        maxWidth: '430px',
        backgroundColor: '#FFFFFF',
        border: '1px solid #E6E5EE',
        borderRadius: '14px',
        padding: '32px',
        boxShadow: '0 2px 10px rgba(28, 27, 34, 0.03)'
      }}>
        {children}
      </div>
    </div>
  );
}
