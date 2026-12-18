# Changelog


<!-- rman:documented-up-to a4283c3a774f83ae690eedeafc3a4c67a6b0d894 -->

## @syncbridge/sqb@2.4.2 (2026-12-18)

### 🐛 Bug Fixes

- **sqb:** refuse queries once stopped, and require @sqb 6.11.1, whose pool is not opened again after it closed (feeff55)

### 🧪 Tests

- **sqb:** a query after stop does not open the pool again (lightning-pool 4.15.3) (744b93d)

---

## @syncbridge/sqb@2.4.1 (2026-12-17)

### 📚 Documentation

- **sqb:** Turkish translations of its docs pages, beside the English ones (ded8cf1)
- **sqb:** the Turkish pages say günlük for a log, as SyncBridge's UI does (4f11ada)

---

## @syncbridge/sqb@2.4.0 (2026-11-29)

### ✨ Features

- **sqb:** icons for the components, shown on their cards (f95933e)
- **sqb:** the error count's warning comes from its tone, with the last error beside it, not from deprecated thresholds (1191538)

---

## @syncbridge/sqb@2.3.0 (2026-11-12)

### ✨ Features

- **sqb:** glance and activity lines: the database, the pool, queries of the last minute and errors (d7151dc)

---

## @syncbridge/sqb@2.2.0 (2026-10-31)

### ✨ Features

- **sqb:** a dashboard of the database client (ba3998b)
- **sqb:** dashboard texts in six languages (16840e8)

---

## @syncbridge/sqb@2.1.1 (2026-10-30)

### 🐛 Bug Fixes

- **sqb:** the SQL Server, MySQL and MariaDB drivers are dependencies, the engine does not provide them (28217f9)

---

## @syncbridge/sqb@2.1.0 (2026-10-30)

### ✨ Features

- **sqb:** SQL Server, MySQL, MariaDB and SQLite dialects (7688960)
- **sqb:** names, summaries and settings in Turkish, German, French, Spanish, Italian and Brazilian Portuguese (c751cbc)

### 🐛 Bug Fixes

- **sqb:** German and Spanish summaries within 160 characters (5ffc647)

---

## @syncbridge/sqb@1.0.2 (2026-10-11)

### 🐛 Bug Fixes

- **extensions:** declare dependencies as ranged peers (a3d8b34)
