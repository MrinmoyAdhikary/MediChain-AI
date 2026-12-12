import React from 'react';

export default function TopNavbar({ patient, onSignOut }) {
  const name = patient?.name || 'Jordan';
  const patientId = patient?.patientId || 'MC-8942';
  const isOnline = patient?.portalOnline ?? true;

  return (
    <header className="top-navbar">
      <div className="top-navbar-inner">
        <div className="brand-group">
          <span className="brand-title">MediChain AI</span>
          <span className="brand-divider" aria-hidden="true">|</span>
          <span className="brand-subtitle">Patient Health Portal</span>
          <span className="status-badge">
            <span className="status-dot" aria-hidden="true" />
            {isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="user-profile">
          <div className="user-avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor" width="22" height="22">
              <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.33 0-10 1.67-10 5v2h20v-2c0-3.33-6.67-5-10-5z" />
            </svg>
          </div>
          <div className="user-meta">
            <div className="user-greeting">
              Welcome back, <strong>{name}</strong>
            </div>
            <div className="user-id">(Patient ID: {patientId})</div>
          </div>
        </div>
        <button className="sign-out-button" type="button" onClick={onSignOut}>Sign out</button>
      </div>
    </header>
  );
}
