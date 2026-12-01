import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Link2,
  Copy,
  Check,
  Search,
  LogOut,
  UploadCloud,
  DownloadCloud,
  ShieldCheck,
  X,
} from 'lucide-react';
import { OrderRecord } from '../types';
import { authFetch } from '../utils/authSession';
import {
  initGoogleSheetsAuth,
  googleSheetsSignIn,
  googleSheetsSignOut,
  getGoogleSheetsAccessToken,
  hasInMemoryGoogleToken,
  NeedsGoogleAuthError,
} from '../utils/googleSheetsAuth';
import {
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  createOrderTrackingSheet,
  syncOrdersToSheet,
  readOrdersFromSheet,
  isValidGoogleSheetUrl,
  SpreadsheetTabInfo,
  SheetOrderRow,
} from '../utils/googleSheetsOrders';

const LOCAL_SHEET_CONFIG_KEY = 'titan_google_sheet_config_v1';

export interface GoogleSheetTrackerConfig {
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  sheetName: string;
  lastSyncedAt?: string;
  connectedEmail?: string;
}

interface PendingConfirmAction {
  type: 'create_sheet' | 'sync_orders';
  title: string;
  description: string;
  targetName: string;
  orderCount: number;
}

interface AdminGoogleSheetTrackerProps {
  orders: OrderRecord[];
  onToast: (msg: string) => void;
}

export const AdminGoogleSheetTracker: React.FC<AdminGoogleSheetTrackerProps> = ({
  orders,
  onToast,
}) => {
  const [googleUserEmail, setGoogleUserEmail] = useState<string | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(hasInMemoryGoogleToken());
  const [isAuthorizing, setIsAuthorizing] = useState<boolean>(false);

  const [config, setConfig] = useState<GoogleSheetTrackerConfig | null>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_SHEET_CONFIG_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [sheetInput, setSheetInput] = useState<string>(config?.spreadsheetUrl || '');
  const [availableTabs, setAvailableTabs] = useState<SpreadsheetTabInfo[]>([]);
  const [selectedTab, setSelectedTab] = useState<string>(config?.sheetName || '');

  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);
  const [isReading, setIsReading] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  // Live Sheet rows preview for order tracking
  const [sheetRows, setSheetRows] = useState<SheetOrderRow[]>([]);
  const [sheetSearch, setSheetSearch] = useState<string>('');
  const [hasLoadedSheetRows, setHasLoadedSheetRows] = useState<boolean>(false);

  // Mandatory explicit confirmation dialog before any write/mutation to Google Sheets
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmAction | null>(null);

  useEffect(() => {
    const unsub = initGoogleSheetsAuth((user) => {
      setGoogleUserEmail(user?.email || null);
      setHasToken(hasInMemoryGoogleToken());
    });

    // Load saved Google Sheet link/tab metadata from Hostinger MariaDB (non-secret)
    authFetch('/api/google-sheet/config')
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && d?.config?.spreadsheetId) {
          setConfig(d.config);
          setSheetInput(d.config.spreadsheetUrl || d.config.spreadsheetId);
          setSelectedTab(d.config.sheetName || '');
          try {
            localStorage.setItem(LOCAL_SHEET_CONFIG_KEY, JSON.stringify(d.config));
          } catch {}
        }
      })
      .catch(() => {});

    return () => unsub();
  }, []);

  const persistConfig = async (next: GoogleSheetTrackerConfig) => {
    setConfig(next);
    try {
      localStorage.setItem(LOCAL_SHEET_CONFIG_KEY, JSON.stringify(next));
    } catch {}

    try {
      await authFetch('/api/google-sheet/config', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
    } catch {
      // Kept in localStorage fallback if preview MariaDB is unreachable
    }
  };

  const handleGoogleSignIn = async () => {
    setIsAuthorizing(true);
    setStatusError(null);
    try {
      const { user } = await googleSheetsSignIn();
      setGoogleUserEmail(user.email || null);
      setHasToken(true);
      onToast(`Connected Google Sheets as ${user.email || 'Google Account'}`);

      // If a spreadsheet is already saved, immediately inspect its real tabs (no hardcoded Sheet1)
      if (config?.spreadsheetId) {
        try {
          const token = getGoogleSheetsAccessToken();
          const meta = await fetchSpreadsheetMetadata(token, config.spreadsheetId);
          setAvailableTabs(meta.sheets);
          const resolvedTab =
            config.sheetName && meta.sheets.some((s) => s.title === config.sheetName)
              ? config.sheetName
              : meta.sheets[0]?.title || '';
          setSelectedTab(resolvedTab);
        } catch {
          // User can click Connect Sheet anytime
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in cancelled or blocked.';
      setStatusError(msg);
      onToast(msg);
    } finally {
      setIsAuthorizing(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await googleSheetsSignOut();
    setGoogleUserEmail(null);
    setHasToken(false);
    setAvailableTabs([]);
    onToast('Signed out of Google Sheets session.');
  };

  const ensureTokenOrPrompt = (): string | null => {
    try {
      return getGoogleSheetsAccessToken();
    } catch (err) {
      if (err instanceof NeedsGoogleAuthError) {
        setHasToken(false);
        setStatusError('Please click "Sign in with Google" to authorize Google Sheets access.');
      }
      return null;
    }
  };

  const handleConnectExistingSheet = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setStatusError(null);
    const id = extractSpreadsheetId(sheetInput);
    if (!id) {
      setStatusError('Paste a valid Google Sheet link (https://docs.google.com/spreadsheets/d/...) or Spreadsheet ID.');
      return;
    }
    const token = ensureTokenOrPrompt();
    if (!token) return;

    setIsConnecting(true);
    try {
      const meta = await fetchSpreadsheetMetadata(token, id);
      if (meta.sheets.length === 0) {
        throw new Error('This Google Sheet has no readable worksheet tabs.');
      }
      setAvailableTabs(meta.sheets);
      const chosenTab =
        selectedTab && meta.sheets.some((s) => s.title === selectedTab)
          ? selectedTab
          : meta.sheets[0].title;
      setSelectedTab(chosenTab);

      const nextConfig: GoogleSheetTrackerConfig = {
        spreadsheetId: meta.spreadsheetId,
        spreadsheetUrl: meta.spreadsheetUrl,
        spreadsheetTitle: meta.spreadsheetTitle,
        sheetName: chosenTab,
        lastSyncedAt: config?.lastSyncedAt,
        connectedEmail: googleUserEmail || config?.connectedEmail || '',
      };
      await persistConfig(nextConfig);
      setSheetInput(meta.spreadsheetUrl);
      onToast(`Added Google Sheet "${meta.spreadsheetTitle}" (Tab: ${chosenTab})`);
    } catch (err: any) {
      if (err instanceof NeedsGoogleAuthError) setHasToken(false);
      setStatusError(err?.message || 'Unable to connect to this Google Sheet.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleTabChange = async (newTab: string) => {
    setSelectedTab(newTab);
    if (config) {
      await persistConfig({ ...config, sheetName: newTab });
      onToast(`Switched active tracking tab to "${newTab}"`);
    }
  };

  const handleRequestCreateSheet = () => {
    setStatusError(null);
    const token = ensureTokenOrPrompt();
    if (!token) return;
    setPendingConfirm({
      type: 'create_sheet',
      title: 'Create New Order Tracking Google Sheet',
      description:
        `This will create a new Google Sheet named "Titan Shilajit — Live Order Tracking" in your Google account (${googleUserEmail || 'Google User'}) and write ${orders.length} order row(s) into the "Orders" tab.`,
      targetName: 'Titan Shilajit — Live Order Tracking (Orders)',
      orderCount: orders.length,
    });
  };

  const handleRequestSyncOrders = () => {
    setStatusError(null);
    if (!config?.spreadsheetId) {
      setStatusError('Connect an existing Google Sheet or create a new tracking sheet first.');
      return;
    }
    const token = ensureTokenOrPrompt();
    if (!token) return;
    const tabName = selectedTab || config.sheetName || availableTabs[0]?.title || '';
    if (!tabName) {
      setStatusError('Click "Connect Sheet" first to load the sheet tab names.');
      return;
    }
    setPendingConfirm({
      type: 'sync_orders',
      title: 'Confirm Sync Orders to Google Sheet',
      description:
        `This will overwrite tab "${tabName}" inside "${config.spreadsheetTitle}" with all ${orders.length} current store order(s) from Hostinger.`,
      targetName: `${config.spreadsheetTitle} -> ${tabName}`,
      orderCount: orders.length,
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const action = pendingConfirm;
    setPendingConfirm(null);

    const token = ensureTokenOrPrompt();
    if (!token) return;

    setIsMutating(true);
    setStatusError(null);
    try {
      if (action.type === 'create_sheet') {
        const created = await createOrderTrackingSheet(token, orders);
        setAvailableTabs(created.sheets);
        setSelectedTab(created.sheetName);
        setSheetInput(created.spreadsheetUrl);
        const nextConfig: GoogleSheetTrackerConfig = {
          spreadsheetId: created.spreadsheetId,
          spreadsheetUrl: created.spreadsheetUrl,
          spreadsheetTitle: created.spreadsheetTitle,
          sheetName: created.sheetName,
          lastSyncedAt: new Date().toISOString(),
          connectedEmail: googleUserEmail || '',
        };
        await persistConfig(nextConfig);
        onToast(`Created Google Sheet & synced ${created.syncedCount} order(s)!`);

        // Load preview rows right away
        const fetched = await readOrdersFromSheet(token, created.spreadsheetId, created.sheetName);
        setSheetRows(fetched.rows);
        setHasLoadedSheetRows(true);
      } else if (action.type === 'sync_orders' && config) {
        const tabName = selectedTab || config.sheetName || availableTabs[0]?.title || '';
        const res = await syncOrdersToSheet(token, config.spreadsheetId, tabName, orders);
        const nextConfig: GoogleSheetTrackerConfig = {
          ...config,
          sheetName: tabName,
          lastSyncedAt: new Date().toISOString(),
          connectedEmail: googleUserEmail || config.connectedEmail || '',
        };
        await persistConfig(nextConfig);
        onToast(`Synced ${res.syncedOrders} order(s) to "${tabName}"!`);

        const fetched = await readOrdersFromSheet(token, config.spreadsheetId, tabName);
        setSheetRows(fetched.rows);
        setHasLoadedSheetRows(true);
      }
    } catch (err: any) {
      if (err instanceof NeedsGoogleAuthError) setHasToken(false);
      setStatusError(err?.message || 'Google Sheets write operation failed.');
    } finally {
      setIsMutating(false);
    }
  };

  const handleReadSheetRows = async () => {
    setStatusError(null);
    if (!config?.spreadsheetId) {
      setStatusError('Connect or create a Google Sheet first.');
      return;
    }
    const token = ensureTokenOrPrompt();
    if (!token) return;

    setIsReading(true);
    try {
      let tabName = selectedTab || config.sheetName;
      if (!tabName || availableTabs.length === 0) {
        const meta = await fetchSpreadsheetMetadata(token, config.spreadsheetId);
        setAvailableTabs(meta.sheets);
        tabName =
          tabName && meta.sheets.some((s) => s.title === tabName)
            ? tabName
            : meta.sheets[0]?.title || '';
        setSelectedTab(tabName);
      }
      if (!tabName) throw new Error('No worksheet tab found in this Google Sheet.');

      const fetched = await readOrdersFromSheet(token, config.spreadsheetId, tabName);
      setSheetRows(fetched.rows);
      setHasLoadedSheetRows(true);
      onToast(`Loaded ${fetched.rows.length} order tracking row(s) from Google Sheet.`);
    } catch (err: any) {
      if (err instanceof NeedsGoogleAuthError) setHasToken(false);
      setStatusError(err?.message || 'Failed to read rows from Google Sheet.');
    } finally {
      setIsReading(false);
    }
  };

  const handleCopySheetUrl = () => {
    if (!config?.spreadsheetUrl) return;
    navigator.clipboard.writeText(config.spreadsheetUrl);
    setCopiedUrl(true);
    onToast('Google Sheet tracking link copied!');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const filteredSheetRows = sheetRows.filter((row) => {
    const q = sheetSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      row.orderNumber.toLowerCase().includes(q) ||
      row.customerName.toLowerCase().includes(q) ||
      row.phone.toLowerCase().includes(q) ||
      row.awb.toLowerCase().includes(q) ||
      row.orderStatus.toLowerCase().includes(q) ||
      row.city.toLowerCase().includes(q)
    );
  });

  const safeSheetUrl =
    config && isValidGoogleSheetUrl(config.spreadsheetUrl)
      ? config.spreadsheetUrl
      : config?.spreadsheetId
      ? `https://docs.google.com/spreadsheets/d/${encodeURIComponent(config.spreadsheetId)}/edit`
      : '';

  return (
    <div className="bg-white rounded-xs border border-[#183D27]/30 p-5 sm:p-6 shadow-xs space-y-5">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3 border-b border-[#10110F]/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#183D27] text-[#D4B66A] flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="font-serif font-bold text-base text-[#10110F]">
                Google Sheets Live Order Tracking
              </h4>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
                  hasToken
                    ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                    : 'bg-amber-50 text-amber-900 border-amber-300'
                }`}
              >
                {hasToken
                  ? `Connected (${googleUserEmail || 'Google'})`
                  : 'Google Sign-In Needed'}
              </span>
            </div>
            <p className="text-xs text-[#66704B]">
              Attach your existing Google Sheet or generate a new live order tracking spreadsheet and sync orders in one click.
            </p>
          </div>
        </div>

        {/* Official Google Sign-In / Sign-Out Control */}
        <div className="flex items-center gap-2 flex-wrap">
          {!hasToken ? (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isAuthorizing}
              className="inline-flex items-center gap-2.5 bg-white hover:bg-[#f8f9fa] text-[#1f1f1f] border border-[#747775] rounded-full px-4 py-2 text-xs font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>{isAuthorizing ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignOut}
              className="px-3 py-1.5 rounded-xs border border-[#10110F]/20 hover:bg-[#F7F3E8] text-[#10110F] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-[#66704B]" />
              <span>Disconnect Google</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Notice / Errors */}
      {statusError && (
        <div className="p-3 rounded-xs bg-amber-50 border border-amber-300 text-amber-950 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span className="flex-1">{statusError}</span>
        </div>
      )}

      {/* Connect Existing Sheet OR Create Ready-Made Order Tracking Sheet */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
        <form onSubmit={handleConnectExistingSheet} className="lg:col-span-7 space-y-1.5">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-[#10110F]">
            Add Existing Google Sheet (Paste Sheet URL or ID)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="flex-1 relative">
              <Link2 className="w-3.5 h-3.5 text-[#66704B] absolute left-3 top-2.5" />
              <input
                type="text"
                value={sheetInput}
                onChange={(e) => setSheetInput(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="w-full pl-8 pr-3 py-2 rounded-xs border border-[#10110F]/20 text-xs font-mono bg-[#F7F3E8] focus:bg-white focus:border-[#183D27] outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isConnecting}
              className="px-4 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              {isConnecting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#D4B66A]" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 text-[#D4B66A]" />
              )}
              <span>{isConnecting ? 'Connecting...' : 'Add This Sheet'}</span>
            </button>
          </div>
        </form>

        <div className="lg:col-span-5 flex flex-wrap items-center gap-2 lg:justify-end">
          <button
            type="button"
            onClick={handleRequestCreateSheet}
            disabled={isMutating}
            className="px-4 py-2 rounded-xs bg-[#B88A32] hover:bg-[#10110F] hover:text-[#D4B66A] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isMutating ? 'Working...' : 'Create & Give Google Sheet'}</span>
          </button>

          {config?.spreadsheetId && (
            <button
              type="button"
              onClick={handleRequestSyncOrders}
              disabled={isMutating}
              className="px-4 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <UploadCloud className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>Sync {orders.length} Orders</span>
            </button>
          )}
        </div>
      </div>

      {/* Connected Google Sheet Link & Tab Selector */}
      {config?.spreadsheetId && (
        <div className="p-4 rounded-xs bg-[#F7F3E8] border border-[#183D27]/25 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-xs bg-emerald-100 text-emerald-900">
                  Active Tracking Sheet
                </span>
                <strong className="text-sm font-serif text-[#10110F] truncate">
                  {config.spreadsheetTitle}
                </strong>
              </div>
              <p className="text-[11px] font-mono text-[#66704B] truncate">
                {safeSheetUrl}
              </p>
              {config.lastSyncedAt && (
                <p className="text-[10px] text-[#66704B]">
                  Last synced: {new Date(config.lastSyncedAt).toLocaleString('en-IN')}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {availableTabs.length > 0 && (
                <select
                  value={selectedTab}
                  onChange={(e) => handleTabChange(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xs border border-[#10110F]/20 bg-white text-xs font-bold text-[#10110F]"
                  aria-label="Worksheet Tab"
                >
                  {availableTabs.map((t) => (
                    <option key={t.sheetId} value={t.title}>
                      Tab: {t.title}
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={handleReadSheetRows}
                disabled={isReading}
                className="px-3 py-1.5 rounded-xs bg-white hover:bg-[#10110F] hover:text-[#F7F3E8] border border-[#10110F]/20 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isReading ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <DownloadCloud className="w-3.5 h-3.5 text-[#183D27]" />
                )}
                <span>{isReading ? 'Loading...' : 'Track From Sheet'}</span>
              </button>

              <button
                type="button"
                onClick={handleCopySheetUrl}
                className="px-3 py-1.5 rounded-xs bg-white hover:bg-[#EEE8D7] border border-[#10110F]/20 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
              </button>

              {safeSheetUrl && (
                <a
                  href={safeSheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                >
                  <span>Open Google Sheet</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Live Order Tracking Table Read From Google Sheet */}
      {hasLoadedSheetRows && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#10110F]">
              Live Order Tracking View ({filteredSheetRows.length} rows from Google Sheet)
            </span>
            <div className="relative max-w-xs w-full">
              <Search className="w-3.5 h-3.5 text-[#66704B] absolute left-2.5 top-2" />
              <input
                type="text"
                value={sheetSearch}
                onChange={(e) => setSheetSearch(e.target.value)}
                placeholder="Filter by Order #, Name, AWB, Status..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xs border border-[#10110F]/20 text-xs bg-white"
              />
            </div>
          </div>

          {filteredSheetRows.length === 0 ? (
            <p className="text-xs text-[#66704B] italic py-4 text-center border border-dashed border-[#10110F]/20 rounded-xs">
              No matching order rows found in "{selectedTab || config?.sheetName}". Click "Sync {orders.length} Orders" above to populate the sheet.
            </p>
          ) : (
            <div className="overflow-x-auto border border-[#10110F]/15 rounded-xs">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[#183D27] text-[#F7F3E8] text-[10px] uppercase tracking-wider">
                    <th className="p-2.5">Order #</th>
                    <th className="p-2.5">Customer</th>
                    <th className="p-2.5">City / PIN</th>
                    <th className="p-2.5">Items</th>
                    <th className="p-2.5">Total</th>
                    <th className="p-2.5">Payment</th>
                    <th className="p-2.5">Order Status</th>
                    <th className="p-2.5">AWB / Tracking</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#10110F]/10 bg-white">
                  {filteredSheetRows.slice(0, 50).map((row) => (
                    <tr key={`${row.rowNumber}-${row.orderNumber}`} className="hover:bg-[#F7F3E8]/60">
                      <td className="p-2.5 font-mono font-bold text-[#10110F] whitespace-nowrap">
                        {row.orderNumber || `Row ${row.rowNumber}`}
                      </td>
                      <td className="p-2.5">
                        <div className="font-bold text-[#10110F]">{row.customerName || '—'}</div>
                        <div className="text-[10px] text-[#66704B] font-mono">{row.phone}</div>
                      </td>
                      <td className="p-2.5 text-[11px] text-[#66704B]">
                        {[row.city, row.pincode].filter(Boolean).join(' • ') || '—'}
                      </td>
                      <td className="p-2.5 text-[11px] max-w-[220px] truncate" title={row.itemsOrdered}>
                        {row.itemsOrdered || '—'}
                      </td>
                      <td className="p-2.5 font-mono font-bold text-[#183D27] whitespace-nowrap">
                        {row.total ? `₹${row.total}` : '—'}
                      </td>
                      <td className="p-2.5 text-[11px]">
                        <span className="font-semibold">{row.paymentStatus || row.paymentMethod || '—'}</span>
                      </td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded-xs bg-[#F7F3E8] border border-[#10110F]/15 text-[10px] font-bold uppercase text-[#10110F]">
                          {row.orderStatus || '—'}
                        </span>
                      </td>
                      <td className="p-2.5 font-mono text-[11px]">
                        {row.awb ? (
                          <a
                            href={`https://www.delhivery.com/track/package/${encodeURIComponent(row.awb)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#183D27] font-bold hover:underline inline-flex items-center gap-1"
                          >
                            <span>{row.awb}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-[#66704B]">Pending AWB</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Mandatory Confirmation Dialog Before Writing to Google Sheets */}
      {pendingConfirm && (
        <div
          className="fixed inset-0 z-50 bg-[#10110F]/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPendingConfirm(null)}
        >
          <div
            className="w-full max-w-md bg-white rounded-sm shadow-2xl border border-[#B88A32]/50 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#183D27] text-[#F7F3E8] p-4 flex items-center justify-between border-b border-[#B88A32]/30">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#D4B66A]" />
                <h5 className="font-serif text-base font-bold">{pendingConfirm.title}</h5>
              </div>
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-[#10110F] leading-relaxed">{pendingConfirm.description}</p>
              <div className="p-3 rounded-xs bg-[#F7F3E8] border border-[#10110F]/15 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#66704B]">Destination Sheet:</span>
                  <strong className="text-[#10110F]">{pendingConfirm.targetName}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#66704B]">Orders to Write:</span>
                  <strong className="text-[#183D27]">{pendingConfirm.orderCount} row(s)</strong>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#10110F]/10">
                <button
                  type="button"
                  onClick={() => setPendingConfirm(null)}
                  className="px-4 py-2 rounded-xs border border-[#10110F]/20 text-xs font-bold uppercase hover:bg-gray-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeConfirmedAction}
                  className="px-5 py-2 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#D4B66A] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Confirm &amp; Write to Google Sheet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
