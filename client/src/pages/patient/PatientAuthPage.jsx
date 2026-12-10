import { useState } from 'react';

const EMPTY_REGISTRATION = { firstName: '', lastName: '', phone: '', email: '', dateOfBirth: '', gender: '', password: '' };

export default function PatientAuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState('register');
  const [registration, setRegistration] = useState(EMPTY_REGISTRATION);
  const [login, setLogin] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const values = mode === 'register' ? registration : login;
  function update(field, value) {
    setError('');
    (mode === 'register' ? setRegistration : setLogin)((current) => ({ ...current, [field]: value }));
  }
  function switchMode(nextMode) {
    setMode(nextMode); setError(''); setShowPassword(false);
  }
  async function submit(event) {
    event.preventDefault(); setError(''); setIsSubmitting(true);
    try {
      const response = await fetch(`/api/auth/${mode === 'register' ? 'register' : 'login'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to authenticate.');
      onAuthenticated(data);
    } catch (requestError) { setError(requestError.message); } finally { setIsSubmitting(false); }
  }

  return <main className="auth-page"><section className="auth-card" aria-labelledby="auth-title">
    <div className="auth-kicker"><span>MediChain AI</span><i /> Patient Portal</div>
    <h1 id="auth-title">Welcome to MediChain AI</h1>
    <div className="auth-tabs" role="tablist">
      <button className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')} type="button">Patient Login</button>
      <button className={mode === 'register' ? 'active' : ''} onClick={() => switchMode('register')} type="button">New Registration</button>
    </div>
    <form onSubmit={submit}>
      {mode === 'register' && <>
        <div className="auth-row"><Field placeholder="First Name" value={registration.firstName} onChange={(v) => update('firstName', v)} /><Field placeholder="Last Name" value={registration.lastName} onChange={(v) => update('lastName', v)} /></div>
        <label className="auth-field phone-field"><span>+91</span><input required inputMode="tel" placeholder="Mobile Number" value={registration.phone} onChange={(e) => update('phone', e.target.value)} /></label>
      </>}
      <label className="auth-field"><input required type="email" placeholder="Email Address" value={values.email} onChange={(e) => update('email', e.target.value)} /></label>
      {mode === 'register' && <div className="auth-row"><label className="auth-field"><input required type="date" aria-label="Date of birth" value={registration.dateOfBirth} onChange={(e) => update('dateOfBirth', e.target.value)} /></label><label className="auth-field"><select required aria-label="Gender" value={registration.gender} onChange={(e) => update('gender', e.target.value)}><option value="" disabled>Gender</option><option value="female">Female</option><option value="male">Male</option><option value="non-binary">Non-binary</option><option value="prefer-not-to-say">Prefer not to say</option></select></label></div>}
      <label className="auth-field password-field"><input required minLength="8" type={showPassword ? 'text' : 'password'} placeholder="Password" value={values.password} onChange={(e) => update('password', e.target.value)} /><button type="button" onClick={() => setShowPassword((value) => !value)} aria-label="Toggle password visibility">{showPassword ? 'Hide' : 'Show'}</button></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : mode === 'register' ? 'Create Secure Account' : 'Sign In Securely'}</button>
    </form>
    <p className="auth-switch">{mode === 'register' ? 'Already have an account?' : 'New to MediChain AI?'} <button type="button" onClick={() => switchMode(mode === 'register' ? 'login' : 'register')}>{mode === 'register' ? 'Login here' : 'Create an account'}</button></p>
  </section></main>;
}
function Field({ placeholder, value, onChange }) { return <label className="auth-field"><input required placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} /></label>; }
