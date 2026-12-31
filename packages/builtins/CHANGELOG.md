# Changelog


<!-- rman:documented-up-to 78b03e663699a9bcaa86aa4ebae6dd43d656c81b -->

## @syncbridge/builtins@2.7.0 (2026-12-31)

### ✨ Features

- **builtins:** ask for the network permission a component needs as it starts (f369470)

---

## @syncbridge/builtins@2.6.1 (2026-12-26)

### 🧪 Tests

- **builtins:** the proxy's checks are tried with its switch on (02a31b2)
- **builtins:** a proxy that is off is not checked (8c2c4f7)

---

## @syncbridge/builtins@2.6.0 (2026-12-25)

### 🐛 Bug Fixes

- **builtins:** the proxy's settings checked, given their defaults and its password encrypted (d84cf41)

---

## @syncbridge/builtins@2.5.1 (2026-12-17)

### 🔧 Refactoring

- **builtins:** TcpClient typed by its own event map, which node-events-async 2.0 checks and 1.x accepts (96f80ef)

### 📚 Documentation

- **builtins:** a Packet Capture in the worker's configuration needs no approval - only a capture code asks for, or an older SyncBridge, waits for an admin (e9efa96)
- **builtins:** Turkish translations of its docs pages, beside the English ones (146c73d)
- **builtins:** IoServer's connect and disconnect tell one connection, not that it has none; the Turkish pages say günlük for a log, as SyncBridge's UI does (dae4cf8)
- **builtins:** Packet Capture names SyncBridge 1.33.0 as the engine that approves a configured capture by itself (81e530f)

### 🧹 Chores

- **builtins:** node-events-async 2, as @syncbridge/common 2.34 takes (d582993)

---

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
