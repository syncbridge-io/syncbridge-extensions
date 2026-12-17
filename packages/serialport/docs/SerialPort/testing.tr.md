---
title: Test
order: 3
---

# Donanım olmadan test

`@syncbridge/testing` sanal seri portlar sağlar. Gerçek `serialport` paketi
ve bileşen çalışır. Yalnızca işletim sistemi tarafı sanaldır ve cihaz rolünü
test üstlenir. Bu modülün testleri bunu
[virtual-serial.spec.ts](https://github.com/syncbridge-io/syncbridge-extensions/blob/main/packages/serialport/test/virtual-serial.spec.ts)
dosyasında yapar.

## Kurulum

`@syncbridge/testing` paketini devDependencies'e ekleyin. Test edilen
modülden önce import edin: yüklenirken `serialport` binding'ini sarar ve
sanal portlar, modül listeyi okumadan önce listede olmalıdır.

Test edilen uygulamayı küçük bir fixture paketi tutar. Bu repository'de bu
paket `test/_fixtures/serial-ext`'tir: `@syncbridge/serialport` paketine
bağımlı olan ve `@syncbridge/common` paketini peer olarak listeleyen bir
`package.json`, bir de `SerialClientComponent` içeren bir uygulama.

## Bir test

```ts
import path from 'node:path';
import { ServiceStatus } from '@syncbridge/common';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';
import { SerialEchoApp } from './_fixtures/serial-ext/src/index.js';

const FIXTURE_DIR = path.resolve(import.meta.dirname, '_fixtures/serial-ext');
const PORT = '/dev/ttyVSB0';

describe('serial echo', () => {
  const env = createTestEnv({ from: FIXTURE_DIR });

  afterEach(() => env.reset());
  after(() => env.dispose());

  it('answers the device', async () => {
    const device = env.serialPort(PORT);
    const app = await env.start(SerialEchoApp, {
      components: { line: { values: { port: PORT } } },
    });
    expect(app.line.status).toBe(ServiceStatus.started);

    const conn = await device.connection();
    expect((await conn.request('ping')).toString()).toBe('PING');
  });
});
```

- `env.serialPort(path, { framing })` sanal bir portta bir cihaz kaydeder.
  Uygulama başlamadan önce çağırın. `framing: { start, end }` ile cihaz, bu
  işaretlerin arasındaki mesajları okur ve yazar.
- `device.connection()`, açık portun cihaz tarafıyla resolve olur.
  `conn.request(data)` bileşene bayt gönderir ve yanıtla resolve olur.
  `conn.close()` çıkarılmış bir cihazı taklit eder.
- `env.waitFor(component, status)` bir durumu bekler. Örneğin cihaz
  kapandıktan sonra `unhealthy`, bileşen portu yeniden açtıktan sonra
  `started`.
- Yeniden denemelerin çabuk gelmesi için testin değerlerinde
  `reconnect.initialDelay` ve `reconnect.maxDelay` değerlerini kısaltın.
- Sanal port olmayan bir yol, olmayan bir port gibi davranır: bileşen
  `unhealthy` olur ve yeniden denemeye devam eder.
