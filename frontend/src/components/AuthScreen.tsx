import React, { useState } from 'react';
import { useGame } from '../context/GameContext';
import { apiLogin, apiSignup, apiDemoSession } from '../services/api';
import { Eye, EyeOff, Shield, KeyRound, Mail, User, ArrowRight, Lock } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const { loginUser, addToast } = useGame();
  const [mode, setMode] = useState<'LOGIN' | 'SIGNUP' | 'FORGOT'>('LOGIN');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email || !password) {
      setErrorMessage('Please fill in both email and password.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiLogin(email, password, rememberMe);
      if (res.player) {
        loginUser(res.player.id, res.player.name, res.player.rank, res.player.xp, res.access_token);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email || !password) {
      setErrorMessage('Email and password are required.');
      return;
    }
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiSignup(email, password, name || undefined, rememberMe);
      if (res.player) {
        addToast('Detective credential registered successfully.', 'success');
        loginUser(res.player.id, res.player.name, res.player.rank, res.player.xp, res.access_token);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Sign up error.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoPlay = async () => {
    setErrorMessage('');
    try {
      setLoading(true);
      const res = await apiDemoSession();
      loginUser(res.player.id, res.player.name, res.player.rank, res.player.xp, res.access_token);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not start the demo session.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#080B12] text-[#F3F6FC] flex flex-col lg:flex-row">
      {/* Left Column: Cinematic Visual & Atmosphere */}
      <div className="relative lg:w-7/12 min-h-[340px] lg:min-h-screen flex flex-col justify-between p-8 lg:p-14 overflow-hidden border-b lg:border-b-0 lg:border-r border-slate-800/80">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
          style={{ backgroundImage: `url('/src/assets/images/hero_investigation_room_1793085506967.jpg')` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080B12] via-[#080B12]/70 to-[#080B12]/40" />

        {/* Ambient Top Branding */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#4DA8FF]/10 border border-[#4DA8FF]/30 flex items-center justify-center text-[#4DA8FF]">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white leading-none">
              AI MYSTERY INVESTIGATION
            </h1>
            <p className="text-xs text-slate-400 mt-1">Classified Forensic Division</p>
          </div>
        </div>

        {/* Ambient Bottom Tagline and Case Teaser */}
        <div className="relative z-10 max-w-xl mt-12 lg:mt-0">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4DA8FF] tracking-wider uppercase mb-3">
            <span>Special Operations Protocol</span>
            <span aria-hidden="true">·</span>
            <span>Ground Truth Engine</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight text-white text-balance mb-4">
            Every Clue Matters. Every Decision Changes the Case.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed mb-6">
            Step into three intricate criminal cases. Inspect forensic exhibits, cross-examine suspect alibis, analyze evidence connections on the interactive board, consult AI deductive recommendations, and submit your theory for server-verified justice.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-800/80 text-xs text-slate-400 font-mono">
            <div>
              <div className="text-slate-200 font-semibold text-sm">CASE-001</div>
              <div>The Forged Check</div>
            </div>
            <div>
              <div className="text-slate-200 font-semibold text-sm">CASE-002</div>
              <div>The Fake Pilot</div>
            </div>
            <div>
              <div className="text-slate-200 font-semibold text-sm">CASE-003</div>
              <div>Identity Fraud</div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Authentication Form */}
      <div className="lg:w-5/12 flex items-center justify-center p-6 sm:p-10 lg:p-14 bg-[#080B12]">
        <div className="w-full max-w-md">
          {/* Header Switcher */}
          <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-800">
            <div>
              <h3 className="text-xl font-bold text-white tracking-tight">
                {mode === 'LOGIN' && 'Detective Sign In'}
                {mode === 'SIGNUP' && 'Enlist New Investigator'}
                {mode === 'FORGOT' && 'Credential Recovery'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {mode === 'LOGIN' && 'Access your active case files and credentials.'}
                {mode === 'SIGNUP' && 'Create your official detective record.'}
                {mode === 'FORGOT' && 'Password recovery is not configured for this local demo.'}
              </p>
            </div>
            <div className="flex bg-[#101522] rounded-lg p-1 border border-slate-800">
              <button
                type="button"
                onClick={() => { setMode('LOGIN'); setErrorMessage(''); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'LOGIN' ? 'bg-[#4DA8FF] text-black font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('SIGNUP'); setErrorMessage(''); }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === 'SIGNUP' ? 'bg-[#4DA8FF] text-black font-semibold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {/* Error and Info Banners */}
          {errorMessage && (
            <div role="alert" aria-live="assertive" className="mb-5 p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs leading-relaxed flex items-start gap-2.5">
              <Lock className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          {mode === 'LOGIN' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Detective Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="detective@agency.internal"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#101522] border border-slate-700/80 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] focus:ring-1 focus:ring-[#4DA8FF] transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="login-password" className="text-xs font-medium text-slate-300">
                    Security Passcode
                  </label>
                  <button
                    type="button"
                    onClick={() => { setMode('FORGOT'); setErrorMessage(''); }}
                    className="text-xs text-[#4DA8FF] hover:underline"
                  >
                    Forgot passcode?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#101522] border border-slate-700/80 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] focus:ring-1 focus:ring-[#4DA8FF] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                    aria-pressed={showPassword}
                    className="absolute right-3 top-3 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8FF] rounded"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="rounded bg-[#101522] border-slate-700 text-[#4DA8FF] focus:ring-0"
                  />
                  <span>Remember clearance on this terminal</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Authenticating Clearance...' : 'Sign In to Investigation'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {mode === 'SIGNUP' && (
            <form onSubmit={handleSignup} className="space-y-4">
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Detective Full Name / Call Sign
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="signup-name"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Detective Eleanor Cross"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#101522] border border-slate-700/80 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Official Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="signup-email"
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="investigator@bureau.gov"
                    className="w-full pl-10 pr-4 py-2.5 bg-[#101522] border border-slate-700/80 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Create Passcode
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="signup-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full pl-10 pr-10 py-2.5 bg-[#101522] border border-slate-700/80 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                    aria-pressed={showPassword}
                    className="absolute right-3 top-3 text-slate-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4DA8FF] rounded"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="signup-confirm-password" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Confirm Passcode
                </label>
                <input
                  id="signup-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  placeholder="Re-type passcode"
                  className="w-full px-4 py-2.5 bg-[#101522] border border-slate-700/80 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#4DA8FF] transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-2.5 px-4 bg-[#4DA8FF] hover:bg-[#3d91e0] text-black font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {loading ? 'Creating Record...' : 'Complete Enlistment'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}

          {mode === 'FORGOT' && (
            <div className="space-y-4">
              <p className="rounded-lg border border-slate-700 bg-[#101522] p-4 text-sm leading-relaxed text-slate-300">
                Password reset emails are not enabled. Contact the server administrator to reset your password locally.
              </p>
              <button
                type="button"
                onClick={() => setMode('LOGIN')}
                className="w-full text-xs text-slate-400 hover:text-white text-center block pt-2"
              >
                Back to Sign In
              </button>
            </div>
          )}

          {/* Quick Demo Access Bar */}
          <div className="mt-8 pt-6 border-t border-slate-800 text-center">
            <p className="text-xs text-slate-400 mb-3">
              Academic Demonstration / Evaluator Quick Access:
            </p>
            <button
              type="button"
              onClick={handleQuickDemoPlay}
              className="w-full py-2 px-4 rounded-lg bg-[#151C2B] hover:bg-slate-800 text-slate-200 border border-slate-700/80 text-xs font-medium transition-colors flex items-center justify-center gap-2"
            >
              <Shield className="w-3.5 h-3.5 text-[#4DA8FF]" />
              <span>Launch Demo Detective Session (Instant Access)</span>
            </button>
          </div>
        </div>
      </div>
    </main>
  );
};
