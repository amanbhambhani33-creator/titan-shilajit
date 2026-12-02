import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  Mail,
  KeyRound,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Send,
  ShieldCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStoreContent } from '../context/StoreContentContext';
import { AdminRole } from '../types';

interface AdminLoginGateProps {
  onSuccessToast: (msg: string) => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({ onSuccessToast }) => {
  const navigate = useNavigate();
  const {
    signIn,
    bootstrapAdmin,
    submitAccessRequest,
    needsBootstrap,
    dbConnected,
    hasEnvBootstrap,
    rootAdminEmail,
    dbMissingVars,
    dbErrorCode,
    authError,
    clearAuthError,
  } = useAuth();
  const { content } = useStoreContent();

  const [activeTab, setActiveTab] = useState<'signin' | 'request'>('signin');

  // Sign In / First-Run Setup Form State
  const [emailInput, setEmailInput] = useState(rootAdminEmail || 'amanbhambhani33@gmail.com');
  const [nameInput, setNameInput] = useState('Titan Super Admin');

  useEffect(() => {
    if (rootAdminEmail && !emailInput) {
      setEmailInput(rootAdminEmail);
    }
  }, [rootAdminEmail, emailInput]);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  // Request Access Form State
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqPassword, setReqPassword] = useState('');
  const [reqRole, setReqRole] = useState<AdminRole>('store_manager');
  const [reqReason, setReqReason] = useState('');
  const [isSubmittingReq, setIsSubmittingReq] = useState(false);

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();
    setIsSigningIn(true);

    try {
      const cleanEmail = emailInput.trim().toLowerCase();
      const cleanPass = passwordInput;

      if (!cleanEmail || !cleanPass) {
        setLocalError('Please enter your authorized email and password.');
        setIsSigningIn(false);
        return;
      }

      if (needsBootstrap) {
        if (cleanPass.length < 8) {
          setLocalError('Choose an initial admin password of at least 8 characters.');
          setIsSigningIn(false);
          return;
        }
        if (cleanPass !== confirmPasswordInput) {
          setLocalError('Passwords do not match.');
          setIsSigningIn(false);
          return;
        }
        const ok = await bootstrapAdmin(cleanEmail, nameInput, cleanPass);
        if (ok) {
          onSuccessToast(`Root administrator initialized: ${cleanEmail}`);
        }
      } else {
        const success = await signIn(cleanEmail, cleanPass);
        if (success) {
          onSuccessToast(`Welcome back, ${cleanEmail}`);
        }
      }
    } catch (err: any) {
      setLocalError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);
    setIsSubmittingReq(true);

    try {
      if (reqPassword.length < 8) {
        setLocalError('Choose a password of at least 8 characters for your account.');
        setIsSubmittingReq(false);
        return;
      }
      const res = await submitAccessRequest(reqName, reqEmail, reqRole, reqReason, reqPassword);
      if (res.success) {
        setLocalSuccess(res.message);
        setReqName('');
        setReqEmail('');
        setReqPassword('');
        setReqReason('');
      } else {
        setLocalError(res.message);
      }
    } catch (err: any) {
      setLocalError(err.message || 'Could not submit access request.');
    } finally {
      setIsSubmittingReq(false);
    }
  };

  return (
    <div id="admin-login-screen" className="min-h-screen pt-24 pb-20 bg-[#10110F] text-[#F7F3E8] flex items-center justify-center px-4">
      <div className="w-full max-w-lg bg-[#183D27]/30 border border-[#B88A32]/50 rounded-sm p-6 sm:p-10 shadow-2xl backdrop-blur-md relative overflow-hidden">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#D4B66A] hover:text-white transition-all cursor-pointer flex items-center gap-1.5 border border-[#B88A32]/30 shadow-sm"
          title="Close and Return to Website"
        >
          <X className="w-3.5 h-3.5" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Close to Website</span>
        </button>

        <div className="absolute -top-24 -right-24 w-48 h-48 bg-[#B88A32]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-[#183D27]/40 rounded-full blur-3xl pointer-events-none" />

        <div className="text-center mb-6 relative z-10">
          {content.logo?.useCustomImage && content.logo?.imageUrl ? (
            <div className="mb-4 flex items-center justify-center">
              <img
                src={content.logo.imageUrl}
                alt="Titan Shilajit Logo"
                style={{ height: '48px' }}
                className="w-auto object-contain brightness-110 drop-shadow-md"
              />
            </div>
          ) : (
            <div className="w-12 h-12 mx-auto bg-[#183D27] border border-[#B88A32] rounded-xs flex items-center justify-center mb-3 shadow-lg">
              <Lock className="w-6 h-6 text-[#D4B66A]" />
            </div>
          )}
          <span className="text-[10px] uppercase tracking-[0.3em] text-[#D4B66A] font-bold block mb-1">
            TITAN SHILAJIT HOSTINGER CMS PORTAL
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#F7F3E8] tracking-tight">
            {needsBootstrap ? 'INITIALIZE ADMIN ACCOUNT' : 'ADMIN DESK ACCESS'}
          </h1>
          <p className="text-xs text-[#EEE8D7]/75 font-sans mt-1">
            {needsBootstrap
              ? 'First-run setup: claim the root Super Admin account in MariaDB.'
              : 'Server-verified role-based access backed by Hostinger MariaDB.'}
          </p>
        </div>

        {!needsBootstrap && (
          <div className="flex border-b border-[#B88A32]/25 mb-6 relative z-10">
            <button
              onClick={() => {
                setActiveTab('signin');
                setLocalError(null);
                clearAuthError();
              }}
              className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all border-b-2 ${
                activeTab === 'signin'
                  ? 'border-[#D4B66A] text-[#D4B66A]'
                  : 'border-transparent text-[#EEE8D7]/50 hover:text-[#EEE8D7]'
              }`}
            >
              Sign In
            </button>

            <button
              onClick={() => {
                setActiveTab('request');
                setLocalError(null);
                clearAuthError();
              }}
              className={`flex-1 py-2.5 text-[11px] font-bold uppercase tracking-wider transition-all border-b-2 ${
                activeTab === 'request'
                  ? 'border-[#D4B66A] text-[#D4B66A]'
                  : 'border-transparent text-[#EEE8D7]/50 hover:text-[#EEE8D7]'
              }`}
            >
              Request Access
            </button>
          </div>
        )}

        {!dbConnected && (
          <div className="mb-5 p-3.5 rounded-xs bg-amber-950/70 border border-amber-400/50 text-amber-100 text-xs flex items-start gap-2.5 relative z-10">
            <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <div className="leading-relaxed space-y-1.5">
              <strong className="block text-[#D4B66A]">Hostinger MariaDB Not Connected Yet</strong>
              <span>
                {dbMissingVars.length > 0 ? (
                  <>
                    Missing environment variable{dbMissingVars.length > 1 ? 's' : ''}:{' '}
                    <code className="font-mono text-[#D4B66A]">{dbMissingVars.join(', ')}</code>.
                  </>
                ) : hasEnvBootstrap ? (
                  <>
                    MariaDB is not reachable from this server right now, but you can still sign in using{' '}
                    <code className="font-mono text-[#D4B66A]">{rootAdminEmail}</code> and your configured{' '}
                    <code className="font-mono text-[#D4B66A]">ADMIN_BOOTSTRAP_PASSWORD</code> secret.
                  </>
                ) : (
                  <>
                    Verify <code className="font-mono text-[#D4B66A]">DB_HOST</code>,{' '}
                    <code className="font-mono text-[#D4B66A]">DB_NAME</code>,{' '}
                    <code className="font-mono text-[#D4B66A]">DB_USER</code>, and{' '}
                    <code className="font-mono text-[#D4B66A]">DB_PASSWORD</code> in Hostinger environment variables, then check <code className="font-mono text-[#D4B66A]">/api/health</code>.
                  </>
                )}
              </span>
              {dbErrorCode && (
                <div className="text-[11px] text-amber-200/90 font-mono">
                  Status Code: {dbErrorCode}
                  {dbErrorCode === 'ECONNREFUSED' && ' (DB host unreachable — use Remote MySQL host outside Hostinger)'}
                  {dbErrorCode === 'ER_ACCESS_DENIED_ERROR' && ' (Check DB_USER / DB_PASSWORD / Remote MySQL IP)'}
                  {dbErrorCode === 'ER_BAD_DB_ERROR' && ' (Database name not found)'}
                </div>
              )}
            </div>
          </div>
        )}

        {dbConnected && !needsBootstrap && hasEnvBootstrap && (
          <div className="mb-5 p-3 rounded-xs bg-[#10110F]/80 border border-[#B88A32]/40 text-[#EEE8D7]/90 text-xs flex items-start gap-2.5 relative z-10">
            <KeyRound className="w-4 h-4 text-[#D4B66A] shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              Sign in with root email <code className="font-mono text-[#D4B66A]">{rootAdminEmail}</code> and your Hostinger{' '}
              <code className="font-mono text-[#D4B66A]">ADMIN_BOOTSTRAP_PASSWORD</code> (or any active admin account password).
            </span>
          </div>
        )}

        {(authError || localError) && (
          <div className="mb-5 p-3.5 rounded-xs bg-red-950/70 border border-red-500/50 text-red-200 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{authError || localError}</span>
          </div>
        )}

        {localSuccess && (
          <div className="mb-5 p-3.5 rounded-xs bg-emerald-950/70 border border-emerald-500/50 text-emerald-200 text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{localSuccess}</span>
          </div>
        )}

        {(activeTab === 'signin' || needsBootstrap) && (
          <form onSubmit={handleSignInSubmit} className="space-y-4 relative z-10">
            {needsBootstrap && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1.5 flex items-center gap-1.5">
                  <UserPlus className="w-3.5 h-3.5 text-[#D4B66A]" />
                  <span>Full Name</span>
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Titan Super Admin"
                  className="w-full px-4 py-3 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#D4B66A]" />
                <span>Admin Email</span>
              </label>
              <input
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="admin@titanshilajit.com"
                className="w-full px-4 py-3 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#D4B66A]" />
                <span>{needsBootstrap ? 'Create Admin Password (min 8 chars)' : 'Login Password'}</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-4 py-3 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs pr-10 focus:border-[#D4B66A] focus:outline-none font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#EEE8D7]/60 hover:text-[#EEE8D7]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsBootstrap && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1.5">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPasswordInput}
                  onChange={(e) => setConfirmPasswordInput(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-4 py-3 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none font-mono"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSigningIn}
              className="w-full py-3.5 mt-2 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-50 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isSigningIn
                  ? 'Authenticating...'
                  : needsBootstrap
                  ? 'Claim Root Admin & Enter'
                  : 'Sign In to Admin Desk'}
              </span>
            </button>
          </form>
        )}

        {activeTab === 'request' && !needsBootstrap && (
          <form onSubmit={handleRequestSubmit} className="space-y-3.5 relative z-10">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="e.g. Ramesh Chandra"
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder="staff@titanshilajit.com"
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1">
                Choose Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={reqPassword}
                onChange={(e) => setReqPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1">
                Requested Role
              </label>
              <select
                value={reqRole}
                onChange={(e) => setReqRole(e.target.value as AdminRole)}
                className="w-full px-3.5 py-2.5 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none"
              >
                <option value="store_manager">Store Manager</option>
                <option value="content_editor">Content Editor</option>
                <option value="inventory_associate">Inventory Associate</option>
                <option value="viewer">Viewer (Read-Only)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#EEE8D7]/90 mb-1">
                Reason for Access
              </label>
              <textarea
                rows={2}
                required
                value={reqReason}
                onChange={(e) => setReqReason(e.target.value)}
                placeholder="Updating inventory pricing or storefront banners..."
                className="w-full px-3.5 py-2 rounded-xs bg-[#10110F] border border-[#B88A32]/40 text-[#F7F3E8] text-xs focus:border-[#D4B66A] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingReq}
              className="w-full py-3 rounded-xs bg-[#183D27] hover:bg-[#205234] border border-[#B88A32] text-[#F7F3E8] font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-all disabled:opacity-50"
            >
              <Send className="w-4 h-4 text-[#D4B66A]" />
              <span>{isSubmittingReq ? 'Submitting...' : 'Submit Access Request'}</span>
            </button>
          </form>
        )}

        <div className="mt-8 pt-5 border-t border-[#B88A32]/25 flex items-center justify-center relative z-10">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full py-3 rounded-xs bg-[#10110F] hover:bg-black text-[#D4B66A] hover:text-white text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 border border-[#B88A32]/50 shadow-lg transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Close Admin &amp; Return to Storefront</span>
          </button>
        </div>
      </div>
    </div>
  );
};
