# Changelog


<!-- rman:documented-up-to 78b03e663699a9bcaa86aa4ebae6dd43d656c81b -->

## @syncbridge/hl7@2.6.0 (2026-12-31)

### ✨ Features

- **hl7:** ask for the network permission a component needs as it starts (b7f6e2d)

---

## @syncbridge/hl7@2.5.0 (2026-12-25)

### 🐛 Bug Fixes

- **builtins:** the proxy's settings checked, given their defaults and its password encrypted (d84cf41)

---

## @syncbridge/hl7@2.4.3 (2026-12-18)

### 🐛 Bug Fixes

- **hl7:** a client stays starting until its first connect attempt ends, not unhealthy (bb96824)

---

## @syncbridge/hl7@2.4.2 (2026-12-17)

### 🐛 Bug Fixes

- **hl7:** require hl7v2-net 2.4.4, which closes a connection still being opened on stop (386ad36)

---

## @syncbridge/hl7@2.4.1 (2026-12-17)

### 🔧 Refactoring

- **hl7:** the error handlers take hl7v2-net 2.4's typed events (268f5d2)

### 📚 Documentation

- **hl7:** Turkish translations of its docs pages, beside the English ones (19c2156)
- **hl7:** the Turkish pages say günlük for a log, as SyncBridge's UI does (c8caf5b)

---

## @syncbridge/hl7@2.4.0 (2026-11-29)

### ✨ Features

- **hl7:** icons for the components, shown on their cards (52b0686)
- **hl7:** the error count's warning comes from its tone, with the last error beside it, not from deprecated thresholds (9344a67)

---

## @syncbridge/hl7@2.3.0 (2026-11-12)

### ✨ Features

- **hl7:** glance and activity lines: where it connects or listens, its messages of the last minute, the last one and its errors (ccb3c31)

---

## @syncbridge/hl7@2.2.0 (2026-10-31)

### ✨ Features

- **hl7:** a Messages dashboard for the client and the server (f70b738)
- **hl7:** dashboard texts in six languages (6826137)

### 🔧 Refactoring

- **hl7:** Messages widgets shown where an app includes them (8d3bd4f)

---

## @syncbridge/hl7@2.1.0 (2026-10-30)

### ✨ Features

- **hl7:** HL7Endpoint, the abstract base of HL7Client and HL7Server (10614a2)
- **hl7:** names, summaries and settings in Turkish, German, French, Spanish, Italian and Brazilian Portuguese (1c53a7f)
- **hl7:** HL7Client connects through its SOCKS proxy settings (69d346a)

### 🧪 Tests

- **hl7:** wait for the server to see the connection before restarting the client (8fd8bfe)

---

## @syncbridge/hl7@1.2.0 (2026-10-12)

### ✨ Features

- **hl7:** HL7 options as variables, handlers kept on reconfiguration, beforeResponse (f5298b7)

---

## @syncbridge/hl7@1.1.1 (2026-10-11)

### 🐛 Bug Fixes

- **hl7:** adjust dependency ranges for peerDependencies (2756399)
- **extensions:** declare dependencies as ranged peers (a3d8b34)

---

## @syncbridge/hl7@1.1.0 (2026-10-11)

### 🐛 Bug Fixes

- **hl7:** move to hl7v2 and hl7v2-net 2.0 (209a2e7)

---

## @syncbridge/hl7@0.14.14 (2026-10-09)

### 🐛 Bug Fixes

- **hl7:** an HL7 client is started once it connects (d5634c7)

### 🧹 Chores

- **hl7:** release @syncbridge/hl7 again (5f47c44)
- release the extensions in packages/syncbridge again (0293b18)
