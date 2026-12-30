import React, { useEffect, useState } from 'react';
import { ArrowLeft, UserCheck, Sprout, Shield, Microscope, UserCog } from 'lucide-react';
import type { LanguageCode, UserProfile, UserRole } from '../types';
import { apiRequest, setStoredToken } from '../lib/api';

interface DemoAccount {
  id: string;
  fullName: string;
  role: UserRole;
  identifier: string;
  village: string;
  district: string;
  institution?: string;
}

interface AuthViewProps {
  initialMode?: 'login' | 'register';
  lang: LanguageCode;
  onSuccess: (user: UserProfile) => void;
  onBack: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  lang,
  onSuccess,
  onBack,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');

  // Registration fields (all 10 required domain attributes)
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [village, setVillage] = useState('Chandragiri');
  const [mandal, setMandal] = useState('Chandragiri');
  const [district, setDistrict] = useState('Tirupati');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(lang);
  const [cropsInput, setCropsInput] = useState('Paddy Rice, Red Gram');
  const [role, setRole] = useState<UserRole>('farmer');
  const [institution, setInstitution] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ accounts: DemoAccount[] }>('/api/auth/demo-accounts')
      .then((res) => setDemoAccounts(res.accounts))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoSignIn = async (acct: DemoAccount) => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier: acct.identifier, password: 'farmsci123' }),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          mobile,
          email: email.trim() || undefined,
          village,
          mandal,
          district,
          state: stateName,
          preferredLanguage,
          cropsCultivated: cropsInput
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          role,
          institution: institution.trim() || undefined,
          password: regPassword,
        }),
      });
      setStoredToken(res.token);
      onSuccess(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const roleIcon = (r: UserRole) => {
    if (r === 'farmer') return Sprout;
    if (r === 'extension') return Shield;
    if (r === 'researcher') return Microscope;
    return UserCog;
  };

  const roleTitle = (r: UserRole) => {
    if (r === 'farmer') return 'Farmer';
    if (r === 'extension') return 'Agricultural Extension Professional';
    if (r === 'researcher') return 'Agricultural Researcher';
    return 'Administrator';
  };

  return (
    <div className="min-h-screen bg-[#F7F5EE] py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 min-h-[44px] px-3 py-2 text-sm font-semibold text-[#1B4332] hover:bg-[#E9EFE6] rounded-lg mb-6 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </button>

        <div className="bg-white rounded-2xl border border-[#1B4332]/15 p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#1B4332]/12">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1B4332]">
                FARM-SCI Connect Access
              </h1>
              <p className="text-sm text-[#4B594F] mt-1">
                Role-based citizen science workspace for Farmers, Extension Officers, Researchers, and Administrators.
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F7F5EE] rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register' ? 'bg-[#1B4332] text-white' : 'text-[#1B4332]'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {error && (
            <div className="mt-5 p-3.5 rounded-lg bg-[#9B2226]/10 border border-[#9B2226]/25 text-sm text-[#9B2226]">
              {error}
            </div>
          )}

          {mode === 'login' ? (
            <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
              <form onSubmit={handleLogin} className="lg:col-span-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[#1B4332]">Sign In with Credentials</h2>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">
                    Mobile Number or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 9848011101 or email"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm focus:outline-none focus:border-[#1B4332]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[48px] px-5 py-3 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-[#1B4332]/12 pt-6 lg:pt-0 lg:pl-8 space-y-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#1B4332]">
                    Sample Role Accounts (Demonstration)
                  </h2>
                  <p className="text-xs text-[#4B594F] mt-1">
                    Select any sample role below to test role-specific dashboards immediately (Password: <code className="font-mono">farmsci123</code>).
                  </p>
                </div>
                <div className="space-y-2.5">
                  {demoAccounts.map((acct) => {
                    const Icon = roleIcon(acct.role);
                    return (
                      <button
                        key={acct.id}
                        type="button"
                        disabled={loading}
                        onClick={() => handleDemoSignIn(acct)}
                        className="w-full text-left p-3.5 rounded-xl border border-[#1B4332]/15 bg-[#F7F5EE]/70 hover:bg-[#E9EFE6] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <Icon className="w-5 h-5 text-[#2D6A4F] shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#1B4332] truncate">
                              {acct.fullName}
                            </div>
                            <div className="text-xs text-[#4B594F] truncate">
                              {roleTitle(acct.role)} · {acct.village}, {acct.district}
                            </div>
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D6A4F] shrink-0">
                          <UserCheck className="w-3.5 h-3.5" />
                          Enter
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="mt-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#1B4332]">Create New Account</h2>

              <div>
                <label className="block text-sm font-medium text-[#1A241E] mb-2">Select User Role *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {(['farmer', 'extension', 'researcher', 'admin'] as UserRole[]).map((r) => {
                    const Icon = roleIcon(r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setRole(r)}
                        className={`p-3 rounded-xl border text-left transition-colors flex items-center gap-2.5 cursor-pointer ${
                          role === r
                            ? 'bg-[#1B4332] text-white border-[#1B4332]'
                            : 'bg-[#F7F5EE] text-[#1A241E] border-[#1B4332]/15 hover:border-[#2D6A4F]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="text-xs font-semibold">{roleTitle(r)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">
                    Email {role === 'farmer' ? '(Optional for Farmers)' : '*'}
                  </label>
                  <input
                    type="email"
                    required={role !== 'farmer'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.org"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">Preferred Language *</label>
                  <select
                    value={preferredLanguage}
                    onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  >
                    <option value="en">English</option>
                    <option value="ta">தமிழ் (Tamil)</option>
                    <option value="te">తెలుగు (Telugu)</option>
                    <option value="hi">हिन्दी (Hindi)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#4B594F] font-medium">Quick Region Fill:</span>
                    {[
                      { v: 'Chandragiri', m: 'Chandragiri', d: 'Tirupati', s: 'Andhra Pradesh' },
                      { v: 'Madanapalle', m: 'Madanapalle', d: 'Chittoor', s: 'Andhra Pradesh' },
                      { v: 'Orathanadu', m: 'Orathanadu', d: 'Thanjavur', s: 'Tamil Nadu' },
                      { v: 'Pollachi', m: 'Pollachi', d: 'Coimbatore', s: 'Tamil Nadu' },
                      { v: 'Chinnakodur', m: 'Chinnakodur', d: 'Siddipet', s: 'Telangana' },
                    ].map((preset) => (
                      <button
                        key={`${preset.v}-${preset.d}`}
                        type="button"
                        onClick={() => {
                          setVillage(preset.v);
                          setMandal(preset.m);
                          setDistrict(preset.d);
                          setStateName(preset.s);
                        }}
                        className="px-2.5 py-1 rounded-md border border-[#1B4332]/20 bg-[#F7F5EE] hover:bg-[#E9EFE6] text-[#1B4332] font-medium cursor-pointer"
                      >
                        {preset.d}, {preset.s}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">Village *</label>
                  <input
                    type="text"
                    required
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder="Village name"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">Mandal / Block *</label>
                  <input
                    type="text"
                    required
                    value={mandal}
                    onChange={(e) => setMandal(e.target.value)}
                    placeholder="Mandal or Taluk"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">District *</label>
                  <input
                    type="text"
                    required
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="District"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    placeholder="State"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">
                    Crops Cultivated / Focus Crops (comma-separated) *
                  </label>
                  <input
                    type="text"
                    required
                    value={cropsInput}
                    onChange={(e) => setCropsInput(e.target.value)}
                    placeholder="e.g. Paddy Rice, Red Gram, Foxtail Millet"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
                {role !== 'farmer' && (
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-[#1A241E] mb-1">
                      Institution / KVK / Department
                    </label>
                    <input
                      type="text"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      placeholder="e.g. District KVK or Research Station"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                    />
                  </div>
                )}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#1A241E] mb-1">
                    Password (minimum 6 characters) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a secure password"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#1B4332]/25 bg-[#F7F5EE]/60 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto min-h-[48px] px-8 py-3 rounded-lg bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading ? 'Creating Account...' : 'Complete Registration'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
