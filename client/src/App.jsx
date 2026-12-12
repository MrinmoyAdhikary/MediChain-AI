import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useState } from 'react';
import PatientPortalPage from './pages/patient/PatientPortalPage.jsx';
import PatientAuthPage from './pages/patient/PatientAuthPage.jsx';

const AUTH_STORAGE_KEY = 'medichain.patient.session';

function readSession() { try { return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)); } catch { return null; } }

function App() {
  const [session, setSession] = useState(readSession);
  function authenticate(data) { localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data)); setSession(data); }
  function signOut() { localStorage.removeItem(AUTH_STORAGE_KEY); setSession(null); }
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/" replace /> : <PatientAuthPage onAuthenticated={authenticate} />} />
        <Route path="/" element={session ? <PatientPortalPage onSignOut={signOut} /> : <Navigate to="/login" replace />} />
        {/* Future patient and doctor module routes will be mounted here */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
