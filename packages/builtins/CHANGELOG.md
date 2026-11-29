# Changelog


<!-- rman:documented-up-to c8ded7b6f979d837eb745fd7457562f26be74d6e -->

## @syncbridge/builtins@2.5.0 (2026-11-29)

### ✨ Features

- **builtins:** icons for the components, shown on their cards (0e7567b)
- **builtins:** the error count's warning comes from its tone, with the last error beside it, not from deprecated thresholds (c804e46)

### 🧹 Chores

- eslint 10.16, ts-gems 4.0.5, and the in-range releases of hl7v2, sqb and mssql (94a75ca)
- ts-gems 4.0.6 and postgrejs 3.16.0 (6476bab)

---

## @syncbridge/builtins@2.4.0 (2026-11-24)

### ✨ Features

- **builtins:** pcap stream parsing and UDP datagram decoding, for Packet Capture (8917b01)
- **builtins:** UDP Listener emits datagram, in the shape Packet Capture will (b20f872)
- **builtins:** Packet Capture, a network interface's frames and UDP datagrams as SyncBridge captures them (common ^2.29.0) (f6a5db0)

---

## @syncbridge/builtins@2.3.0 (2026-11-12)

### ✨ Features

- **builtins:** glance and activity lines for the IO components and IOBridge, and a per-minute counter for other modules (4c66ace)

---

## @syncbridge/builtins@2.2.0 (2026-10-31)

### ✨ Features

- **builtins:** dashboards of the IO clients and servers (a70567b)
- **builtins:** traffic charts on the IO dashboards (6d309a8)
- **builtins:** a Bridge dashboard for the IO Bridge app (6f5e0db)
- **builtins:** dashboard texts in six languages (2e91f7d)

### 🔧 Refactoring

- **builtins:** IO widgets shown where an app includes them (27faa82)

---

## @syncbridge/builtins@2.1.0 (2026-10-30)

### ✨ Features

- **builtins:** names, summaries and settings in Turkish, German, French, Spanish, Italian and Brazilian Portuguese (84c3be6)

### 🐛 Bug Fixes

- **builtins:** UdpListener port described as the port it listens on (bab729b)

### 🔧 Refactoring

- **builtins:** the bridge app is registered as IOBridge (88eac6b)

### 🧹 Chores

- upgrade dependencies (1e30741)

---

## @syncbridge/builtins@2.0.1 (2026-10-26)

### 📚 Documentation

- the abstract bases' documents among the package's own - IoClient and IoServer (builtins), Redis (redis) in docs/guides/, as syncbuild 2.4 offers an abstract class nowhere (ff6b427)

---

## @syncbridge/builtins@1.0.2 (2026-10-11)

### 🐛 Bug Fixes

- **extensions:** declare dependencies as ranged peers (a3d8b34)
