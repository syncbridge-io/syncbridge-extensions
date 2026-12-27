# HL7Client

Connects to an HL7 v2 server over MLLP, sends messages to it and receives the
messages it sends. Use it when the engine must push messages to a HIS, a lab
system or a device. The connection is opened when the component starts and
opened again when it is lost.

It extends [HL7Endpoint](../HL7Endpoint/README.md), as HL7Server does: an app
that declares a slot of that type takes either of the two.

## Events

Listen with `component.on(name, listener)`. `info` is `{ address, port }` of
the server; `toString()` gives `address:port`.

| Event      | Arguments         | Emitted when                                          |
| ---------- | ----------------- | ----------------------------------------------------- |
| `connect`  | `info`            | The connection is open.                               |
| `ready`    | `info`            | The underlying client reports it is ready.            |
| `close`    | `info`            | The connection is closed.                             |
| `message`  | `message`, `info` | A message is received. `message` is an `HL7Message`.  |
| `send`     | `message`, `info` | A message is sent.                                    |
| `data`     | `data`, `info`    | Raw bytes are received.                               |
| `transmit` | `data`, `info`    | Raw bytes are written. `data` is a `Buffer`. The communication log writes them as `out` records. |
| `error`    | `error`, `info`   | An error occurs. A refused connection reads `Connection refused to host:port`. |

## Methods

- `client` is the underlying `Hl7Client` of hl7v2-net. Send with it:
  `client.sendMessage(message)` sends without waiting, and
  `client.sendMessageWaitAck(message)` resolves with the acknowledgment. It is
  replaced each time the component starts or its settings change: read
  `component.client` when you need it, do not keep it.
- `use(handler, priority?)` adds a handler for messages the server sends to the
  client. A handler is `(req, res) => void | Promise<void>`; set
  `res.message` to answer. Handlers are kept across settings changes.
- `beforeResponse(hook)` adds a hook that sees every answer before it is sent.
  It may change the answer in place, return another message, or return `null`
  to send nothing. Hooks are kept across settings changes.

See the hl7v2-net documentation for what the sending methods throw.

## Communication log

The `communication` channel is off by default; turn it on in the profile's log
settings. A record has a `direction`, an optional `event`, `data`, `message`
and `details` (the server as `address:port`).

| Direction | Event        | Data               | Written when                          |
| --------- | ------------ | ------------------ | ------------------------------------- |
| `info`    | `connect`    |                    | The connection is open.               |
| `info`    | `disconnect` |                    | The connection is closed.             |
| `in`      |              | The bytes received | Data arrives from the server.         |
| `out`     |              | The bytes written  | Data is written to the server.        |

## Dashboard

Its `messages` dashboard shows messages a second, errors, the types received and the last messages with their acknowledgments, where an app takes it: see [HL7Endpoint](../HL7Endpoint/README.md#dashboard).

## Status

- Starting: `start()` waits for the first attempt to connect, for at most
  the Connect timeout (and at most half of the worker's start timeout).
- Started: the connection is open.
- Unhealthy: the first attempt failed (refused, timed out, host not found),
  with the reason as its message, or the connection was lost. The component
  connects again with the Reconnect settings.
- Stopped: the connection is closed. It waits up to 30 seconds for running
  handlers.

## Network permission

SyncBridge can hold a worker's network to rules an admin gives. There this
component asks for its `host` and `port`, or for its proxy's when it has
one, as it starts, with its reason. Until an admin allows it, it opens
nothing and is `unhealthy` with the message `Waiting for permission: ...`,
while the rest of the app runs; allowed, it goes on by itself. Refused, it
stays `unhealthy` until its settings change or the worker restarts. Where
the network is not held, nothing is asked.

## Example

```ts
import { App, AppBase } from '@syncbridge/common';
import { HL7ClientComponent } from '@syncbridge/hl7';
import { HL7Message } from 'hl7v2';

@App({ description: 'Sends lab results to the HIS' })
export class ResultSenderApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly his: HL7ClientComponent;

  async send(text: string): Promise<boolean> {
    const ack = await this.his.client.sendMessageWaitAck(HL7Message.parse(text));
    return ack.get('MSA-1') === 'AA';
  }
}
```

## Notes

- The client is created when the component starts, and once when it is
  initialized, so that `use()` and `beforeResponse()` have a client to add to.
  When a setting changes while the component runs, the component restarts in
  place with a new client. Handlers and hooks are kept.
- With TLS, `bindInterface` is applied as the local address, as without it,
  and the reconnect strategy defaults to `exponential`.
- With Proxy Enabled, every connection, reconnections included, goes through
  the SOCKS proxy (v4 or v5; the user name and password are sent when a v5
  proxy asks for them). With TLS, the tunnel is opened first and the TLS
  handshake runs through it, checked against the HL7 server's host as
  without a proxy. Connect timeout covers the proxy, the tunnel and the
  handshake together.
