# Where this repository came from

The decisions that set up this repository in October 2026. The rules that
follow from them are in `CLAUDE.md`.

## The modules left the platform repository (2026-10-19)

The modules lived in the platform repository's `packages/extensions`. They
were moved here without their git history, to be developed, documented and
released in the open under Apache-2.0. They were already on npm then
(`@syncbridge/builtins` 1.0.4 and the others), licensed UNLICENSED. Those npm
versions were removed later (2026-10): the modules are released to the
SyncBridge registry only.

They needed an `@syncbridge/common` newer than npm's 1.1.4. The platform
released 2.0.0, and the modules' peer ranges and the root devDependencies
followed it. For that reason the first release here bumped every module:
the published 1.0.x builds were stale against `@syncbridge/common` 2.

## `@syncbridge/net` folded into `@syncbridge/builtins` (2026-10-20)

The network components (TCP client and server, UDP client and listener, HTTP
server) were a package of their own. They became part of builtins, which
every server has: `@syncbridge/net:TcpClient` is now
`@syncbridge/builtins:TcpClient`, and so on. The `@syncbridge/net` package is
gone, from npm too.

## The platform's virtual network and serial port tests moved here

`@syncbridge/testing`'s tests of its virtual network and serial port were
written against these modules. They moved here, as
`packages/builtins/test/virtual-network.spec.ts` and
`packages/serialport/test/virtual-serial.spec.ts`, with their fixtures
`_fixtures/echo-ext` and `_fixtures/serial-ext`. They also show how to test
a module with `@syncbridge/testing`.

## Renamed from `public-modules` (2026-10-28)

The repository is public, at `github.com/syncbridge-io/syncbridge-extensions`.
It was named `public-modules` until 2026-10-28, and its local directory was
renamed from `public-modules` to `extensions` at the same time. The
registry's trusted publisher matches the repository by its GitHub id, not
its name, so the rename needed nothing there.
