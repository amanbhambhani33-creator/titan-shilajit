import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AdminRole, AdminPermissions, AdminUserRecord, AccessRequestRecord } from '../types';
import { authFetch, setInMemoryAuthToken } from '../utils/authSession';

export const DEFAULT_ROLE_PERMISSIONS: Record<AdminRole, AdminPermissions> = {
  super_admin: {
    canEditProducts: true,
    canEditBanners: true,
    canEditContent: true,
    canManageUsers: true,
    canSyncCloud: true,
    canExportData: true,
  },
  store_manager: {
    canEditProducts: true,
    canEditBanners: true,
    canEditContent: true,
    canManageUsers: false,
    canSyncCloud: true,
    canExportData: true,
  },
  content_editor: {
    canEditProducts: false,
    canEditBanners: true,
    canEditContent: true,
    canManageUsers: false,
    canSyncCloud: false,
    canExportData: false,
  },
  inventory_associate: {
    canEditProducts: true,
    canEditBanners: false,
    canEditContent: false,
    canManageUsers: false,
    canSyncCloud: false,
    canExportData: false,
  },
  viewer: {
    canEditProducts: false,
    canEditBanners: false,
    canEditContent: false,
    canManageUsers: false,
    canSyncCloud: false,
    canExportData: false,
  },
};

interface AuthUserSummary {
  uid: string;
  email: string | null;
  displayName?: string | null;
}

interface AuthContextType {
  user: AuthUserSummary | null;
  currentProfile: AdminUserRecord | null;
  loading: boolean;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  needsBootstrap: boolean;
  dbConnected: boolean;
  hasEnvBootstrap: boolean;
  rootAdminEmail: string;
  dbMissingVars: string[];
  dbErrorCode: string | null;
  authError: string | null;
  adminUsers: AdminUserRecord[];
  accessRequests: AccessRequestRecord[];
  signIn: (email: string, pass: string) => Promise<boolean>;
  bootstrapAdmin: (email: string, name: string, pass: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
  refreshAdminUsers: () => Promise<void>;
  submitAccessRequest: (
    name: string,
    email: string,
    requestedRole: AdminRole,
    reason: string,
    password?: string
  ) => Promise<{ success: boolean; message: string }>;
  approveAccessRequest: (
    requestId: string,
    assignedRole: AdminRole,
    assignedPassword?: string,
    customPermissions?: Partial<AdminPermissions>
  ) => Promise<boolean>;
  rejectAccessRequest: (requestId: string) => Promise<boolean>;
  updateAdminUser: (
    userId: string,
    updates: {
      role?: AdminRole;
      status?: 'active' | 'pending' | 'revoked';
      assignedPassword?: string;
      permissions?: Partial<AdminPermissions>;
    }
  ) => Promise<boolean>;
  createAdminUser: (payload: {
    name: string;
    email: string;
    role: AdminRole;
    password: string;
    permissions?: Partial<AdminPermissions>;
  }) => Promise<{ success: boolean; error?: string }>;
  revokeAdminAccess: (userId: string) => Promise<boolean>;
  deleteAdminUser: (userId: string) => Promise<boolean>;
  hasPermission: (permissionKey: keyof AdminPermissions) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUserSummary | null>(null);
  const [currentProfile, setCurrentProfile] = useState<AdminUserRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [needsBootstrap, setNeedsBootstrap] = useState<boolean>(false);
  const [dbConnected, setDbConnected] = useState<boolean>(true);
  const [hasEnvBootstrap, setHasEnvBootstrap] = useState<boolean>(false);
  const [rootAdminEmail, setRootAdminEmail] = useState<string>('amanbhambhani33@gmail.com');
  const [dbMissingVars, setDbMissingVars] = useState<string[]>([]);
  const [dbErrorCode, setDbErrorCode] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [accessRequests, setAccessRequests] = useState<AccessRequestRecord[]>([]);

  const refreshAdminUsers = async () => {
    try {
      const res = await authFetch('/api/users/admins');
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        setAdminUsers(Array.isArray(data.adminUsers) ? data.adminUsers : []);
        setAccessRequests(Array.isArray(data.accessRequests) ? data.accessRequests : []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await authFetch('/api/users/me');
        if (res.ok && mounted) {
          const data = await res.json();
          setNeedsBootstrap(Boolean(data.needsBootstrap));
          if (typeof data.dbConnected === 'boolean') {
            setDbConnected(data.dbConnected);
          }
          setHasEnvBootstrap(Boolean(data.hasEnvBootstrap));
          if (typeof data.rootAdminEmail === 'string' && data.rootAdminEmail.trim()) {
            setRootAdminEmail(data.rootAdminEmail.trim());
          }
          if (Array.isArray(data.dbMissingVars)) {
            setDbMissingVars(data.dbMissingVars);
          }
          setDbErrorCode(data.dbErrorCode ? String(data.dbErrorCode) : null);
          if (data.authenticated && data.user) {
            setUser({
              uid: data.user.id,
              email: data.user.email,
              displayName: data.user.name,
            });
            setCurrentProfile({
              id: data.user.id,
              email: data.user.email,
              name: data.user.name,
              role: data.user.role,
              isPermanent: Boolean(data.user.isPermanent),
              status: 'active',
              permissions: data.user.permissions || DEFAULT_ROLE_PERMISSIONS.viewer,
              createdAt: new Date().toISOString(),
            });
            refreshAdminUsers();
          }
        }
      } catch {
        // offline/db unavailable in preview
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const clearAuthError = () => setAuthError(null);

  const signIn = async (email: string, pass: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await authFetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password: pass }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Authentication failed.');
        return false;
      }
      if (data.token) {
        setInMemoryAuthToken(data.token);
      }
      setUser({
        uid: data.user.id,
        email: data.user.email,
        displayName: data.user.name,
      });
      setCurrentProfile(data.user);
      setNeedsBootstrap(false);
      await refreshAdminUsers();
      return true;
    } catch {
      setAuthError('Unable to reach server for authentication.');
      return false;
    }
  };

  const bootstrapAdmin = async (email: string, name: string, pass: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const res = await authFetch('/api/users/bootstrap-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), name: name.trim(), password: pass }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        setAuthError(data.error || 'Failed to initialize root administrator.');
        return false;
      }
      if (data.token) {
        setInMemoryAuthToken(data.token);
      }
      setUser({
        uid: data.user.id,
        email: data.user.email,
        displayName: data.user.name,
      });
      setCurrentProfile({
        ...data.user,
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      setNeedsBootstrap(false);
      await refreshAdminUsers();
      return true;
    } catch {
      setAuthError('Unable to reach server to complete admin setup.');
      return false;
    }
  };

  const signOut = async (): Promise<void> => {
    try {
      await authFetch('/api/users/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setInMemoryAuthToken(null);
    setUser(null);
    setCurrentProfile(null);
  };

  const submitAccessRequest = async (
    name: string,
    email: string,
    requestedRole: AdminRole,
    reason: string,
    password: string = ''
  ): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await fetch('/api/users/access-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, requestedRole, reason, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        return { success: false, message: data.error || 'Failed to submit request.' };
      }
      return {
        success: true,
        message: data.message || 'Access request submitted for Super Admin approval.',
      };
    } catch {
      return { success: false, message: 'Server unavailable while submitting request.' };
    }
  };

  const approveAccessRequest = async (
    requestId: string,
    assignedRole: AdminRole,
    assignedPassword?: string,
    customPermissions?: Partial<AdminPermissions>
  ): Promise<boolean> => {
    const res = await authFetch(`/api/users/access-requests/${encodeURIComponent(requestId)}/approve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: assignedRole,
        password: assignedPassword || undefined,
        permissions: customPermissions
          ? { ...(DEFAULT_ROLE_PERMISSIONS[assignedRole] || DEFAULT_ROLE_PERMISSIONS.viewer), ...customPermissions }
          : DEFAULT_ROLE_PERMISSIONS[assignedRole],
      }),
    });
    if (res.ok) {
      await refreshAdminUsers();
      return true;
    }
    return false;
  };

  const rejectAccessRequest = async (requestId: string): Promise<boolean> => {
    const res = await authFetch(`/api/users/access-requests/${encodeURIComponent(requestId)}/reject`, {
      method: 'PUT',
    });
    if (res.ok) {
      await refreshAdminUsers();
      return true;
    }
    return false;
  };

  const updateAdminUser = async (
    userId: string,
    updates: {
      role?: AdminRole;
      status?: 'active' | 'pending' | 'revoked';
      assignedPassword?: string;
      permissions?: Partial<AdminPermissions>;
    }
  ): Promise<boolean> => {
    const existing = adminUsers.find((u) => u.id === userId || u.email === userId);
    const res = await authFetch(`/api/users/admins/${encodeURIComponent(existing?.id || userId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: updates.role,
        status: updates.status,
        password: updates.assignedPassword,
        permissions: updates.permissions && existing
          ? { ...existing.permissions, ...updates.permissions }
          : updates.permissions,
      }),
    });
    if (res.ok) {
      await refreshAdminUsers();
      return true;
    }
    const data = await res.json().catch(() => ({}));
    if (data.error) setAuthError(data.error);
    return false;
  };

  const createAdminUser = async (payload: {
    name: string;
    email: string;
    role: AdminRole;
    password: string;
    permissions?: Partial<AdminPermissions>;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await authFetch('/api/users/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        if (data.error) setAuthError(data.error);
        return { success: false, error: data.error || 'Failed to create admin user.' };
      }
      await refreshAdminUsers();
      return { success: true };
    } catch {
      return { success: false, error: 'Unable to reach server to create admin user.' };
    }
  };

  const revokeAdminAccess = async (userId: string): Promise<boolean> => {
    return updateAdminUser(userId, { status: 'revoked' });
  };

  const deleteAdminUser = async (userId: string): Promise<boolean> => {
    const res = await authFetch(`/api/users/admins/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await refreshAdminUsers();
      return true;
    }
    const data = await res.json().catch(() => ({}));
    if (data.error) setAuthError(data.error);
    return false;
  };

  const isAdmin = Boolean(user && currentProfile);
  const isSuperAdmin = Boolean(
    currentProfile?.isPermanent || currentProfile?.role === 'super_admin'
  );

  const hasPermission = (permissionKey: keyof AdminPermissions): boolean => {
    if (isSuperAdmin) return true;
    if (!currentProfile || !currentProfile.permissions) return false;
    return Boolean(currentProfile.permissions[permissionKey]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        currentProfile,
        loading,
        isAdmin,
        isSuperAdmin,
        needsBootstrap,
        dbConnected,
        hasEnvBootstrap,
        rootAdminEmail,
        dbMissingVars,
        dbErrorCode,
        authError,
        adminUsers,
        accessRequests,
        signIn,
        bootstrapAdmin,
        signOut,
        clearAuthError,
        refreshAdminUsers,
        submitAccessRequest,
        approveAccessRequest,
        rejectAccessRequest,
        updateAdminUser,
        createAdminUser,
        revokeAdminAccess,
        deleteAdminUser,
        hasPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
