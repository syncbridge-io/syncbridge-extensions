# Changelog

<!-- rman:documented-up-to 78b03e663699a9bcaa86aa4ebae6dd43d656c81b -->

## v2026.12.31-741 (2026-12-31)

### ✨ Features

- **ngrok:** ask for the network permission a component needs as it starts (5f6624a)

### 🧹 Chores

- @syncbridge/common 2.47.0 as the modules' peer, testing 2.11.0, and the in-range releases (010560e)
- tests against @syncbridge/common 2.48.1, and the in-range releases (dcd7f38)

---

## v2026.12.26-1627 (2026-12-26)

### 🧹 Chores

- @syncbridge/common 2.46.1 as the modules' peer, spm 2.24.1, and the in-range releases (e382392)

### 💬 General Changes

- Merge pull request #18 from syncbridge-io/dev (c8020e3)

---

## v2026.12.25-927 (2026-12-25)

### ✨ Features

- ports, counts, sizes and milliseconds take whole numbers only (9610273)

### 🧹 Chores

- @syncbridge/common 2.45, and the in-range releases (8ac46f0)
- hl7v2 2.4.6 and oracledb 26.2.0 in the lockfile (3aa7ab0)

---

## v2026.12.18-1428 (2026-12-18)

### 🐛 Bug Fixes

- **sqb:** refuse queries once stopped, and require @sqb 6.11.1, whose pool is not opened again after it closed (feeff55)

### 🧪 Tests

- **sqb:** a query after stop does not open the pool again (lightning-pool 4.15.3) (744b93d)

---

## v2026.12.17-2245 (2026-12-17)

### 🐛 Bug Fixes

- **hl7:** require hl7v2-net 2.4.4, which closes a connection still being opened on stop (386ad36)

### 🧹 Chores

- install the in-range @sqb 6.11 releases (4a29522)

---

## v2026.12.17-1816 (2026-12-17)

### 🧹 Chores

- Panates tooling 3.x (eslint-config, rman-preset, tsconfig), which needs Node.js 22 (104112e)
- **pinggy:** the Pinggy SDK 0.6 (native library 0.4.0), whose API only adds the connect and establish timeouts (8309446)

---

## v2026.12.17-1756 (2026-12-17)

### 📚 Documentation

- every docs page has its Turkish translation beside it, changed with it (6668439)

### 🧹 Chores

- in-range releases of sqb 6.5.1, mysql2 3.25.0 and postgrejs 3.16.1 (e402877)
- root devDependencies and in-range releases of hl7v2, kafka, ioredis, sqb, mssql, mysql2, oracledb and postgrejs (f16f1c1)
- in-range release of mysql2 3.26.4 (78afe4f)
- in-range releases of sqb 6.9.1 (75ae511)
- root @syncbridge/common 2.34.0 and @syncbridge/testing 2.8.0 (a158795)
- **builtins:** node-events-async 2, as @syncbridge/common 2.34 takes (d582993)
- root @syncbridge/syncbuild 2.22.0 (f77d001)
- upgrade dev tooling and in-range dependencies (d384aad)

### 🎨 Code Style

- TSDoc that @panates/eslint-config 2.5 accepts - no empty @namespace blocks, escaped or reworded arrows (70e2118)

### 💬 General Changes

- typecheck with --force - an incremental tsc -b missed a dependency's changed types (0a94f3b)
- Test runs when a module's docs, locales or manifest change - spm verify packs them (caa5dce)

---

## v2026.11.29-1155 (2026-11-29)

### 📚 Documentation

- SyncBridge registry version badges, and coverage of main (8023917)
- the repository's origin moves from CLAUDE.md to docs/decisions (2b436ab)

### 🧹 Chores

- send coverage to Coveralls from the release, under main (1d9b3b6)
- the handoff note goes in .claude/local/, which git ignores (f3f3781)
- syncbuild 2.19, testing 2.7 (root dev common 2.30.1), and the in-range releases of kafka, ngrok and postgrejs (93a0ff0)
- syncbuild 2.21, which takes component icons (root dev common ^2.32.0) (fc44c26)
- eslint 10.16, ts-gems 4.0.5, and the in-range releases of hl7v2, sqb and mssql (94a75ca)
- ts-gems 4.0.6 and postgrejs 3.16.0 (6476bab)

---

## v2026.11.24-1305 (2026-11-24)

### ✨ Features

- **builtins:** Packet Capture, a network interface's frames and UDP datagrams as SyncBridge captures them (common ^2.29.0) (f6a5db0)

### 🧹 Chores

- lock the in-range releases of @platformatic/kafka, ioredis, sqb and mssql (a1862f2)

---

## v2026.11.20-1134 (2026-11-20)

### 🔧 Refactoring

- the permission codes' new names (WorkerAddEnv, NetworkConnect, SerialPortConnect, NativeCodeExecute) (b7f82dc)

### 🧹 Chores

- code of conduct, security policy, issue templates and workflow permissions (4b19552)
- engines.node, precitest and format scripts, and the tsconfig template settings (d9db7eb)
- drop Renovate: Dependabot alerts and rman deps keep the dependencies current (05cb76e)
- commit the shared Claude settings, and CI and coverage badges in the READMEs (3fbe9f4)
- test runs mocha alone, typecheck checks the sources and tests (591e2f8)
- eslint 10.15 and the in-range releases of hl7v2, ngrok, sqb and postgrejs (fa629e5)
- lock @platformatic/kafka 2.16.0, inside kafka's range (72f5fc7)
- @syncbridge/common 2.25.0, the modules' peer ^2.25.0 (48bccda)
- @syncbridge/common 2.27 and plugin-api 2.6 peers (engine 1.23.0), syncbuild 2.18, and in-range releases of sqb, mssql, kafka and socks (0428b9d)

### 💬 General Changes

- Merge pull request #7 from syncbridge-io/dev (d8ba495)

---

## v2026.11.12-1156 (2026-11-12)

### ✨ Features

- **sqb:** glance and activity lines: the database, the pool, queries of the last minute and errors (d7151dc)

### 🧹 Chores

- upgrade root tooling and lock hl7v2 2.3.2 (a1e9052)
- take rman from the global install, not a devDependency (4c54fb4)
- lock the in-range releases rman 2.43 lists (cb72ad3)
- upgrade tooling and raise the modules' peer to common ^2.24.0 (5373c4f)
- take syncbuild 2.17.1, whose spm verify runs the install scripts the workspace allows (959d630)

---

## v2026.11.3-1541 (2026-11-03)

### 🧹 Chores

- @syncbridge/common 2.21.0, syncbuild 2.16.0, testing 2.6.0 and globals 17.14.0 for development (e407dbd)

---

## v2026.10.31-2058 (2026-10-31)

### ✨ Features

- **builtins:** dashboards of the IO clients and servers (a70567b)
- **builtins:** traffic charts on the IO dashboards (6d309a8)
- **hl7:** a Messages dashboard for the client and the server (f70b738)
- **sqb:** a dashboard of the database client (ba3998b)

### 🔧 Refactoring

- **builtins:** IO widgets shown where an app includes them (27faa82)

### 🧪 Tests

- each module's test tsconfig extends the root's (67a9c09)

### 🧹 Chores

- upgrade dependencies (44ef9c8)
- @syncbridge/common 2.18 and syncbuild 2.15 (5541b38)

---

## v2026.10.30-2303 (2026-10-30)

### 📚 Documentation

- pnpm build is part of the definition of done, and syncbridge-engine makes the SDK's changes (5ded09e)

### 🧹 Chores

- syncbuild 2.13.0 and @syncbridge/common 2.14.0 for development, spm checking peers against what the engine provides (9833f7c)
- rman 2.41.0, whose release commits name their package (5ca3128)
- rman 2.41.2, syncbuild 2.14.0 and eslint 10.14.0 for development (2a3b1cd)
- rman 2.41.3 for development (6065c17)

---

## v2026.10.30-943 (2026-10-30)

### ✨ Features

- **oracle-client:** the Oracle Instant Client plugin (ac745cc)
- **sqb:** SQL Server, MySQL, MariaDB and SQLite dialects (7688960)
- **hl7:** HL7Client connects through its SOCKS proxy settings (69d346a)

### 🐛 Bug Fixes

- take rman 2.39 as a root devDependency (3ad5487)
- **oracle-client:** declare its permissions and require plugin-api 2.2 (c941e5d)

### 🔧 Refactoring

- modules take @syncbridge/builtins as a registry dependency (c6658a1)

### 📚 Documentation

- install the modules from the SyncBridge registry, not npm (e98633b)
- the trusted publisher follows a renamed repository by its id (bae8c87)
- this directory is extensions, beside syncbridge and node-sdk (756dc5e)
- drop the settings tables, the UI shows them (a644367)
- the old npm versions are removed, and private beside publishConfig keeps nothing out of a release (ab6a48c)

### 🧹 Chores

- sync lockfile [skip ci] (2cf5322)
- **oracle-client:** take the released plugin-api 2.1 and syncbuild 2.6 (45b0724)
- run spm and tsc with pnpm exec, not npx (71c97dd)
- no minimum release age in this repository (a929d9b)
- the repository is syncbridge-io/syncbridge-extensions (fe706f6)
- dpdm is not a devDependency, rman installs it (de5dc18)
- take @syncbridge/common 2.9 and syncbuild 2.10, which build translations (4b9bbf4)
- syncbuild 2.11 and @syncbridge/common 2.11 (6e62bc5)
- upgrade dependencies (1e30741)
- lockfile from a clean install (021b479)
- coverage of all modules in the test workflow (cdc125d)
- root package named after the repository (db668e3)
- rman 2.40.3, @syncbridge/common 2.13.1 and syncbuild 2.12.1 for development (a57eb70)
- the modules peer @syncbridge/common ^2.13.1, oracle-client @syncbridge/plugin-api ^2.3.0 (9428ecb)
- the modules built on builtins take it as a workspace devDependency, for their build's types (645cc70)

### 💬 General Changes

- Merge branch 'oracle-client' into dev (1536ff6)

---

## v2026.10.26-1439 (2026-10-26)

### 📚 Documentation

- check dependencies with rman deps before every push (7b1b649)
- the modules are published to the SyncBridge registry, not to npm (b30b93c)

### 🧹 Chores

- sync lockfile to the versions of the release (815d6da)
- take @syncbridge/runtime 2.0.2: spm verify no longer fetches a module's own peers from npm (1798991)
- take @syncbridge/common 2.1.0 and syncbuild 2.4.2 (e3f0202)
- take @syncbridge/syncbuild 2.4.3 (49623fe)
- take @syncbridge/common 2.3.1 and syncbuild 2.5.1 (da4ccbb)
- install with pnpm (2bf0a0c)
- declare the tools @panates/rman-preset takes as peers - dpdm, eslint, prettier (59c28ca)
- the packages come from pnpm-workspace.yaml alone (2f2c181)

---

## v2026.10.21-1522 (2026-10-21)

### ✨ Features

- the SyncBridge modules, open sourced under Apache-2.0 - builtins, net, hl7, kafka, redis, sqb, serialport, ngrok, pinggy; built, tested and released from here (4d9623d)
- **builtins,net,hl7,kafka,redis,sqb,serialport,ngrok,pinggy:** require @syncbridge/common 2 (9eebeb9)
- **builtins:** take in the net components: TCP and UDP clients and servers, an HTTP server; @syncbridge/net is gone (d67a96c)

### 🐛 Bug Fixes

- **net:** tell the error that dropped a TCP connection, apply the HTTP protocol options, remove the right listener on start, close open connections on stop (9908783)
- **net,hl7,serialport,sqb,ngrok,pinggy:** list network addresses and serial ports as enum sources of the engine, not at import time; restart in place when values change (176df38)
- **net:** tell UDP bind errors, keep local datagrams and bind the client's own port, block subnets together with addresses, wait for the TLS handshake, tell the error of a lost TCP connection, apply the HTTP socket timeout and header count, label settings rightly (e9e8ede)
- **builtins,net,hl7,kafka,redis,sqb,serialport,ngrok,pinggy:** declare tslib: the compiled code imports it, and SyncBridge installs only what a package declares (f3e0b29)

### 🔧 Refactoring

- **net,hl7,sqb:** build the client or server when the component starts, and restart in place when values change (6490c87)

### 📚 Documentation

- CLAUDE.md - what this repository does, how to work in it, how its modules are written, documented and released (5b3633b)
- the platform's engine runs these modules' sources in development (3ef58f4)
- **net:** the module's README, and a page for each of its components and apps (ad39139)
- **net:** follow the fixes of the module's code (a1bc523)
- **builtins,net,hl7,kafka,redis,sqb,serialport,ngrok,pinggy:** a summary for each component and app, for its card in the Marketplace (b0b8e3f)
- the platform repository is at ~/dev/syncbridge/cloud, beside this one and node-sdk (d517efd)
- the net module is in builtins: README, CLAUDE.md, release and verify matrices (adbb49b)

### 🧪 Tests

- **net,serialport:** the virtual network and serial port of @syncbridge/testing, tested with them here - moved from the platform (7fc3d56)
- **builtins:** peerOf, the communication channel of the IO bases, the IO bridge app (3154cb0)
- **ngrok:** the tunnel's life, retries, stop while opening, data and values changes, with the ngrok agent replaced (11d74e9)
- **pinggy:** the tunnel's life, status polling, errors, stop while opening, data and values changes, with the Pinggy SDK replaced (af45877)

### 🤖 Continuous Integration

- verify every module with spm before a release, and publish the released versions to the SyncBridge registry after the npm publish (b3382c0)
- the registry job runs only when SB_REGISTRY_PUBLISH is true, as the registry's cloud is not deployed; CLAUDE.md follows the platform's release (335ff79)
- remove quality check workflow and update .prettierignore (1845bb2)
- spm verify as rman hooks, before each module's tests and right before spm publishes it, instead of a workflow with a matrix to keep by hand (83ac42d)

### 🧹 Chores

- **builtins,net,hl7,kafka,redis,sqb,serialport,ngrok,pinggy:** a syncbridge-manifest.json for each module, which is what marks it as an extension package for spm verify (89fabaf)
- the repository moved to github.com/syncbridge-io/public-modules (ce111d5)
- take @syncbridge/common 2.0.1 and syncbuild 2.1.0 from npm (4978657)
- publish the modules to the SyncBridge registry with the spm target of rman, not to npm (73c7877)
- drop the changelog markers left from the platform repository: they name a commit this repository does not have, and rman version stopped at it (5d0502f)
- update dependencies: @syncbridge/common 2.0.1 as the modules' peer, the eslint configs and the rman preset (6a26bce)

### 💬 General Changes

- Initial commit (5ab056c)
- the platform's packages taken from its local builds, until it releases them; its problems reported to its session, never worked around (5073a85)
- the SDK is its own repository (syncbridge-io/node-sdk): use-platform-builds.mjs takes its builds from ../node-sdk, CLAUDE.md names the two repositories (d40c36e)
