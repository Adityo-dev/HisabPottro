import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'hisabpottro.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS _migrations (
      version INTEGER PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const v1 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM _migrations WHERE version = 1'
  );
  if (!v1) {
    await db.runAsync(
      'INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [1, 'foundation_bootstrap', new Date().toISOString()]
    );
  }

  const v2 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM _migrations WHERE version = 2'
  );
  if (!v2) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS shops (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        business_type TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT NOT NULL,
        currency_code TEXT NOT NULL DEFAULT 'BDT',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT
      );

      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        full_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        role TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        pin_hash TEXT NOT NULL,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
      CREATE INDEX IF NOT EXISTS idx_users_shop ON users(shop_id);
    `);

    await db.runAsync(
      'INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [2, 'auth_shops_users', new Date().toISOString()]
    );
  }

  const v3 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM _migrations WHERE version = 3'
  );
  if (!v3) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        name TEXT NOT NULL,
        parent_id TEXT,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS brands (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        brand_id TEXT,
        name TEXT NOT NULL,
        sku TEXT NOT NULL,
        barcode TEXT,
        base_unit TEXT NOT NULL,
        pack_unit TEXT,
        pack_conversion_factor REAL NOT NULL DEFAULT 1,
        purchase_price_paisa INTEGER NOT NULL,
        selling_price_paisa INTEGER NOT NULL,
        wholesale_price_paisa INTEGER NOT NULL,
        min_stock REAL NOT NULL DEFAULT 0,
        track_expiry INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (category_id) REFERENCES categories(id),
        FOREIGN KEY (brand_id) REFERENCES brands(id)
      );

      CREATE TABLE IF NOT EXISTS product_variants (
        id TEXT PRIMARY KEY NOT NULL,
        product_id TEXT NOT NULL,
        name TEXT NOT NULL,
        sku TEXT NOT NULL,
        barcode TEXT,
        size TEXT,
        color TEXT,
        weight TEXT,
        packaging TEXT,
        purchase_price_paisa INTEGER NOT NULL,
        selling_price_paisa INTEGER NOT NULL,
        wholesale_price_paisa INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (product_id) REFERENCES products(id)
      );

      CREATE TABLE IF NOT EXISTS stock_movements (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        variant_id TEXT,
        movement_type TEXT NOT NULL,
        quantity_delta REAL NOT NULL,
        unit_cost_paisa INTEGER NOT NULL,
        batch_number TEXT,
        expiry_date TEXT,
        reference_type TEXT,
        reference_id TEXT,
        note TEXT,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      );

      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        name TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT NOT NULL,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS suppliers (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        name TEXT NOT NULL,
        company_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        address TEXT NOT NULL,
        notes TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS sales (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        invoice_no TEXT NOT NULL,
        customer_id TEXT,
        subtotal_paisa INTEGER NOT NULL,
        discount_paisa INTEGER NOT NULL,
        tax_paisa INTEGER NOT NULL,
        round_off_paisa INTEGER NOT NULL DEFAULT 0,
        grand_total_paisa INTEGER NOT NULL,
        paid_paisa INTEGER NOT NULL,
        payment_status TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'completed',
        note TEXT,
        sold_by TEXT NOT NULL,
        sold_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (customer_id) REFERENCES customers(id)
      );

      CREATE TABLE IF NOT EXISTS sale_items (
        id TEXT PRIMARY KEY NOT NULL,
        sale_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        variant_id TEXT,
        product_name TEXT NOT NULL,
        unit_name TEXT NOT NULL,
        base_quantity REAL NOT NULL,
        display_quantity REAL NOT NULL,
        conversion_factor REAL NOT NULL DEFAULT 1,
        unit_price_paisa INTEGER NOT NULL,
        cost_price_paisa INTEGER NOT NULL,
        discount_paisa INTEGER NOT NULL DEFAULT 0,
        net_total_paisa INTEGER NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (sale_id) REFERENCES sales(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      );

      CREATE TABLE IF NOT EXISTS purchases (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        invoice_no TEXT NOT NULL,
        supplier_id TEXT NOT NULL,
        subtotal_paisa INTEGER NOT NULL,
        discount_paisa INTEGER NOT NULL,
        tax_paisa INTEGER NOT NULL DEFAULT 0,
        grand_total_paisa INTEGER NOT NULL,
        paid_paisa INTEGER NOT NULL,
        payment_status TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'completed',
        note TEXT,
        purchased_by TEXT NOT NULL,
        purchased_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
      );

      CREATE TABLE IF NOT EXISTS purchase_items (
        id TEXT PRIMARY KEY NOT NULL,
        purchase_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        variant_id TEXT,
        product_name TEXT NOT NULL,
        unit_name TEXT NOT NULL,
        base_quantity REAL NOT NULL,
        display_quantity REAL NOT NULL,
        conversion_factor REAL NOT NULL DEFAULT 1,
        unit_cost_paisa INTEGER NOT NULL,
        discount_paisa INTEGER NOT NULL DEFAULT 0,
        net_total_paisa INTEGER NOT NULL,
        batch_number TEXT,
        expiry_date TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (purchase_id) REFERENCES purchases(id),
        FOREIGN KEY (product_id) REFERENCES products(id)
      );

      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        party_type TEXT,
        party_id TEXT,
        reference_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        direction TEXT NOT NULL,
        method TEXT NOT NULL,
        amount_paisa INTEGER NOT NULL,
        note TEXT,
        paid_at TEXT NOT NULL,
        recorded_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS ledger_entries (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        party_type TEXT NOT NULL,
        party_id TEXT NOT NULL,
        entry_type TEXT NOT NULL,
        debit_paisa INTEGER NOT NULL,
        credit_paisa INTEGER NOT NULL,
        reference_type TEXT NOT NULL,
        reference_id TEXT NOT NULL,
        note TEXT,
        entry_date TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS expense_categories (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        name TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        category_id TEXT NOT NULL,
        title TEXT NOT NULL,
        amount_paisa INTEGER NOT NULL,
        payment_method TEXT NOT NULL,
        note TEXT,
        spent_at TEXT NOT NULL,
        recorded_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id),
        FOREIGN KEY (category_id) REFERENCES expense_categories(id)
      );

      CREATE TABLE IF NOT EXISTS cashbook_entries (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL,
        entry_type TEXT NOT NULL,
        payment_method TEXT NOT NULL,
        amount_paisa INTEGER NOT NULL,
        category_label TEXT NOT NULL,
        reference_type TEXT,
        reference_id TEXT,
        note TEXT,
        entry_at TEXT NOT NULL,
        recorded_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE TABLE IF NOT EXISTS shop_settings (
        id TEXT PRIMARY KEY NOT NULL,
        shop_id TEXT NOT NULL UNIQUE,
        allow_negative_stock INTEGER NOT NULL DEFAULT 0,
        default_tax_percent REAL NOT NULL DEFAULT 0,
        round_to_taka INTEGER NOT NULL DEFAULT 0,
        receipt_width_mm INTEGER NOT NULL DEFAULT 58,
        voice_assistant_enabled INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        deleted_at TEXT,
        FOREIGN KEY (shop_id) REFERENCES shops(id)
      );

      CREATE INDEX IF NOT EXISTS idx_products_shop_name ON products(shop_id, name);
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
      CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id, deleted_at);
      CREATE INDEX IF NOT EXISTS idx_sales_shop_date ON sales(shop_id, sold_at);
      CREATE INDEX IF NOT EXISTS idx_purchases_shop_date ON purchases(shop_id, purchased_at);
      CREATE INDEX IF NOT EXISTS idx_ledger_party ON ledger_entries(party_type, party_id, deleted_at);
      CREATE INDEX IF NOT EXISTS idx_expenses_shop_date ON expenses(shop_id, spent_at);
      CREATE INDEX IF NOT EXISTS idx_cashbook_shop_date ON cashbook_entries(shop_id, entry_at);
    `);

    await db.runAsync(
      'INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [3, 'shop_domain_schema', new Date().toISOString()]
    );
  }

  const v4 = await db.getFirstAsync<{ version: number }>(
    'SELECT version FROM _migrations WHERE version = 4'
  );
  if (!v4) {
    await db.execAsync(`
      ALTER TABLE shop_settings ADD COLUMN app_locale TEXT NOT NULL DEFAULT 'bn';
      ALTER TABLE shop_settings ADD COLUMN receipt_locale TEXT NOT NULL DEFAULT 'bn';
    `);

    await db.runAsync(
      'INSERT INTO _migrations (version, name, applied_at) VALUES (?, ?, ?)',
      [4, 'bilingual_locale_settings', new Date().toISOString()]
    );
  }
}

async function bootstrapDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await runMigrations(db);
  dbInstance = db;
  return db;
}

export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }
  if (!initPromise) {
    initPromise = bootstrapDatabase().catch((error) => {
      initPromise = null;
      throw error;
    });
  }
  return initPromise;
}

export async function resetDatabaseConnection(): Promise<void> {
  if (dbInstance) {
    await dbInstance.closeAsync();
    dbInstance = null;
  }
  initPromise = null;
}
