# Changelog

<!-- rman:documented-up-to 7be5a943d233ce54c35b2cf74dc5742f42822fdf -->

## @syncbridge/oracle-client@1.1.6 (2026-12-17)

### 🐛 Bug Fixes

- **oracle-client:** a host with Ubuntu 24.04's libaio.so.1t64 alone gets it copied beside the client as libaio.so.1 (5c23a73)
- **oracle-client:** the download's progress once per whole percent, or every quarter second without a size, not per chunk (82548dc)

### 📚 Documentation

- **oracle-client:** Turkish translations of its docs pages, beside the English ones (e49560c)
- **oracle-client:** the Turkish pages say günlük for a log, as SyncBridge's UI does (4d2b028)

---

## @syncbridge/oracle-client@1.1.4 (2026-11-20)

### 🐛 Bug Fixes

- **oracle-client:** find libaio in the library directories the engine lets plugins read, and drop ldconfig and the child processes permission (1999724)

---

## @syncbridge/oracle-client@1.1.3 (2026-11-03)

### 🐛 Bug Fixes

- **oracle-client:** a host with Ubuntu 24.04's libaio.so.1t64 alone is told the link to make (73fbbb0)

---

## @syncbridge/oracle-client@1.1.1 (2026-10-30)

### 🐛 Bug Fixes

- **oracle-client:** install under the engine's permission model (874d649)
- **oracle-client:** give the workers a client they may read (8246c15)

---

## @syncbridge/oracle-client@1.1.0 (2026-10-30)

### ✨ Features

- **oracle-client:** the Oracle Instant Client plugin (ac745cc)
- **oracle-client:** name, description and settings in Turkish, German, French, Spanish, Italian and Brazilian Portuguese (93e7bde)
- **oracle-client:** a changed version is installed at the next start, the old client kept until it is (15e003b)
- **oracle-client:** the version is picked from the ones Oracle serves for x64 and arm64, 19 by default (13b2c20)

### 🐛 Bug Fixes

- **oracle-client:** Oracle's own download address, as it serves it (0fbd3eb)
- **oracle-client:** declare its permissions and require plugin-api 2.2 (c941e5d)
- **oracle-client:** Oracle's download directory takes three parts of the version, as 23.26.4 shows (d1e2923)

### 🔧 Refactoring

- **oracle-client:** download from Oracle's own address alone, no address asked of the admin (92f9410)

### 📚 Documentation

- **oracle-client:** permissions, download address on Oracle's host only, install from the registry (521ce8a)

### 🧹 Chores

- **oracle-client:** take the released plugin-api 2.1 and syncbuild 2.6 (45b0724)
- **oracle-client:** repository links follow the rename to syncbridge-extensions (72ef56c)
