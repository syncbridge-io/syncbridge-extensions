---
title: Sanal ağ ile test
order: 1
---

# Sanal ağ ile test

`@syncbridge/testing`, bu modülün bileşenlerinin altındaki ağı sanal bir
ağla değiştirir. Bir test bir uygulamayı başlatır. Uygulamanın tanımladığı
sunucu bileşenlerine bağlanır. İstemci bileşenlerinin bağlandığı host'ları
kendisi sunar. Bunun için gerçek bir port ya da gerçek bir cihaz gerekmez.
`@syncbridge/testing` paketini test edilen modülden önce import edin.

[`test/virtual-network.spec.ts`](https://github.com/syncbridge-io/syncbridge-extensions/blob/main/packages/builtins/test/virtual-network.spec.ts)
içindeki testler çalışan örnektir. Bu sayfa o örneği adım adım anlatır.

## Test edilen uygulama

```ts
import type net from 'node:net';
import { App, AppBase } from '@syncbridge/common';
import { TcpClientComponent, TcpServerComponent } from '@syncbridge/builtins';

@App({ displayName: 'Echo' })
export class EchoApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly listener: TcpServerComponent;

  @App.UseComponent()
  declare readonly device?: TcpClientComponent;

  readonly fromDevice: string[] = [];

  protected async _init(): Promise<void> {
    await super._init();
    this.listener.server.on('connection', (socket: net.Socket) =>
      socket.on('data', (data: Buffer) =>
        socket.write(data.toString('latin1').toUpperCase(), 'latin1'),
      ),
    );
    this.device?.on('connect', () => this.device!.write('hello'));
    this.device?.on('data', (data: Buffer) =>
      this.fromDevice.push(data.toString()),
    );
  }
}
```

## Test ortamı

```ts
import path from 'node:path';
import { createTestEnv } from '@syncbridge/testing';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/echo-ext');

describe('virtual network', () => {
  const env = createTestEnv({ from: FIXTURE });

  afterEach(() => env.reset());
  after(() => env.dispose());
  // tests
});
```

`from`, bir `package.json` içeren bir klasördür. Bu `package.json`
`@syncbridge/builtins` paketine bağımlıdır. Klasörde uygulamanın kaynak
kodu da vardır. `reset()` her testten sonra uygulamaları durdurur,
`dispose()` ortamı sonlandırır.

## Bir uygulamayı başlatıp sunucusuyla konuşmak

`env.start()`, uygulamayı bileşenlerinin değerleriyle başlatır. Dinleyen
bir bileşen, değerlerindeki port yerine `127.0.0.1` üzerinde geçici bir
port alır. Böylece iki uygulama, tek bir test çalıştırmasında aynı
yapılandırılmış portu kullanabilir.

```ts
const app = await env.start(EchoApp, {
  components: { listener: { values: { port: 7 } } },
});
const conn = await env.connect(app, 'listener');
expect((await conn.request('ping')).toString()).toBe('PING');
```

`env.connect(app, name, { framing })` bir sunucu bileşenine bağlantı açar.
`framing: 'mllp'` mesajları MLLP olarak çerçeveler. Bir `{ start, end }`
nesnesi ise mesajları iki kontrol karakteri arasında çerçeveler.

## İstemcinin bağlandığı ucu sunmak

`env.serve({ port })`, bir istemci bileşeninin bağlandığı host'un yerine
bir sunucu koyar. Bileşenin `host` değeri herhangi bir ad olabilir.

```ts
const device = env.serve({ port: 4001 });
const app = await env.start(EchoApp, {
  components: {
    listener: { values: { port: 7 } },
    device: { values: { host: 'analyzer.lab', port: 4001 } },
  },
});
const conn = await device.connection();
expect((await conn.receive()).toString()).toBe('hello');
conn.send('result 42');
await env.waitForEvent(app.device!, 'data');
expect(app.fromDevice).toEqual(['result 42']);
```

## İletişim günlüğünü okumak

`env.channelLogs(app, 'device/communication')`, `device` bileşeninin
`communication` kanalına yazdığı kayıtları döndürür. Testte kanallar
açıktır. Yukarıdaki çalıştırmanın kayıtları şunlardır:

| `event`   | mesaj ya da veri | `source` | `details`                  |
| --------- | ---------------- | -------- | -------------------------- |
| `connect` | `Connected`      | `device` | `analyzer.lab:4001`        |
| `write`   | `hello`          | `device` | `analyzer.lab:` ile başlar |
| `read`    | `result 42`      | `device` | `analyzer.lab:` ile başlar |

Her kanalı tanımındaki gibi bırakmak için uygulamayı
`logChannels: 'defaults'` ile başlatın. O zaman iletişim kanalı kapalıdır
ve `channelLogs()` boş bir liste döndürür.

## Notlar

- Testler şunu gösterir: aynı testte, uygulamaların dışındaki düz bir
  Node.js sunucusu ve istemcisi gerçek ağı kullanmaya devam eder.
