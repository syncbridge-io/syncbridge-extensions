# Changelog


<!-- rman:documented-up-to 78b03e663699a9bcaa86aa4ebae6dd43d656c81b -->

## @syncbridge/redis@2.6.0 (2026-12-31)

### ✨ Features

- **redis:** ask for the network permission a component needs as it starts (8375197)

### 🐛 Bug Fixes

- **redis:** ask for nothing more once stopped during the Sentinel lookup (ba30dd1)

---

## @syncbridge/redis@2.4.1 (2026-12-17)

### 📚 Documentation

- **redis:** Turkish translations of its docs pages, beside the English ones (b33dcd1)
- **redis:** the shared settings are shown in the component's settings, not in tables the pages lack; the Turkish pages say günlük for a log (0d0b694)

---

## @syncbridge/redis@2.4.0 (2026-11-29)

### ✨ Features

- **redis:** icons for the components, shown on their cards (2ed95cd)

---

## @syncbridge/redis@2.3.0 (2026-11-12)

### ✨ Features

- **redis:** glance and activity lines: the server or sentinel master, commands of the last minute and failures (e6ffe4a)

---

## @syncbridge/redis@2.2.0 (2026-10-31)

### ✨ Features

- **redis:** a dashboard of the connection (ee94bc1)
- **redis:** dashboard texts in six languages (948249e)

---

## @syncbridge/redis@2.1.0 (2026-10-30)

### ✨ Features

- **redis:** names, summaries and settings in Turkish, German, French, Spanish, Italian and Brazilian Portuguese (45ba251)
- **redis:** RedisSentinel authenticates to the sentinels too (26ff2f6)

### 🐛 Bug Fixes

- **redis:** No Delay disables Nagle's algorithm, connection name typo (dd45776)

---

## @syncbridge/redis@2.0.1 (2026-10-26)

### 📚 Documentation

- the abstract bases' documents among the package's own - IoClient and IoServer (builtins), Redis (redis) in docs/guides/, as syncbuild 2.4 offers an abstract class nowhere (ff6b427)

---

## @syncbridge/redis@1.0.2 (2026-10-11)

### 🐛 Bug Fixes

- **extensions:** declare dependencies as ranged peers (a3d8b34)
