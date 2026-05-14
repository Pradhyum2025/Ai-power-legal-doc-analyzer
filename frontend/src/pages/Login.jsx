import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth.js';
import Icon from '../components/Icon.jsx';
import axiosInstance from '../helper/axiosInstance.js';
import * as authApi from '../apis/auth.js';

export default function Login() {
  const { login, token, user, bootstrapping } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'signup'
  const [signupData, setSignupData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (!bootstrapping && (token || user)) {
      navigate(from, { replace: true });
    }
  }, [bootstrapping, token, user, navigate, from]);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    if (!email || !password) {
      return null;
    }

    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      console.log("ERROR:", err);
      const msg = err?.response?.data?.message ||
        err?.message ||
        'Login failed. Please check your credentials.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  async function onSignup(e) {
    e.preventDefault();
    setError('');
    // Basic required-field validation
    if (!signupData.name?.trim() || !signupData.email?.trim() || !signupData.password) {
      setError('Please fill in all required fields');
      return;
    }

    // Password validations
    if (signupData.password !== signupData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (signupData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setSubmitting(true);

    try {
      const parts = signupData.name.trim().split(/\s+/)
      const firstName = parts.shift() || ''
      const lastName = parts.join(' ') || ''

      const payload = {
        firstName,
        lastName,
        occupation: '',
        email: signupData.email.trim(),
        password: signupData.password,
        DOB: new Date().toISOString(),
      }

      const response = await authApi.register(payload)

      if (response?.data?.success) {
        await login(signupData.email.trim(), signupData.password)
        navigate(from, { replace: true })
      } else {
        const msg = response?.data?.message || 'Signup failed. Please try again.'
        setError(msg)
      }
    } catch (err) {
      console.log('Signup error:', err)
      const msg = err?.response?.data?.message || err?.message || 'Signup failed. Please try again.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleSignupChange = (e) => {
    setSignupData({
      ...signupData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-on-surface">
      {/* Left Side: Branding & Features */}
      <div className="hidden md:flex md:w-1/2 bg-primary-container h-full flex-col justify-between p-lg relative overflow-hidden">
        {/* Abstract Background Element */}
        <div className="absolute -top-1/4 -left-1/4 w-full h-full bg-gradient-to-br from-[#10B981]/10 to-transparent rounded-full blur-[100px] pointer-events-none"></div>

        {/* Branding */}
        <div className="z-10 mt-xl">
          <h1 className="font-display-lg text-display-lg text-primary mb-base">LexisGuard</h1>
          <p className="font-headline-md text-headline-md text-on-surface-variant font-normal">
            AI-Powered Legal Document Analysis
          </p>
        </div>

        {/* Features */}
        <div className="z-10 mb-xl flex flex-col gap-md">
          <div className="glass-panel p-md rounded-lg flex items-start gap-sm" style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(12px) saturate(180%)',
            border: '1px solid #334155'
          }}>
            <Icon name="bolt" className="text-[#10B981]" style={{ fontSize: 24, fontVariationSettings: "'FILL' 1" }} />
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-xs">Instant contract analysis</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Rapidly extract key clauses, obligations, and anomalies from complex agreements.
              </p>
            </div>
          </div>

          <div className="glass-panel p-md rounded-lg flex items-start gap-sm" style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(12px) saturate(180%)',
            border: '1px solid #334155'
          }}>
            <Icon name="warning" className="text-[#10B981]" style={{ fontSize: 24, fontVariationSettings: "'FILL' 1" }} />
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-xs">Risk detection</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Automated flagging of non-standard terms and potential liabilities.
              </p>
            </div>
          </div>

          <div className="glass-panel p-md rounded-lg flex items-start gap-sm" style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(12px) saturate(180%)',
            border: '1px solid #334155'
          }}>
            <Icon name="compare_arrows" className="text-[#10B981]" style={{ fontSize: 24, fontVariationSettings: "'FILL' 1" }} />
            <div>
              <h3 className="font-headline-sm text-headline-sm text-on-surface mb-xs">Document comparison</h3>
              <p className="font-body-md text-body-md text-on-surface-variant">
                Intelligently compare versions to highlight substantive changes, not just formatting.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Login/Signup Form */}
      <div className="w-full md:w-1/2 bg-surface h-full flex items-center justify-center p-md md:p-lg relative">
        <div className="w-full max-w-[400px]">
          {/* Mobile Branding (Hidden on Desktop) */}
          <div className="md:hidden text-center mb-xl">
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-primary mb-xs">LexisGuard</h1>
            <p className="font-body-md text-body-md text-on-surface-variant">AI-Powered Legal Analysis</p>
          </div>

          <div className="rounded-xl p-lg shadow-2xl" style={{
            background: 'rgba(30, 41, 59, 0.7)',
            backdropFilter: 'blur(12px) saturate(180%)',
            border: '1px solid #334155'
          }}>
            {/* Toggle Buttons */}
            <div className="flex gap-sm mb-lg bg-surface-container rounded-lg p-xs border border-outline-variant">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('login');
                  setError('');
                }}
                className={`flex-1 py-sm rounded font-body-sm text-body-sm font-semibold transition-all ${activeTab === 'login'
                  ? 'bg-surface-variant text-on-surface shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
                  }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('signup');
                  setError('');
                }}
                className={`flex-1 py-sm rounded font-body-sm text-body-sm font-semibold transition-all ${activeTab === 'signup'
                  ? 'bg-surface-variant text-on-surface shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
                  }`}
              >
                Sign Up
              </button>
            </div>

            <div className="mb-lg">
              <h2 className="font-headline-md text-headline-md text-on-surface mb-xs">
                {activeTab === 'login' ? 'Welcome Back' : 'Create Account'}
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                {activeTab === 'login'
                  ? 'Enter your credentials to access the secure suite.'
                  : 'Join LexisGuard and start analyzing legal documents with AI.'}
              </p>
            </div>

            {/* Login Form */}
            {activeTab === 'login' && (
              <form className="flex flex-col gap-md" onSubmit={onSubmit}>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-xs" htmlFor="email">
                    Email Address
                  </label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md px-sm py-[10px] font-body-md text-body-md focus:ring-0"
                    style={{
                      backgroundColor: '#0B1222',
                      border: '1px solid #334155',
                      color: '#e4e2e4'
                    }}
                    placeholder="counsel@firm.com"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-xs">
                    <label className="block font-label-md text-label-md text-on-surface-variant" htmlFor="password">
                      Password
                    </label>
                    <a
                      href="#"
                      className="font-label-md text-label-md text-primary hover:underline"
                      onClick={(e) => e.preventDefault()}
                    >
                      Forgot?
                    </a>
                  </div>
                  <input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-md px-sm py-[10px] font-body-md text-body-md focus:ring-0"
                    style={{
                      backgroundColor: '#0B1222',
                      border: '1px solid #334155',
                      color: '#e4e2e4'
                    }}
                    placeholder="••••••••"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-xs rounded-lg border border-error/30 bg-error-container/20 p-sm">
                    <Icon name="error" className="text-error" style={{ fontSize: 18 }} />
                    <p className="font-body-sm text-body-sm text-error" role="alert">
                      {error}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full py-[12px] rounded-md font-headline-sm text-headline-sm mt-sm flex items-center justify-center gap-xs"
                  style={{
                    backgroundColor: '#10B981',
                    color: '#ffffff',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {submitting ? (
                    <>
                      <Icon name="progress_activity" className="animate-spin" style={{ fontSize: 18 }} />
                      Signing in...
                    </>
                  ) : (
                    <>
                      Get Started
                      <Icon name="arrow_forward" className="text-sm" style={{ fontSize: 18 }} />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Signup Form */}
            {activeTab === 'signup' && (
              <form className="flex flex-col gap-md" onSubmit={onSignup}>
                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-xs" htmlFor="signup-name">
                    Full Name
                  </label>
                  <input
                    id="signup-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={signupData.name}
                    onChange={handleSignupChange}
                    className="w-full rounded-md px-sm py-[10px] font-body-md text-body-md focus:ring-0"
                    style={{
                      backgroundColor: '#0B1222',
                      border: '1px solid #334155',
                      color: '#e4e2e4'
                    }}
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-xs" htmlFor="signup-email">
                    Email Address
                  </label>
                  <input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={signupData.email}
                    onChange={handleSignupChange}
                    className="w-full rounded-md px-sm py-[10px] font-body-md text-body-md focus:ring-0"
                    style={{
                      backgroundColor: '#0B1222',
                      border: '1px solid #334155',
                      color: '#e4e2e4'
                    }}
                    placeholder="counsel@firm.com"
                  />
                </div>

                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-xs" htmlFor="signup-password">
                    Password
                  </label>
                  <input
                    id="signup-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={signupData.password}
                    onChange={handleSignupChange}
                    className="w-full rounded-md px-sm py-[10px] font-body-md text-body-md focus:ring-0"
                    style={{
                      backgroundColor: '#0B1222',
                      border: '1px solid #334155',
                      color: '#e4e2e4'
                    }}
                    placeholder="••••••••"
                  />
                </div>

                <div>
                  <label className="block font-label-md text-label-md text-on-surface-variant mb-xs" htmlFor="confirm-password">
                    Confirm Password
                  </label>
                  <input
                    id="confirm-password"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={signupData.confirmPassword}
                    onChange={handleSignupChange}
                    className="w-full rounded-md px-sm py-[10px] font-body-md text-body-md focus:ring-0"
                    style={{
                      backgroundColor: '#0B1222',
                      border: '1px solid #334155',
                      color: '#e4e2e4'
                    }}
                    placeholder="••••••••"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-xs rounded-lg border border-error/30 bg-error-container/20 p-sm">
                    <Icon name="error" className="text-error" style={{ fontSize: 18 }} />
                    <p className="font-body-sm text-body-sm text-error" role="alert">
                      {error}
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full py-[12px] rounded-md font-headline-sm text-headline-sm mt-sm flex items-center justify-center gap-xs"
                  style={{
                    backgroundColor: '#10B981',
                    color: '#ffffff',
                    transition: 'all 0.2s ease'
                  }}
                >
                  {submitting ? (
                    <>
                      <Icon name="progress_activity" className="animate-spin" style={{ fontSize: 18 }} />
                      Creating account...
                    </>
                  ) : (
                    <>
                      Create Account
                      <Icon name="arrow_forward" className="text-sm" style={{ fontSize: 18 }} />
                    </>
                  )}
                </button>
              </form>
            )}

            <div className="mt-md text-center">
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                By logging in, you agree to our{' '}
                <a className="text-primary hover:underline" href="#">Terms of Service</a> &amp;{' '}
                <a className="text-primary hover:underline" href="#">Privacy Policy</a>.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Add custom styles */}
      <style jsx>{`
        .glass-panel {
          background: rgba(30, 41, 59, 0.7);
          backdrop-filter: blur(12px) saturate(180%);
          -webkit-backdrop-filter: blur(12px) saturate(180%);
          border: 1px solid #334155;
        }
        
        .btn-primary {
          background-color: #10B981;
          color: #ffffff;
          transition: all 0.2s ease;
        }
        
        .btn-primary:hover:not(:disabled) {
          filter: brightness(1.1);
        }
        
        .input-dark {
          background-color: #0B1222;
          border: 1px solid #334155;
          color: #e4e2e4;
        }
        
        .input-dark:focus {
          border-color: #10B981;
          outline: none;
          box-shadow: 0 0 0 1px #10B981;
        }
      `}</style>
    </div>
  );
}