import React, { useState, useEffect } from 'react';
import {
  Server,
  Database,
  Download,
  CheckCircle2,
  RefreshCw,
  HardDrive,
  ShieldCheck,
  AlertCircle,
  Layers,
  Key,
  ArrowDownToLine,
} from 'lucide-react';
import { useStoreContent } from '../context/StoreContentContext';
import { authFetch } from '../utils/authSession';

interface AdminHostingerSectionProps {
  onToast: (msg: string) => void;
}

interface HostingerStatusResponse {
  success: boolean;
  databaseConnected: boolean;
  databaseConfigured: boolean;
  counts?: {
    products: number;
    orders: number;
    users: number;
    reviews: number;
    coupons: number;
    migrations: number;
  };
  uploadsDir?: string;
}

export const AdminHostingerSection: React.FC<AdminHostingerSectionProps> = ({ onToast }) => {
  const { products, reviews, orders, refreshStoreData } = useStoreContent();

  const [status, setStatus] = useState<HostingerStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);
  const [isPulling, setIsPulling] = useState<boolean>(false);
  const [isMigrating, setIsMigrating] = useState<boolean>(false);
  const [confirmingMigrate, setConfirmingMigrate] = useState<boolean>(false);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState<boolean>(false);
  const [migrationResult, setMigrationResult] = useState<string | null>(null);

  const [heldUploadsCount, setHeldUploadsCount] = useState<number | null>(null);

  // Env-based MariaDB connection test state
  const [isTestingMysql, setIsTestingMysql] = useState<boolean>(false);
  const [mysqlTestResult, setMysqlTestResult] = useState<{ success: boolean; message: string } | null>(null);

  const fetchStatus = async () => {
    try {
      setLoadingStatus(true);
      const [statusRes, uploadsRes] = await Promise.all([
        authFetch('/api/hostinger/status'),
        authFetch('/api/uploads/list').catch(() => null),
      ]);
      const data = await statusRes.json().catch(() => null);
      if (data && data.success) {
        setStatus(data);
      }
      if (uploadsRes && uploadsRes.ok) {
        const upData = await uploadsRes.json().catch(() => null);
        if (upData && typeof upData.count === 'number') {
          setHeldUploadsCount(upData.count);
        }
      }
    } catch {
      // Ignored
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleRefreshFromMariaDb = async () => {
    setIsPulling(true);
    setMigrationResult(null);
    try {
      await refreshStoreData();
      await fetchStatus();
      setMigrationResult('Store catalog, reviews, settings, and orders refreshed from Hostinger MariaDB.');
      onToast('Refreshed live data from Hostinger MariaDB!');
    } catch (err: any) {
      setMigrationResult(err?.message || 'Failed to refresh from Hostinger MariaDB.');
    } finally {
      setIsPulling(false);
    }
  };

  const handleMigrateFromFirestore = async () => {
    setConfirmingMigrate(false);
    setIsMigrating(true);
    setMigrationResult(null);
    try {
      const res = await authFetch('/api/hostinger/migrate-firestore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.success) {
        const rep = data.report || {};
        setMigrationResult(
          `Firestore read-only migration completed. Products: ${rep.products ?? 0}, Reviews: ${rep.reviews ?? 0}, Coupons: ${rep.coupons ?? 0}, Orders: ${rep.orders ?? 0}.`
        );
        onToast('Firestore data imported into Hostinger MariaDB successfully!');
        await refreshStoreData();
        await fetchStatus();
      } else {
        setMigrationResult(data?.error || 'Migration failed. Ensure MariaDB is running and configured.');
        onToast(data?.error || 'Migration notice.');
      }
    } catch (err: any) {
      setMigrationResult(err?.message || 'Migration failed.');
      onToast('Migration request failed.');
    } finally {
      setIsMigrating(false);
    }
  };

  const handleDownloadBackup = async () => {
    setIsDownloadingBackup(true);
    try {
      const res = await authFetch('/api/hostinger/backup-download');
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        onToast(err?.error || 'Unable to export MariaDB backup.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `titan-mariadb-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onToast('Hostinger MariaDB backup downloaded!');
    } catch {
      onToast('Failed to download backup.');
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  const handleTestMysql = async () => {
    setIsTestingMysql(true);
    setMysqlTestResult(null);
    try {
      const res = await authFetch('/api/hostinger/test-mysql', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) {
        setMysqlTestResult({ success: true, message: data.message });
        onToast('Hostinger MariaDB / MySQL connection verified!');
      } else {
        setMysqlTestResult({
          success: false,
          message: data.error || 'MariaDB connection failed. Verify DB_* environment variables on Hostinger.',
        });
      }
    } catch (err: any) {
      setMysqlTestResult({ success: false, message: err?.message || 'Connection error' });
    } finally {
      setIsTestingMysql(false);
    }
  };

  const dbOnline = Boolean(status?.databaseConnected);

  return (
    <div id="admin-hostinger-section" className="space-y-6">
      {/* Primary Architecture Banner */}
      <div className="bg-[#10110F] text-[#F7F3E8] p-6 sm:p-8 rounded-sm border border-[#B88A32]/40 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#183D27] text-[#D4B66A] text-[10px] font-bold uppercase tracking-widest mb-2 border border-[#B88A32]/40">
              <Server className="w-3.5 h-3.5 text-[#25D366]" />
              <span>HOSTINGER NODE.JS + MARIADB PRIMARY ENGINE</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              Hostinger MariaDB &amp; Image Storage Center
            </h2>
            <p className="text-xs text-[#EEE8D7]/80 font-sans mt-1 max-w-2xl leading-relaxed">
              Live products, variants, orders, inventory, customer accounts, coupons, and product imagery run directly on your Hostinger Node.js backend, MariaDB database, and local <code className="font-mono text-[#D4B66A]">/uploads</code> storage. Firebase is used strictly as an optional read-only migration source.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefreshFromMariaDb}
              disabled={isPulling}
              className="px-4 py-2.5 rounded-xs bg-[#25D366] hover:bg-[#20ba5a] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isPulling ? 'animate-spin' : ''}`} />
              <span>{isPulling ? 'Refreshing...' : 'Refresh MariaDB State'}</span>
            </button>

            {confirmingMigrate ? (
              <div className="flex items-center gap-1.5 bg-[#10110F]/70 border border-[#B88A32]/60 px-2.5 py-1.5 rounded-xs">
                <span className="text-[11px] text-[#EEE8D7] mr-1">Read-only import?</span>
                <button
                  type="button"
                  onClick={handleMigrateFromFirestore}
                  disabled={isMigrating}
                  className="px-2.5 py-1 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingMigrate(false)}
                  className="px-2 py-1 rounded-xs bg-white/10 hover:bg-white/20 text-[#EEE8D7] text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingMigrate(true)}
                disabled={isMigrating}
                className="px-4 py-2.5 rounded-xs bg-[#B88A32] hover:bg-[#D4B66A] text-[#10110F] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
                title="One-time read-only import from legacy Firestore into Hostinger MariaDB"
              >
                <ArrowDownToLine className={`w-3.5 h-3.5 ${isMigrating ? 'animate-bounce' : ''}`} />
                <span>{isMigrating ? 'Importing...' : 'Import Firestore (Read-Only)'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadBackup}
              disabled={isDownloadingBackup}
              className="px-4 py-2.5 rounded-xs bg-white/10 hover:bg-white/20 text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 border border-white/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#D4B66A]" />
              <span>{isDownloadingBackup ? 'Exporting...' : 'Download JSON Backup'}</span>
            </button>
          </div>
        </div>

        {migrationResult && (
          <div className="mt-4 p-3 rounded-xs bg-emerald-950/80 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{migrationResult}</span>
          </div>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xs border border-[#10110F]/15 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#66704B]">MariaDB Status</span>
            <Database className="w-4 h-4 text-[#183D27]" />
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${dbOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <strong className="text-base text-[#10110F] font-serif">
              {loadingStatus
                ? 'Checking...'
                : dbOnline
                ? 'MariaDB Connected'
                : status?.databaseConfigured
                ? 'DB Reachable Check Pending'
                : 'Env Not Configured'}
            </strong>
          </div>
          <p className="text-[10px] text-[#66704B] mt-1">
            mysql2/promise connection pool
          </p>
        </div>

        <div className="bg-white p-5 rounded-xs border border-[#10110F]/15 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#66704B]">Orders in MariaDB</span>
            <HardDrive className="w-4 h-4 text-[#B88A32]" />
          </div>
          <strong className="text-2xl font-serif font-bold text-[#10110F]">
            {loadingStatus ? '...' : status?.counts?.orders ?? orders.length}
          </strong>
          <p className="text-[10px] text-[#66704B] mt-1">
            orders + order_items + shipping
          </p>
        </div>

        <div className="bg-white p-5 rounded-xs border border-[#10110F]/15 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#66704B]">Catalog &amp; Hostinger Uploads</span>
            <Layers className="w-4 h-4 text-[#183D27]" />
          </div>
          <strong className="text-2xl font-serif font-bold text-[#10110F]">
            {loadingStatus ? '...' : status?.counts?.products ?? products.length} Products
          </strong>
          <p className="text-[10px] text-[#66704B] mt-1">
            {heldUploadsCount !== null
              ? `${heldUploadsCount} picture(s) held in /uploads`
              : `Local images in ${status?.uploadsDir || '/uploads'}`}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xs border border-[#10110F]/15 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#66704B]">Reviews &amp; Coupons</span>
            <ShieldCheck className="w-4 h-4 text-[#B88A32]" />
          </div>
          <strong className="text-2xl font-serif font-bold text-[#10110F]">
            {loadingStatus ? '...' : status?.counts?.reviews ?? reviews.length} Reviews
          </strong>
          <p className="text-[10px] text-[#66704B] mt-1">
            {status?.counts?.coupons ?? 0} Coupons • {status?.counts?.users ?? 0} Users
          </p>
        </div>
      </div>

      {/* Hostinger MariaDB Connection Verification */}
      <div className="bg-white p-6 sm:p-7 rounded-xs border border-[#10110F]/15 shadow-xs space-y-4">
        <div className="border-b border-[#10110F]/10 pb-3 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#10110F] flex items-center gap-2">
              <Key className="w-4 h-4 text-[#B88A32]" />
              <span>Verify Hostinger MariaDB / MySQL Pool</span>
            </h3>
            <p className="text-xs text-[#66704B]">
              Credentials (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`) are read strictly from Hostinger environment variables on the backend.
            </p>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-[#183D27] bg-[#F7F3E8] px-2.5 py-1 rounded-full border border-[#10110F]/10">
            Env Secured
          </span>
        </div>

        {mysqlTestResult && (
          <div
            className={`p-3 rounded-xs text-xs flex items-center gap-2 ${
              mysqlTestResult.success
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                : 'bg-amber-50 text-amber-900 border border-amber-300'
            }`}
          >
            {mysqlTestResult.success ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            )}
            <span>{mysqlTestResult.message}</span>
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleTestMysql}
            disabled={isTestingMysql}
            className="px-4 py-2.5 rounded-xs bg-[#183D27] hover:bg-[#10110F] text-[#F7F3E8] text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isTestingMysql ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Database className="w-3.5 h-3.5 text-[#D4B66A]" />}
            <span>{isTestingMysql ? 'Testing Pool...' : 'Test MariaDB Connection'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
