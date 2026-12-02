import express from "express";
import crypto from "crypto";
import {
  db,
  ensureDatabaseSchema,
  getDbMissingEnvVars,
  getLastDbErrorCode,
  isDbConfigured,
  isDbConnectionError,
  isDbInCooldown,
  markDbUnreachable,
  markDbReachable,
} from "../db.js";
import {
  ROOT_ADMIN_EMAIL,
  DEFAULT_ROLE_PERMISSIONS,
  hashPassword,
  verifyPassword,
  timingSafeEqualStr,
  createAdminSession,
  createEnvRootSessionToken,
  resolveAdminAuth,
  requireAdmin,
  setSessionCookie,
  clearSessionCookie,
  rateLimit,
} from "../middleware/auth.js";

const router = express.Router();

function formatAdminRow(row) {
  let permissions = DEFAULT_ROLE_PERMISSIONS[row.role] || DEFAULT_ROLE_PERMISSIONS.viewer;
  try {
    if (row.permissions_json) permissions = JSON.parse(row.permissions_json);
  } catch {
    // fallback
  }
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    isPermanent: Boolean(row.is_permanent),
    status: row.status,
    permissions,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    approvedBy: row.approved_by || undefined,
    approvedAt:
      row.approved_at instanceof Date ? row.approved_at.toISOString() : row.approved_at || undefined,
    lastLogin:
      row.last_login instanceof Date ? row.last_login.toISOString() : row.last_login || undefined,
  };
}

// GET /api/users/me -> Check active admin session or first-run bootstrap state
router.get("/me", async (req, res) => {
  if (isDbConfigured() && !isDbInCooldown()) {
    await ensureDatabaseSchema();
  }
  const auth = await resolveAdminAuth(req);
  let needsBootstrap = false;
  let dbConnected = false;
  let dbErrorCode = isDbConfigured() ? getLastDbErrorCode() : "ENV_NOT_CONFIGURED";
  const dbMissingVars = getDbMissingEnvVars();
  const hasEnvBootstrap = Boolean(process.env.ADMIN_BOOTSTRAP_PASSWORD);
  if (isDbConfigured() && !isDbInCooldown()) {
    try {
      const [rows] = await db.execute(
        "SELECT COUNT(*) AS cnt FROM admin_users WHERE status = 'active'"
      );
      markDbReachable();
      dbConnected = true;
      dbErrorCode = null;
      const count = Array.isArray(rows) && rows[0] ? Number(rows[0].cnt) : 0;
      needsBootstrap = !hasEnvBootstrap && count === 0;
    } catch (err) {
      if (err?.code) dbErrorCode = String(err.code);
      if (isDbConnectionError(err)) markDbUnreachable(err);
      needsBootstrap = false;
      dbConnected = false;
    }
  }
  return res.json({
    success: true,
    authenticated: auth.authenticated,
    user: auth.authenticated ? auth.user : null,
    rootAdminEmail: ROOT_ADMIN_EMAIL,
    needsBootstrap,
    dbConnected,
    dbMissingVars,
    dbErrorCode,
    hasEnvBootstrap,
  });
});

// POST /api/users/bootstrap-admin -> One-time root admin claim when DB has no admins & ADMIN_BOOTSTRAP_PASSWORD is unset
router.post(
  "/bootstrap-admin",
  rateLimit({ windowMs: 60_000 * 15, max: 10, keyPrefix: "bootstrap" }),
  async (req, res) => {
    if (!isDbConfigured()) {
      return res.status(503).json({ success: false, error: "Database connection not configured." });
    }
    if (process.env.ADMIN_BOOTSTRAP_PASSWORD) {
      return res.status(403).json({
        success: false,
        error: "Bootstrap is locked because ADMIN_BOOTSTRAP_PASSWORD is configured in environment.",
      });
    }
    try {
      await ensureDatabaseSchema();
      const [rows] = await db.execute(
        "SELECT COUNT(*) AS cnt FROM admin_users WHERE status = 'active'"
      );
      const existingCount = Array.isArray(rows) && rows[0] ? Number(rows[0].cnt) : 0;
      if (existingCount > 0) {
        return res.status(403).json({
          success: false,
          error: "Root admin account has already been claimed.",
        });
      }

      const { email, name, password } = req.body || {};
      const cleanEmail = String(email || ROOT_ADMIN_EMAIL).trim().toLowerCase();
      const cleanName = String(name || "Titan Super Admin").trim().slice(0, 120);
      const cleanPassword = String(password || "");
      if (cleanPassword.length < 8) {
        return res.status(400).json({
          success: false,
          error: "Password must be at least 8 characters.",
        });
      }

      const id = `admin-${crypto.randomUUID()}`;
      const passwordHash = hashPassword(cleanPassword);
      const permissions = DEFAULT_ROLE_PERMISSIONS.super_admin;

      await db.execute(
        `INSERT INTO admin_users (
          id, email, name, role, password_hash, is_permanent, status,
          permissions_json, approved_by, approved_at, last_login
        ) VALUES (?, ?, ?, 'super_admin', ?, 1, 'active', ?, 'bootstrap', NOW(), NOW())`,
        [id, cleanEmail, cleanName, passwordHash, JSON.stringify(permissions)]
      );

      const session = await createAdminSession(id, req);
      setSessionCookie(res, session.token, req);

      return res.status(201).json({
        success: true,
        token: session.token,
        user: {
          id,
          email: cleanEmail,
          name: cleanName,
          role: "super_admin",
          isPermanent: true,
          permissions,
        },
      });
    } catch (err) {
      console.error("[POST /api/users/bootstrap-admin] Error:", err);
      return res.status(500).json({ success: false, error: "Failed to initialize admin account." });
    }
  }
);

// POST /api/users/login -> Server-side verified admin login
router.post(
  "/login",
  rateLimit({ windowMs: 60_000 * 15, max: 20, keyPrefix: "login" }),
  async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");
    if (!email || !password) {
      return res.status(400).json({ success: false, error: "Email and password are required." });
    }

    const envBootstrap = String(process.env.ADMIN_BOOTSTRAP_PASSWORD || "").trim();
    const matchesEnvBootstrap = Boolean(
      envBootstrap &&
        email === ROOT_ADMIN_EMAIL &&
        timingSafeEqualStr(password, envBootstrap)
    );

    const issueEnvFallbackLogin = () => {
      const session = createEnvRootSessionToken();
      setSessionCookie(res, session.token, req);
      return res.json({
        success: true,
        token: session.token,
        expiresAt: session.expiresAt.toISOString(),
        envFallbackSession: true,
        dbConnected: false,
        user: {
          id: "admin-root-titan",
          email: ROOT_ADMIN_EMAIL,
          name: "Titan Super Admin",
          role: "super_admin",
          isPermanent: true,
          status: "active",
          permissions: DEFAULT_ROLE_PERMISSIONS.super_admin,
          createdAt: new Date().toISOString(),
        },
      });
    };

    if (!isDbConfigured() || isDbInCooldown()) {
      if (matchesEnvBootstrap) {
        return issueEnvFallbackLogin();
      }
      if (envBootstrap) {
        return res.status(401).json({
          success: false,
          code: "INVALID_CREDENTIALS_DB_OFFLINE",
          error:
            "Hostinger MariaDB is offline, and the email or password does not match the configured ADMIN_BOOTSTRAP_PASSWORD secret.",
        });
      }
      return res.status(503).json({
        success: false,
        code: "DB_UNAVAILABLE",
        error: "Hostinger MariaDB database is not reachable.",
      });
    }

    try {
      const schemaOk = await ensureDatabaseSchema();
      if (!schemaOk && isDbInCooldown()) {
        if (matchesEnvBootstrap) {
          return issueEnvFallbackLogin();
        }
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          error: "Hostinger MariaDB database is not reachable.",
        });
      }

      // Look up admin user in MariaDB
      const [rows] = await db.execute(
        "SELECT * FROM admin_users WHERE LOWER(email) = ? LIMIT 1",
        [email]
      );
      let userRow = Array.isArray(rows) && rows[0] ? rows[0] : null;

      // Support configured ADMIN_BOOTSTRAP_PASSWORD for the root super admin
      if (matchesEnvBootstrap) {
        if (!userRow) {
          const newId = "admin-root-titan";
          await db.execute(
            `INSERT INTO admin_users (
              id, email, name, role, password_hash, is_permanent, status,
              permissions_json, approved_by, approved_at, last_login
            ) VALUES (?, ?, 'Titan Super Admin', 'super_admin', ?, 1, 'active', ?, 'env_bootstrap', NOW(), NOW())`,
            [
              newId,
              ROOT_ADMIN_EMAIL,
              hashPassword(password),
              JSON.stringify(DEFAULT_ROLE_PERMISSIONS.super_admin),
            ]
          );
          const [fresh] = await db.execute("SELECT * FROM admin_users WHERE id = ? LIMIT 1", [
            newId,
          ]);
          userRow = fresh[0];
        } else {
          await db.execute(
            "UPDATE admin_users SET status = 'active', is_permanent = 1, role = 'super_admin', password_hash = ?, last_login = NOW() WHERE id = ?",
            [hashPassword(password), userRow.id]
          );
          const [fresh] = await db.execute("SELECT * FROM admin_users WHERE id = ? LIMIT 1", [
            userRow.id,
          ]);
          if (fresh[0]) userRow = fresh[0];
        }
      } else {
        if (!userRow) {
          return res.status(401).json({ success: false, error: "Invalid email or password." });
        }
        if (userRow.status === "pending") {
          return res.status(403).json({
            success: false,
            error: "Your admin access request is still pending Super Admin approval.",
          });
        }
        if (userRow.status !== "active") {
          return res.status(403).json({
            success: false,
            error: "Admin access has been revoked for this account.",
          });
        }
        if (!verifyPassword(password, userRow.password_hash)) {
          return res.status(401).json({ success: false, error: "Invalid email or password." });
        }
        await db.execute("UPDATE admin_users SET last_login = NOW() WHERE id = ?", [userRow.id]);
      }

      const session = await createAdminSession(userRow.id, req);
      setSessionCookie(res, session.token, req);

      const formatted = formatAdminRow(userRow);
      return res.json({
        success: true,
        token: session.token,
        expiresAt: session.expiresAt.toISOString(),
        user: formatted,
      });
    } catch (err) {
      if (isDbConnectionError(err)) {
        markDbUnreachable(err);
        if (matchesEnvBootstrap) {
          return issueEnvFallbackLogin();
        }
        if (envBootstrap) {
          return res.status(401).json({
            success: false,
            code: "INVALID_CREDENTIALS_DB_OFFLINE",
            error:
              "Hostinger MariaDB is offline, and the email or password does not match the configured ADMIN_BOOTSTRAP_PASSWORD secret.",
          });
        }
        return res.status(503).json({
          success: false,
          code: "DB_UNAVAILABLE",
          error: "Hostinger MariaDB database is not reachable.",
        });
      }
      if (err?.code === "ER_ACCESS_DENIED_ERROR" || err?.code === "ER_BAD_DB_ERROR") {
        markDbUnreachable(err);
        if (matchesEnvBootstrap) {
          return issueEnvFallbackLogin();
        }
        return res.status(503).json({
          success: false,
          code: String(err.code),
          error: `MariaDB connection error (${err.code}). Verify DB_NAME, DB_USER, DB_PASSWORD, and Remote MySQL permissions.`,
        });
      }
      console.error("[POST /api/users/login] Error:", err);
      return res.status(500).json({ success: false, error: "Authentication failed." });
    }
  }
);

// POST /api/users/logout
router.post("/logout", async (req, res) => {
  try {
    const auth = await resolveAdminAuth(req);
    if (auth.authenticated && auth.sessionId && isDbConfigured()) {
      await db.execute("UPDATE admin_sessions SET revoked_at = NOW() WHERE id = ?", [
        auth.sessionId,
      ]);
    }
  } catch {
    // ignore
  }
  clearSessionCookie(res, req);
  return res.json({ success: true });
});

// GET /api/users/admins -> List active admins and pending access requests
router.get("/admins", requireAdmin(), async (_req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  try {
    const [rows] = await db.execute(
      "SELECT * FROM admin_users ORDER BY is_permanent DESC, created_at DESC"
    );
    const all = (Array.isArray(rows) ? rows : []).map(formatAdminRow);
    return res.json({
      success: true,
      adminUsers: all.filter((u) => u.status !== "pending"),
      accessRequests: all
        .filter((u) => u.status === "pending")
        .map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          requestedRole: u.role,
          reason: u.permissions?.requestReason || "Admin workspace access request",
          status: "pending",
          requestedAt: u.createdAt,
        })),
    });
  } catch (err) {
    if (isDbConnectionError(err)) {
      markDbUnreachable();
      return res.status(503).json({ success: false, code: "DB_UNAVAILABLE", error: "Hostinger MariaDB is not reachable." });
    }
    console.error("[GET /api/users/admins] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to load admin users." });
  }
});

// POST /api/users/access-requests -> Submit an admin access request
router.post(
  "/access-requests",
  rateLimit({ windowMs: 60_000 * 15, max: 10, keyPrefix: "accessreq" }),
  async (req, res) => {
    if (!isDbConfigured()) {
      return res.status(503).json({ success: false, error: "Database unavailable." });
    }
    try {
      const email = String(req.body?.email || "").trim().toLowerCase();
      const name = String(req.body?.name || "").trim().slice(0, 120);
      const requestedRole = String(req.body?.requestedRole || "content_editor").trim();
      const reason = String(req.body?.reason || "").trim().slice(0, 500);
      const chosenPassword = String(req.body?.password || "");

      if (!email || !email.includes("@") || !name || chosenPassword.length < 8) {
        return res.status(400).json({
          success: false,
          error: "Valid email, name, and a password (min 8 characters) are required.",
        });
      }

      const [existing] = await db.execute(
        "SELECT id, status FROM admin_users WHERE LOWER(email) = ? LIMIT 1",
        [email]
      );
      if (Array.isArray(existing) && existing.length > 0) {
        return res.status(409).json({
          success: false,
          error:
            existing[0].status === "pending"
              ? "An access request for this email is already pending."
              : "An admin account with this email already exists.",
        });
      }

      const safeRole = DEFAULT_ROLE_PERMISSIONS[requestedRole] ? requestedRole : "content_editor";
      const perms = {
        ...DEFAULT_ROLE_PERMISSIONS[safeRole],
        requestReason: reason,
      };
      const id = `adm-${crypto.randomUUID()}`;
      await db.execute(
        `INSERT INTO admin_users (
          id, email, name, role, password_hash, is_permanent, status, permissions_json
        ) VALUES (?, ?, ?, ?, ?, 0, 'pending', ?)`,
        [id, email, name, safeRole, hashPassword(chosenPassword), JSON.stringify(perms)]
      );

      return res.status(201).json({
        success: true,
        message: "Access request submitted for Super Admin review.",
      });
    } catch (err) {
      console.error("[POST /api/users/access-requests] Error:", err);
      return res.status(500).json({ success: false, error: "Failed to submit access request." });
    }
  }
);

// PUT /api/users/access-requests/:id/approve
router.put("/access-requests/:id/approve", requireAdmin("canManageUsers"), async (req, res) => {
  const id = String(req.params.id || "").trim();
  const role = DEFAULT_ROLE_PERMISSIONS[req.body?.role] ? req.body.role : "content_editor";
  const permissions = req.body?.permissions || DEFAULT_ROLE_PERMISSIONS[role];
  const newPassword = req.body?.password ? String(req.body.password) : "";

  try {
    if (newPassword && newPassword.length >= 8) {
      await db.execute(
        `UPDATE admin_users
         SET status = 'active', role = ?, permissions_json = ?, password_hash = ?,
             approved_by = ?, approved_at = NOW()
         WHERE id = ?`,
        [
          role,
          JSON.stringify(permissions),
          hashPassword(newPassword),
          req.adminAuth.user.email,
          id,
        ]
      );
    } else {
      await db.execute(
        `UPDATE admin_users
         SET status = 'active', role = ?, permissions_json = ?,
             approved_by = ?, approved_at = NOW()
         WHERE id = ?`,
        [role, JSON.stringify(permissions), req.adminAuth.user.email, id]
      );
    }
    return res.json({ success: true });
  } catch (err) {
    console.error("[PUT /api/users/access-requests/:id/approve] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to approve request." });
  }
});

// PUT /api/users/access-requests/:id/reject
router.put("/access-requests/:id/reject", requireAdmin("canManageUsers"), async (req, res) => {
  const id = String(req.params.id || "").trim();
  try {
    await db.execute("UPDATE admin_users SET status = 'revoked' WHERE id = ? AND is_permanent = 0", [
      id,
    ]);
    return res.json({ success: true });
  } catch (err) {
    console.error("[PUT /api/users/access-requests/:id/reject] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to reject request." });
  }
});

// POST /api/users/admins -> Direct admin creation by Super Admin
router.post("/admins", requireAdmin("canManageUsers"), async (req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  const email = String(req.body?.email || "").trim().toLowerCase();
  const name = String(req.body?.name || "").trim().slice(0, 120);
  const role = DEFAULT_ROLE_PERMISSIONS[req.body?.role] ? req.body.role : "content_editor";
  const password = String(req.body?.password || "");
  const permissions = req.body?.permissions || DEFAULT_ROLE_PERMISSIONS[role];

  if (!email || !email.includes("@") || !name || password.length < 8) {
    return res.status(400).json({
      success: false,
      error: "Valid email, name, and password (min 8 characters) are required.",
    });
  }

  try {
    const [existing] = await db.execute(
      "SELECT id FROM admin_users WHERE LOWER(email) = ? LIMIT 1",
      [email]
    );
    if (Array.isArray(existing) && existing.length > 0) {
      return res.status(409).json({
        success: false,
        error: "An admin account with this email already exists.",
      });
    }

    const id = `adm-${crypto.randomUUID()}`;
    await db.execute(
      `INSERT INTO admin_users (
        id, email, name, role, password_hash, is_permanent, status,
        permissions_json, approved_by, approved_at
      ) VALUES (?, ?, ?, ?, ?, 0, 'active', ?, ?, NOW())`,
      [
        id,
        email,
        name,
        role,
        hashPassword(password),
        JSON.stringify(permissions),
        req.adminAuth.user.email,
      ]
    );
    const [fresh] = await db.execute("SELECT * FROM admin_users WHERE id = ? LIMIT 1", [id]);
    return res.status(201).json({
      success: true,
      user: Array.isArray(fresh) && fresh[0] ? formatAdminRow(fresh[0]) : { id, email, name, role },
    });
  } catch (err) {
    console.error("[POST /api/users/admins] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to create admin user." });
  }
});

// PUT /api/users/admins/:id
router.put("/admins/:id", requireAdmin("canManageUsers"), async (req, res) => {
  const id = String(req.params.id || "").trim();
  const { role, permissions, status, password } = req.body || {};
  try {
    const [rows] = await db.execute("SELECT * FROM admin_users WHERE id = ? LIMIT 1", [id]);
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(404).json({ success: false, error: "Admin user not found." });
    }
    const existing = rows[0];
    const nextRole = DEFAULT_ROLE_PERMISSIONS[role] ? role : existing.role;
    const nextStatus = existing.is_permanent
      ? "active"
      : ["active", "pending", "revoked"].includes(status)
      ? status
      : existing.status;
    const nextPerms = permissions ? JSON.stringify(permissions) : existing.permissions_json;
    const nextHash =
      password && String(password).length >= 8 ? hashPassword(password) : existing.password_hash;

    await db.execute(
      `UPDATE admin_users
       SET role = ?, status = ?, permissions_json = ?, password_hash = ?
       WHERE id = ?`,
      [nextRole, nextStatus, nextPerms, nextHash, id]
    );
    return res.json({ success: true });
  } catch (err) {
    console.error("[PUT /api/users/admins/:id] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to update admin user." });
  }
});

// DELETE /api/users/admins/:id
router.delete("/admins/:id", requireAdmin("canManageUsers"), async (req, res) => {
  const id = String(req.params.id || "").trim();
  try {
    const [result] = await db.execute(
      "DELETE FROM admin_users WHERE id = ? AND is_permanent = 0",
      [id]
    );
    if (!result || result.affectedRows === 0) {
      return res
        .status(400)
        .json({ success: false, error: "Cannot delete root permanent admin or missing user." });
    }
    return res.json({ success: true });
  } catch (err) {
    console.error("[DELETE /api/users/admins/:id] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to delete admin user." });
  }
});

// GET /api/users (Admin list of storefront customers)
router.get("/", requireAdmin(), async (_req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  try {
    const [rows] = await db.execute(
      "SELECT id, name, email, phone, orders_count, total_spent, created_at, updated_at FROM users ORDER BY updated_at DESC LIMIT 500"
    );
    return res.json({ success: true, users: rows || [] });
  } catch (err) {
    console.error("[GET /api/users] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to load users." });
  }
});

// GET /api/users/:id (Required API endpoint - protected for customer PII)
router.get("/:id", requireAdmin(), async (req, res) => {
  if (!isDbConfigured()) {
    return res.status(503).json({ success: false, error: "Database unavailable." });
  }
  const id = String(req.params.id || "").trim();
  try {
    const [userRows] = await db.execute(
      "SELECT id, name, email, phone, orders_count, total_spent, created_at, updated_at FROM users WHERE id = ? OR phone = ? LIMIT 1",
      [id, id]
    );
    if (!Array.isArray(userRows) || userRows.length === 0) {
      return res.status(404).json({ success: false, error: "User not found." });
    }
    const user = userRows[0];
    const [addresses] = await db.execute(
      "SELECT * FROM customer_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC",
      [user.id]
    );
    const [orders] = await db.execute(
      "SELECT id, order_number, invoice_number, total, status, payment_method, payment_status, created_at FROM orders WHERE user_id = ? ORDER BY created_at DESC",
      [user.id]
    );
    return res.json({
      success: true,
      user: {
        ...user,
        totalSpent: Number(user.total_spent || 0),
        ordersCount: Number(user.orders_count || 0),
        addresses: addresses || [],
        orders: orders || [],
      },
    });
  } catch (err) {
    console.error("[GET /api/users/:id] Error:", err);
    return res.status(500).json({ success: false, error: "Failed to load user." });
  }
});

// POST /api/users (Required API endpoint - create/upsert customer profile + optional address)
router.post(
  "/",
  rateLimit({ windowMs: 60_000, max: 30, keyPrefix: "cust" }),
  async (req, res) => {
    if (!isDbConfigured()) {
      return res.status(503).json({ success: false, error: "Database unavailable." });
    }
    try {
      const { name, email, phone, shippingAddress } = req.body || {};
      const cleanName = String(name || "").trim().slice(0, 160);
      const cleanPhone = String(phone || "").replace(/\D/g, "").slice(-10);
      const cleanEmail = email ? String(email).trim().toLowerCase().slice(0, 191) : null;

      if (!cleanName || cleanPhone.length !== 10) {
        return res.status(400).json({
          success: false,
          error: "Customer name and valid 10-digit mobile number are required.",
        });
      }
      if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({
          success: false,
          error: "Invalid email format.",
        });
      }
      if (
        shippingAddress &&
        shippingAddress.pincode &&
        String(shippingAddress.pincode).replace(/\D/g, "").length !== 6
      ) {
        return res.status(400).json({
          success: false,
          error: "Shipping PIN code must be 6 digits.",
        });
      }

      const [existing] = await db.execute(
        "SELECT id FROM users WHERE phone = ? LIMIT 1",
        [cleanPhone]
      );
      const userId =
        Array.isArray(existing) && existing[0] ? existing[0].id : `cust-${cleanPhone}`;

      await db.execute(
        `INSERT INTO users (id, name, email, phone)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           email = COALESCE(NULLIF(VALUES(email), ''), email)`,
        [userId, cleanName, cleanEmail, cleanPhone]
      );

      if (shippingAddress && shippingAddress.address && shippingAddress.pincode) {
        await db.execute(
          `INSERT INTO customer_addresses (
            user_id, address_type, full_name, phone, email, address_line, city, state, pincode, landmark, is_default
          ) VALUES (?, 'shipping', ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            userId,
            cleanName,
            cleanPhone,
            cleanEmail || "",
            String(shippingAddress.address).slice(0, 500),
            String(shippingAddress.city || "India").slice(0, 120),
            String(shippingAddress.state || "India").slice(0, 120),
            String(shippingAddress.pincode).replace(/\D/g, "").slice(0, 6),
            String(shippingAddress.landmark || "").slice(0, 255),
          ]
        );
      }

      return res.status(201).json({
        success: true,
        user: {
          id: userId,
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
        },
      });
    } catch (err) {
      console.error("[POST /api/users] Error:", err);
      return res.status(500).json({ success: false, error: "Failed to save customer profile." });
    }
  }
);

export default router;
