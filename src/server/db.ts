import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";

export type DbUser = {
  id: string;
  email: string;
  name: string;
  phone: string;
  password_hash: string;
  created_at: string;
  street: string;
  street_number: string;
  neighborhood: string;
  city: string;
  cep: string;
  bio: string;
  avatar_url: string;
  cover_url: string;
  complement: string;
  reference_point: string;
  nickname: string;
  contact_pref: string;
  lat: number | null;
  lng: number | null;
  location_accuracy: number | null;
  location_updated_at: string;
};

export type ProfilePatch = {
  name?: string;
  phone?: string;
  street?: string;
  number?: string;
  neighborhood?: string;
  city?: string;
  cep?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  complement?: string;
  referencePoint?: string;
  nickname?: string;
  contactPref?: string;
  lat?: number | null;
  lng?: number | null;
  locationAccuracy?: number | null;
  locationUpdatedAt?: string;
};

export type CartItemRow = {
  productId: string;
  quantity: number;
  note?: string;
};

export type CheckoutDraft = {
  name: string;
  whatsapp: string;
  street: string;
  neighborhood: string;
  complement: string;
  fulfillment?: "entrega" | "retirada";
  payment?: "pix" | "cartao" | "dinheiro";
};

export type OrderStatus =
  | "novo"
  | "preparando"
  | "saiu"
  | "entregue"
  | "cancelado";

export type OrderRow = {
  id: string;
  user_id: string;
  created_at: string;
  total: number;
  item_count: number;
  fulfillment: string;
  payment: string;
  items_json: string;
  status: OrderStatus | string;
  customer_name: string;
  customer_whatsapp: string;
  customer_street: string;
  customer_neighborhood: string;
  customer_complement: string;
  customer_lat: number | null;
  customer_lng: number | null;
  stock_applied: number;
  paid: number;
};

export type ExpenseRow = {
  id: string;
  created_at: string;
  description: string;
  amount: number;
  category: string;
  notes: string;
};

export const GUEST_USER_ID = "usr_guest_loja";

/** Survive Next.js route HMR — module-local `let` singletons reset per route bundle. */
const globalForDb = globalThis as unknown as {
  __fogoSqlite?: Database.Database;
  __fogoSqlitePath?: string;
};

/** Durable on-disk data dir (override with FOGO_DATA_DIR for production). */
export function resolveDataDir() {
  const fromEnv = process.env.FOGO_DATA_DIR?.trim();
  const dataDir = fromEnv
    ? path.resolve(fromEnv)
    : path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });
  return dataDir;
}

function resolveDbPath() {
  return path.join(resolveDataDir(), "fogo.sqlite");
}

/** Absolute path of the live SQLite file. */
export function getDbPath() {
  return globalForDb.__fogoSqlitePath ?? resolveDbPath();
}

function ensureSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_cart (
      user_id TEXT PRIMARY KEY,
      items_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_favorites (
      user_id TEXT PRIMARY KEY,
      product_ids_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_checkout (
      user_id TEXT PRIMARY KEY,
      draft_json TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      total REAL NOT NULL,
      item_count INTEGER NOT NULL,
      fulfillment TEXT NOT NULL,
      payment TEXT NOT NULL,
      items_json TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS catalog_products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      department TEXT NOT NULL,
      filter TEXT NOT NULL DEFAULT '',
      tagline TEXT NOT NULL DEFAULT '',
      scent TEXT NOT NULL DEFAULT '',
      age_restricted INTEGER NOT NULL DEFAULT 0,
      accent TEXT NOT NULL DEFAULT '',
      highlight INTEGER NOT NULL DEFAULT 0,
      image TEXT NOT NULL DEFAULT '',
      stock INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      description TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL DEFAULT 'geral',
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      token TEXT PRIMARY KEY,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      pix_key TEXT NOT NULL DEFAULT '',
      pix_receiver_name TEXT NOT NULL DEFAULT '',
      pix_city TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_catalog_dept ON catalog_products(department);
    CREATE INDEX IF NOT EXISTS idx_expenses_created ON expenses(created_at);
  `);

  const cols = (
    db.prepare(`PRAGMA table_info(users)`).all() as { name: string }[]
  ).map((c) => c.name);
  const have = new Set(cols);
  for (const col of [
    "street",
    "street_number",
    "neighborhood",
    "city",
    "cep",
    "bio",
    "avatar_url",
    "cover_url",
    "complement",
    "reference_point",
    "nickname",
    "contact_pref",
    "location_updated_at",
  ] as const) {
    if (!have.has(col)) {
      db.exec(
        `ALTER TABLE users ADD COLUMN ${col} TEXT NOT NULL DEFAULT ''`,
      );
    }
  }
  for (const col of ["lat", "lng", "location_accuracy"] as const) {
    if (!have.has(col)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${col} REAL`);
    }
  }

  const orderCols = (
    db.prepare(`PRAGMA table_info(orders)`).all() as { name: string }[]
  ).map((c) => c.name);
  const orderHave = new Set(orderCols);
  const orderTextDefaults: Record<string, string> = {
    status: "novo",
    customer_name: "",
    customer_whatsapp: "",
    customer_street: "",
    customer_neighborhood: "",
    customer_complement: "",
  };
  for (const [col, def] of Object.entries(orderTextDefaults)) {
    if (!orderHave.has(col)) {
      db.exec(
        `ALTER TABLE orders ADD COLUMN ${col} TEXT NOT NULL DEFAULT '${def}'`,
      );
    }
  }
  for (const col of ["customer_lat", "customer_lng"] as const) {
    if (!orderHave.has(col)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${col} REAL`);
    }
  }
  if (!orderHave.has("stock_applied")) {
    db.exec(
      `ALTER TABLE orders ADD COLUMN stock_applied INTEGER NOT NULL DEFAULT 0`,
    );
  }
  if (!orderHave.has("paid")) {
    db.exec(`ALTER TABLE orders ADD COLUMN paid INTEGER NOT NULL DEFAULT 1`);
  }

  const catalogCols = (
    db.prepare(`PRAGMA table_info(catalog_products)`).all() as { name: string }[]
  ).map((c) => c.name);
  if (!catalogCols.includes("sort_order")) {
    db.exec(
      `ALTER TABLE catalog_products ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 1000`,
    );
  }

  db.exec(
    `CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at)`,
  );
  db.exec(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)`);

  ensureStoreSettings(db);
}

/** Defaults confirmed by the owner — editable in Gestão → Financeiro. */
export const DEFAULT_PIX_SETTINGS = {
  pixKey: "06680696518",
  pixReceiverName: "Iago Pinto Teles",
  pixCity: "Salvador",
} as const;

export type StoreSettings = {
  pixKey: string;
  pixReceiverName: string;
  pixCity: string;
  updatedAt: string;
};

function ensureStoreSettings(db: Database.Database) {
  const row = db
    .prepare(`SELECT id FROM store_settings WHERE id = 1`)
    .get() as { id: number } | undefined;
  if (row) return;
  db.prepare(
    `INSERT INTO store_settings (id, pix_key, pix_receiver_name, pix_city, updated_at)
     VALUES (1, ?, ?, ?, ?)`,
  ).run(
    DEFAULT_PIX_SETTINGS.pixKey,
    DEFAULT_PIX_SETTINGS.pixReceiverName,
    DEFAULT_PIX_SETTINGS.pixCity,
    new Date().toISOString(),
  );
}

function applyPixDefaults(settings: StoreSettings): StoreSettings {
  return {
    pixKey: settings.pixKey.trim() || DEFAULT_PIX_SETTINGS.pixKey,
    pixReceiverName:
      settings.pixReceiverName.trim() || DEFAULT_PIX_SETTINGS.pixReceiverName,
    pixCity: settings.pixCity.trim() || DEFAULT_PIX_SETTINGS.pixCity,
    updatedAt: settings.updatedAt,
  };
}

export function getStoreSettings(): StoreSettings {
  const db = getDb();
  ensureStoreSettings(db);
  const row = db
    .prepare(
      `SELECT pix_key, pix_receiver_name, pix_city, updated_at
       FROM store_settings WHERE id = 1`,
    )
    .get() as
    | {
        pix_key: string;
        pix_receiver_name: string;
        pix_city: string;
        updated_at: string;
      }
    | undefined;
  return applyPixDefaults({
    pixKey: row?.pix_key ?? "",
    pixReceiverName: row?.pix_receiver_name ?? "",
    pixCity: row?.pix_city ?? "",
    updatedAt: row?.updated_at ?? new Date().toISOString(),
  });
}

export function updateStoreSettings(patch: {
  pixKey?: string;
  pixReceiverName?: string;
  pixCity?: string;
}): StoreSettings {
  const db = getDb();
  ensureStoreSettings(db);
  const current = getStoreSettings();
  const next = {
    pixKey:
      patch.pixKey !== undefined ? patch.pixKey.trim() : current.pixKey,
    pixReceiverName:
      patch.pixReceiverName !== undefined
        ? patch.pixReceiverName.trim()
        : current.pixReceiverName,
    pixCity:
      patch.pixCity !== undefined ? patch.pixCity.trim() : current.pixCity,
    updatedAt: new Date().toISOString(),
  };
  db.prepare(
    `UPDATE store_settings
     SET pix_key = ?, pix_receiver_name = ?, pix_city = ?, updated_at = ?
     WHERE id = 1`,
  ).run(next.pixKey, next.pixReceiverName, next.pixCity, next.updatedAt);
  return applyPixDefaults(next);
}

export function getDb() {
  const dbPath = resolveDbPath();
  if (globalForDb.__fogoSqlite && globalForDb.__fogoSqlitePath === dbPath) {
    // HMR can reload this module while the singleton survives — re-run migrations.
    ensureSchema(globalForDb.__fogoSqlite);
    return globalForDb.__fogoSqlite;
  }

  if (globalForDb.__fogoSqlite) {
    try {
      globalForDb.__fogoSqlite.close();
    } catch {
      /* ignore */
    }
  }

  const db = new Database(dbPath);
  // DELETE journal avoids WAL snapshot quirks across HMR reconnections on Windows.
  db.pragma("journal_mode = DELETE");
  db.pragma("foreign_keys = ON");
  db.pragma("synchronous = FULL");
  ensureSchema(db);
  globalForDb.__fogoSqlite = db;
  globalForDb.__fogoSqlitePath = dbPath;
  try {
    ensureGuestUser();
  } catch {
    /* first boot */
  }
  return db;
}

export function normalizeEmail(email: string) {
  return email
    .replace(/\u00a0/g, " ")
    .trim()
    .toLowerCase()
    .normalize("NFKC");
}

export function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function findUserByEmail(email: string): DbUser | undefined {
  const normalized = normalizeEmail(email);
  if (!normalized) return undefined;
  return normalizeUserRow(
    getDb()
      .prepare("SELECT * FROM users WHERE email = ?")
      .get(normalized) as DbUser | undefined,
  );
}

export function findUserById(id: string): DbUser | undefined {
  return normalizeUserRow(
    getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as
      | DbUser
      | undefined,
  );
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function normalizeUserRow(row: DbUser | undefined): DbUser | undefined {
  if (!row) return undefined;
  return {
    ...row,
    street: row.street ?? "",
    street_number: row.street_number ?? "",
    neighborhood: row.neighborhood ?? "",
    city: row.city ?? "",
    cep: row.cep ?? "",
    bio: row.bio ?? "",
    avatar_url: row.avatar_url ?? "",
    cover_url: row.cover_url ?? "",
    complement: row.complement ?? "",
    reference_point: row.reference_point ?? "",
    nickname: row.nickname ?? "",
    contact_pref: row.contact_pref ?? "",
    lat: asNullableNumber(row.lat),
    lng: asNullableNumber(row.lng),
    location_accuracy: asNullableNumber(row.location_accuracy),
    location_updated_at: row.location_updated_at ?? "",
  };
}

export function createUser(input: {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
}): DbUser {
  const user: DbUser = {
    id: newId("usr"),
    email: normalizeEmail(input.email),
    name: input.name.trim(),
    phone: input.phone.trim(),
    password_hash: input.passwordHash,
    created_at: new Date().toISOString(),
    street: "",
    street_number: "",
    neighborhood: "",
    city: "",
    cep: "",
    bio: "",
    avatar_url: "",
    cover_url: "",
    complement: "",
    reference_point: "",
    nickname: "",
    contact_pref: "",
    lat: null,
    lng: null,
    location_accuracy: null,
    location_updated_at: "",
  };
  getDb()
    .prepare(
      `INSERT INTO users (
         id, email, name, phone, password_hash, created_at,
         street, street_number, neighborhood, city, cep,
         bio, avatar_url, cover_url,
         complement, reference_point, nickname, contact_pref,
         lat, lng, location_accuracy, location_updated_at
       ) VALUES (
         @id, @email, @name, @phone, @password_hash, @created_at,
         @street, @street_number, @neighborhood, @city, @cep,
         @bio, @avatar_url, @cover_url,
         @complement, @reference_point, @nickname, @contact_pref,
         @lat, @lng, @location_accuracy, @location_updated_at
       )`,
    )
    .run(user);
  return user;
}

export function updateUserProfile(
  id: string,
  patch: ProfilePatch,
): DbUser | undefined {
  const current = findUserById(id);
  if (!current) return undefined;
  const next: DbUser = {
    ...current,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    phone: patch.phone !== undefined ? patch.phone.trim() : current.phone,
    street: patch.street !== undefined ? patch.street.trim() : current.street,
    street_number:
      patch.number !== undefined
        ? patch.number.trim()
        : current.street_number,
    neighborhood:
      patch.neighborhood !== undefined
        ? patch.neighborhood.trim()
        : current.neighborhood,
    city: patch.city !== undefined ? patch.city.trim() : current.city,
    cep: patch.cep !== undefined ? patch.cep.trim() : current.cep,
    bio: patch.bio !== undefined ? patch.bio.trim().slice(0, 160) : current.bio,
    avatar_url:
      patch.avatarUrl !== undefined
        ? patch.avatarUrl.trim()
        : current.avatar_url,
    cover_url:
      patch.coverUrl !== undefined ? patch.coverUrl.trim() : current.cover_url,
    complement:
      patch.complement !== undefined
        ? patch.complement.trim()
        : current.complement,
    reference_point:
      patch.referencePoint !== undefined
        ? patch.referencePoint.trim()
        : current.reference_point,
    nickname:
      patch.nickname !== undefined
        ? patch.nickname.trim().slice(0, 40)
        : current.nickname,
    contact_pref:
      patch.contactPref !== undefined
        ? patch.contactPref.trim().slice(0, 80)
        : current.contact_pref,
    lat: patch.lat !== undefined ? asNullableNumber(patch.lat) : current.lat,
    lng: patch.lng !== undefined ? asNullableNumber(patch.lng) : current.lng,
    location_accuracy:
      patch.locationAccuracy !== undefined
        ? asNullableNumber(patch.locationAccuracy)
        : current.location_accuracy,
    location_updated_at:
      patch.locationUpdatedAt !== undefined
        ? patch.locationUpdatedAt.trim()
        : current.location_updated_at,
  };
  getDb()
    .prepare(
      `UPDATE users SET
         name = ?, phone = ?,
         street = ?, street_number = ?, neighborhood = ?, city = ?, cep = ?,
         bio = ?, avatar_url = ?, cover_url = ?,
         complement = ?, reference_point = ?, nickname = ?, contact_pref = ?,
         lat = ?, lng = ?, location_accuracy = ?, location_updated_at = ?
       WHERE id = ?`,
    )
    .run(
      next.name,
      next.phone,
      next.street,
      next.street_number,
      next.neighborhood,
      next.city,
      next.cep,
      next.bio,
      next.avatar_url,
      next.cover_url,
      next.complement,
      next.reference_point,
      next.nickname,
      next.contact_pref,
      next.lat,
      next.lng,
      next.location_accuracy,
      next.location_updated_at,
      id,
    );
  return findUserById(id);
}

export function createSession(userId: string, days = 30) {
  const token = newId("sess");
  const created = new Date();
  const expires = new Date(created.getTime() + days * 24 * 60 * 60 * 1000);
  getDb()
    .prepare(
      `INSERT INTO sessions (token, user_id, created_at, expires_at)
       VALUES (?, ?, ?, ?)`,
    )
    .run(token, userId, created.toISOString(), expires.toISOString());
  return { token, expiresAt: expires };
}

export function getSessionUser(token: string | undefined | null): DbUser | null {
  if (!token) return null;
  const row = getDb()
    .prepare(
      `SELECT u.* FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`,
    )
    .get(token, new Date().toISOString()) as DbUser | undefined;
  return normalizeUserRow(row) ?? null;
}

export function deleteSession(token: string | undefined | null) {
  if (!token) return;
  getDb().prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function getCart(userId: string): CartItemRow[] {
  const row = getDb()
    .prepare("SELECT items_json FROM user_cart WHERE user_id = ?")
    .get(userId) as { items_json: string } | undefined;
  if (!row) return [];
  try {
    return JSON.parse(row.items_json) as CartItemRow[];
  } catch {
    return [];
  }
}

export function setCart(userId: string, items: CartItemRow[]) {
  getDb()
    .prepare(
      `INSERT INTO user_cart (user_id, items_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         items_json = excluded.items_json,
         updated_at = excluded.updated_at`,
    )
    .run(userId, JSON.stringify(items), new Date().toISOString());
}

export function getFavorites(userId: string): string[] {
  const row = getDb()
    .prepare("SELECT product_ids_json FROM user_favorites WHERE user_id = ?")
    .get(userId) as { product_ids_json: string } | undefined;
  if (!row) return [];
  try {
    return JSON.parse(row.product_ids_json) as string[];
  } catch {
    return [];
  }
}

export function setFavorites(userId: string, productIds: string[]) {
  getDb()
    .prepare(
      `INSERT INTO user_favorites (user_id, product_ids_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         product_ids_json = excluded.product_ids_json,
         updated_at = excluded.updated_at`,
    )
    .run(userId, JSON.stringify(productIds), new Date().toISOString());
}

export function getCheckout(userId: string): CheckoutDraft | null {
  const row = getDb()
    .prepare("SELECT draft_json FROM user_checkout WHERE user_id = ?")
    .get(userId) as { draft_json: string } | undefined;
  if (!row) return null;
  try {
    return JSON.parse(row.draft_json) as CheckoutDraft;
  } catch {
    return null;
  }
}

export function setCheckout(userId: string, draft: CheckoutDraft) {
  getDb()
    .prepare(
      `INSERT INTO user_checkout (user_id, draft_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         draft_json = excluded.draft_json,
         updated_at = excluded.updated_at`,
    )
    .run(userId, JSON.stringify(draft), new Date().toISOString());
}

export function ensureGuestUser() {
  const existing = findUserById(GUEST_USER_ID);
  if (existing) return existing;
  getDb()
    .prepare(
      `INSERT OR IGNORE INTO users (
         id, email, name, phone, password_hash, created_at,
         street, street_number, neighborhood, city, cep,
         bio, avatar_url, cover_url,
         complement, reference_point, nickname, contact_pref,
         lat, lng, location_accuracy, location_updated_at
       ) VALUES (
         ?, ?, ?, ?, ?, ?,
         '', '', '', '', '',
         '', '', '',
         '', '', '', '',
         NULL, NULL, NULL, ''
       )`,
    )
    .run(
      GUEST_USER_ID,
      "guest@fogo.local",
      "Cliente avulso",
      "",
      "!",
      new Date().toISOString(),
    );
  return findUserById(GUEST_USER_ID);
}

function normalizeOrderRow(row: OrderRow | undefined): OrderRow | undefined {
  if (!row) return undefined;
  return {
    ...row,
    status: (row.status as OrderStatus) || "novo",
    customer_name: row.customer_name ?? "",
    customer_whatsapp: row.customer_whatsapp ?? "",
    customer_street: row.customer_street ?? "",
    customer_neighborhood: row.customer_neighborhood ?? "",
    customer_complement: row.customer_complement ?? "",
    customer_lat: asNullableNumber(row.customer_lat),
    customer_lng: asNullableNumber(row.customer_lng),
    stock_applied: Number(row.stock_applied ?? 0),
    paid: Number(row.paid ?? 1),
  };
}

export function listOrders(userId: string) {
  return (
    getDb()
      .prepare(
        `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
      )
      .all(userId) as OrderRow[]
  )
    .map((r) => normalizeOrderRow(r)!)
    .filter(Boolean);
}

export function listAllOrders(limit = 200) {
  return (
    getDb()
      .prepare(`SELECT * FROM orders ORDER BY created_at DESC LIMIT ?`)
      .all(limit) as OrderRow[]
  )
    .map((r) => normalizeOrderRow(r)!)
    .filter(Boolean);
}

export function getOrderById(id: string) {
  return normalizeOrderRow(
    getDb().prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as
      | OrderRow
      | undefined,
  );
}

export function addOrder(input: {
  userId?: string | null;
  total: number;
  itemCount: number;
  fulfillment: string;
  payment: string;
  items: unknown[];
  customerName?: string;
  customerWhatsapp?: string;
  customerStreet?: string;
  customerNeighborhood?: string;
  customerComplement?: string;
  customerLat?: number | null;
  customerLng?: number | null;
  status?: OrderStatus;
  paid?: boolean;
  applyStock?: boolean;
}) {
  ensureGuestUser();
  const userId = input.userId?.trim() || GUEST_USER_ID;
  const order: OrderRow = {
    id: newId("ord"),
    user_id: userId,
    created_at: new Date().toISOString(),
    total: input.total,
    item_count: input.itemCount,
    fulfillment: input.fulfillment,
    payment: input.payment,
    items_json: JSON.stringify(input.items),
    status: input.status ?? "novo",
    customer_name: (input.customerName ?? "").trim(),
    customer_whatsapp: (input.customerWhatsapp ?? "").trim(),
    customer_street: (input.customerStreet ?? "").trim(),
    customer_neighborhood: (input.customerNeighborhood ?? "").trim(),
    customer_complement: (input.customerComplement ?? "").trim(),
    customer_lat: asNullableNumber(input.customerLat),
    customer_lng: asNullableNumber(input.customerLng),
    stock_applied: 0,
    paid: input.paid === false ? 0 : 1,
  };

  getDb()
    .prepare(
      `INSERT INTO orders (
         id, user_id, created_at, total, item_count, fulfillment, payment, items_json,
         status, customer_name, customer_whatsapp, customer_street,
         customer_neighborhood, customer_complement, customer_lat, customer_lng,
         stock_applied, paid
       ) VALUES (
         @id, @user_id, @created_at, @total, @item_count, @fulfillment, @payment, @items_json,
         @status, @customer_name, @customer_whatsapp, @customer_street,
         @customer_neighborhood, @customer_complement, @customer_lat, @customer_lng,
         @stock_applied, @paid
       )`,
    )
    .run(order);

  if (input.applyStock !== false) {
    applyOrderStock(order.id, "decrement");
  }
  return getOrderById(order.id)!;
}

export function applyOrderStock(orderId: string, mode: "decrement" | "restore") {
  const order = getOrderById(orderId);
  if (!order) return null;
  if (mode === "decrement" && order.stock_applied) return order;
  if (mode === "restore" && !order.stock_applied) return order;

  let items: { productId?: string; quantity?: number }[] = [];
  try {
    items = JSON.parse(order.items_json) as {
      productId?: string;
      quantity?: number;
    }[];
  } catch {
    items = [];
  }

  const db = getDb();
  const tx = db.transaction(() => {
    for (const item of items) {
      const pid = item.productId;
      const qty = Math.max(0, Math.floor(Number(item.quantity) || 0));
      if (!pid || !qty) continue;
      if (mode === "decrement") {
        db.prepare(
          `UPDATE catalog_products
           SET stock = MAX(0, stock - ?), updated_at = ?
           WHERE id = ?`,
        ).run(qty, new Date().toISOString(), pid);
      } else {
        db.prepare(
          `UPDATE catalog_products
           SET stock = stock + ?, updated_at = ?
           WHERE id = ?`,
        ).run(qty, new Date().toISOString(), pid);
      }
    }
    db.prepare(`UPDATE orders SET stock_applied = ? WHERE id = ?`).run(
      mode === "decrement" ? 1 : 0,
      orderId,
    );
  });
  tx();
  return getOrderById(orderId);
}

export function updateOrderStatus(orderId: string, status: OrderStatus) {
  const order = getOrderById(orderId);
  if (!order) return null;
  const prev = order.status;
  getDb()
    .prepare(`UPDATE orders SET status = ? WHERE id = ?`)
    .run(status, orderId);

  if (status === "cancelado" && prev !== "cancelado") {
    applyOrderStock(orderId, "restore");
    getDb().prepare(`UPDATE orders SET paid = 0 WHERE id = ?`).run(orderId);
  } else if (prev === "cancelado" && status !== "cancelado") {
    applyOrderStock(orderId, "decrement");
    getDb().prepare(`UPDATE orders SET paid = 1 WHERE id = ?`).run(orderId);
  }

  if (status === "entregue") {
    getDb().prepare(`UPDATE orders SET paid = 1 WHERE id = ?`).run(orderId);
  }

  return getOrderById(orderId);
}

export function listUsersForAdmin(limit = 200) {
  return (
    getDb()
      .prepare(
        `SELECT * FROM users
         WHERE id != ?
         ORDER BY created_at DESC
         LIMIT ?`,
      )
      .all(GUEST_USER_ID, limit) as DbUser[]
  )
    .map((u) => normalizeUserRow(u)!)
    .filter(Boolean);
}

export function listExpenses(limit = 200) {
  return getDb()
    .prepare(`SELECT * FROM expenses ORDER BY created_at DESC LIMIT ?`)
    .all(limit) as ExpenseRow[];
}

export function addExpense(input: {
  description: string;
  amount: number;
  category?: string;
  notes?: string;
  createdAt?: string;
}) {
  const row: ExpenseRow = {
    id: newId("exp"),
    created_at: input.createdAt || new Date().toISOString(),
    description: input.description.trim(),
    amount: Math.abs(Number(input.amount) || 0),
    category: (input.category || "geral").trim() || "geral",
    notes: (input.notes || "").trim(),
  };
  getDb()
    .prepare(
      `INSERT INTO expenses (id, created_at, description, amount, category, notes)
       VALUES (@id, @created_at, @description, @amount, @category, @notes)`,
    )
    .run(row);
  return row;
}

export function deleteExpense(id: string) {
  getDb().prepare(`DELETE FROM expenses WHERE id = ?`).run(id);
}

export function financeSummary(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const income = (
    getDb()
      .prepare(
        `SELECT COALESCE(SUM(total), 0) AS n FROM orders
         WHERE paid = 1 AND status != 'cancelado' AND created_at >= ?`,
      )
      .get(since) as { n: number }
  ).n;
  const expense = (
    getDb()
      .prepare(
        `SELECT COALESCE(SUM(amount), 0) AS n FROM expenses WHERE created_at >= ?`,
      )
      .get(since) as { n: number }
  ).n;
  const orderCount = (
    getDb()
      .prepare(
        `SELECT COUNT(*) AS n FROM orders
         WHERE status != 'cancelado' AND created_at >= ?`,
      )
      .get(since) as { n: number }
  ).n;
  return {
    days,
    since,
    income: Number(income) || 0,
    expense: Number(expense) || 0,
    balance: (Number(income) || 0) - (Number(expense) || 0),
    orderCount: Number(orderCount) || 0,
  };
}

export function publicUser(user: DbUser) {
  const u = normalizeUserRow(user)!;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    street: u.street,
    number: u.street_number,
    neighborhood: u.neighborhood,
    city: u.city,
    cep: u.cep,
    bio: u.bio,
    avatarUrl: u.avatar_url,
    coverUrl: u.cover_url,
    complement: u.complement,
    referencePoint: u.reference_point,
    nickname: u.nickname,
    contactPref: u.contact_pref,
    lat: u.lat,
    lng: u.lng,
    locationAccuracy: u.location_accuracy,
    locationUpdatedAt: u.location_updated_at,
  };
}

export function getDbPathForDebug() {
  return getDbPath();
}

export function countUsers() {
  const row = getDb().prepare("SELECT COUNT(*) AS n FROM users").get() as {
    n: number;
  };
  return row.n;
}
