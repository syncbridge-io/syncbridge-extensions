---
title: IoClient, istemci bileşenlerinin temeli
order: 2
---

# IoClient

`IoClient` soyut bir bileşendir. Tek bir karşı uca bağlanan her bileşenin
temelidir: TCP istemcisi, UDP istemcisi, seri port ya da tünel gibi.
Uygulamaların bu bileşenlerde kullandığı olayları ve `write()` metodunu
tanımlar. Bu bileşenlerin trafiğini `communication` günlük kanalına yazar.
Ayarı yoktur ve tek başına bir uygulamaya eklenemez.

Sınıfı `IoClientBaseComponent`. Kayıtlı sınıf adı `IoClient`'tır ve
`abstract` olarak tanımlanmıştır.

[`IOBridge`](../IOBridge/README.md) uçlarının türünü
`IoClientBaseComponent` olarak tanımlar. Bu yüzden onun üzerine kurulan her
bileşen köprülenebilir.

## Değişkenler

Kendine ait değişkeni yoktur. `IoClientBaseComponent.Variables` boş bir
sınıftır (`IoClientComponentVariables`). Bir bileşen onu genişleterek kendi
değişkenlerini ekler:

```ts
export class MyClientVariables extends IoClientBaseComponent.Variables {
  @DefineVariable({ label: 'Host', required: true })
  declare host: string;
}
```

## Olaylar

`component.on(event, listener)` ile dinleyin.

| Olay         | Argümanlar              | Ne zaman                                     |
| ------------ | ----------------------- | -------------------------------------------- |
| `data`       | `data: Buffer, ...peer` | Alt sınıf tarafından, veri aldığında.        |
| `transmit`   | `data: Buffer, ...peer` | Alt sınıf tarafından, veri gönderdiğinde.    |
| `connect`    | yok                     | Alt sınıf tarafından, bağlantı kurulduğunda. |
| `disconnect` | `error?: Error`         | Alt sınıf tarafından, bağlantı bittiğinde.   |

Temel sınıf bu olayları tanımlar ve dinler. Hiçbirini kendisi yaymaz, alt
sınıf yayar. `peer` argümanı, alt sınıfın karşı taraf hakkında bildirdiği
şeydir: `address` ve `port` içeren bir nesne ya da bir string. İsteğe
bağlıdır.

`error` ve `ComponentBase`'in diğer olayları kalıtımla gelir.

## Metotlar

### `write(data: string | Buffer): void`

Temel uygulama her zaman hata fırlatır:

```
"<ClassName>" component do not support write operations.
```

Alt sınıf bunu override eder. Alışılmış davranış şudur: bileşen bağlı değilse hata
fırlatır, göndermeden önce veriyle `transmit` yayar.

### `peerAddress: string | undefined`

Bir getter. Bileşenin neye bağlandığını, bağlantı kayıtlarında göründüğü
gibi döndürür: `host:port`, bir seri port yolu, bir tünel adresi. Temel
sınıfta `undefined` döndürür. Override edin.

### `protocol: string`

Salt okunur bir özellik. Temel sınıfta boş string'dir. Alt sınıf bunu
ayarlar (`'tcp'`, `'udp'`).

## İletişim günlüğü

Bileşen `communication` adlı bir günlük kanalı tanımlar
(`communicationLog`, türü `transmit`). Trafik, günlükleri hızla büyüttüğü
için kanal varsayılan olarak kapalıdır. Saklama süresi 14 gündür. Profilin
günlük ayarlarından açın.

Temel sınıf şu kayıtları yazar:

| Tetikleyen         | `direction` | `event`      | `message`                                         | `data` | `details`      |
| ------------------ | ----------- | ------------ | ------------------------------------------------- | ------ | -------------- |
| `data` olayı       | `in`        | `read` (\*)  |                                                   | veri   | `peerOf(peer)` |
| `transmit` olayı   | `out`       | `write` (\*) |                                                   | veri   | `peerOf(peer)` |
| `connect` olayı    | `info`      | `connect`    | `Connected`                                       |        | `peerAddress`  |
| `disconnect` olayı | `info`      | `disconnect` | `Disconnected` ya da `Disconnected: <error text>` |        | `peerAddress`  |

(\*) Bir veri kaydı olay belirtmiyorsa kanal ona `read` (yön `in`) ya da
`write` (yön `out`) olayını verir. Profiller kayıtları olaya göre seçer:
kanal `connect`, `disconnect`, `read` ve `write` olaylarını kabul eder.

`peerOf()`, `{ address, port }` nesnesini `address:port` biçimine çevirir.
Tek bir adresi ve bir string'i olduğu gibi döndürür. Başka her şey için
hiçbir şey döndürmez.

Bir uygulamanın dışında oluşturulan bileşenin kanalı yoktur. Temel sınıf
`this.communicationLog?.` ile yazar, bu yüzden kanal olmadan da çalışır.

## Pano

Temel sınıf her istemciye olaylarından doldurulan bir pano verir:
`connection` (`IoClientDashboard`). Bir bileşenin widget'ları kendi başına
bir sekme değildir. Bir uygulama aldığı widget'ları gösterir (bkz.
[Uygulamada göstermek](#uygulamada-göstermek)); diğerleri hiç yazılmaz.

| Widget          | Id         | Gösterdiği                                                                                                                                             |
| --------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Bağlantı durumu | `link`     | Başta `Not connected`; `connect` olunca `Connected to <peerAddress>`; `disconnect` olunca `Disconnected` (uyarı) ya da `Disconnected: <error>` (hata). |
| Alınan          | `received` | Worker başladığından beri `data` olaylarının baytları.                                                                                                 |
| Gönderilen      | `sent`     | Worker başladığından beri `transmit` olaylarının baytları.                                                                                             |
| Trafik          | `traffic`  | Saniyede alınan ve gönderilen bayt; son 200 saniyenin grafiği.                                                                                         |

Alt sınıf yalnızca olayları yayar. Toplamlar her olayda ayarlanır.
SyncBridge her birinin son değerini saniyede en fazla bir kez gönderir.
Grafiğin baytları `count()` ile sayılır: worker'da toplanır ve saniyede
bir nokta olarak yazılır. Bu yüzden yoğun bir bağlantı, sakin bir
bağlantıdan fazla veri göndermez. Bağlantısı başka türden olan bir alt
sınıf bunu kendisi ayarlar: `UdpListener`, `Listening on port <port>`
yazar.

```ts
export class IoClientDashboard extends DashboardBase {
  @Widget.Status({ title: 'Link' })
  declare readonly link: Widget.Status;

  @Widget.Stat({ title: 'Received', format: 'bytes' })
  declare readonly received: Widget.Stat;

  @Widget.Stat({ title: 'Sent', format: 'bytes' })
  declare readonly sent: Widget.Stat;

  @Widget.Chart({ title: 'Traffic', series: ['received', 'sent'], unit: 'B/s' })
  declare readonly traffic: Widget.Chart;
}

export class IoClientBaseComponent extends ComponentBase {
  @UseDashboard({ title: 'Connection' })
  declare readonly connection: IoClientDashboard;
}

// in _init
this.on('connect', () =>
  this.connection?.link.set('ok', `Connected to ${this.peerAddress}`),
);
this.on('data', data => {
  this._received += data.length;
  this.connection?.received.set(this._received);
  this.connection?.traffic.count('received', data.length);
});
```

Bir uygulamanın dışında oluşturulan bileşenin panosu yoktur: temel sınıf
`this.connection?.` ile yazar.

### Uygulamada göstermek

Bir uygulama, widget'ları `include` ile kendi panolarından birine alır.
Bileşeni özellik adıyla belirtir. Hepsini ya da id'si eşleşenleri alır
(`*` herhangi bir karakter dizisiyle eşleşir):

```ts
@App({ displayName: 'Analyzer' })
export class AnalyzerApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly device: TcpClientComponent;

  // A tab of the client's widgets alone
  @UseDashboard({ title: 'Device', include: [{ component: 'device' }] })
  declare readonly deviceTab: DashboardBase;

  // Or only some of them, beside the app's own widgets
  @UseDashboard({
    title: 'Overview',
    include: [{ component: 'device', widgets: ['link', 'traffic'] }],
  })
  declare readonly overview: OverviewDashboard;
}
```

## Durum

Temel sınıf hiçbir şeyi başlatmaz ya da durdurmaz. Alt sınıf `_start()` ve
`_stop()` metotlarını yazar ve durumunu ayarlar. Genellikle bağlıyken
`started`, bağlantıyı kaybettiğinde `unhealthy` olur.

## Örnek

`IoClient` üzerine kurulmuş, satır tabanlı bir cihazın istemcisi:

```ts
import net from 'node:net';
import { IoClientBaseComponent } from '@syncbridge/builtins';
import { Component, ServiceStatus } from '@syncbridge/common';

@Component({ className: 'LineClient', displayName: 'Line Client' })
export class LineClientComponent extends IoClientBaseComponent {
  readonly protocol = 'line';
  protected _socket?: net.Socket;

  @Component.UseVariables()
  declare values: LineClientVariables;

  get peerAddress() {
    return `${this.values.host}:${this.values.port}`;
  }

  protected async _start(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const socket = net.connect(this.values.port, this.values.host);
      socket.once('error', reject);
      socket.once('connect', () => {
        this._socket = socket;
        socket.on('data', chunk => this.emit('data', chunk));
        socket.once('close', () => {
          this.emit('disconnect');
          this.setStatus(ServiceStatus.unhealthy, 'Connection lost');
        });
        this.emit('connect');
        resolve();
      });
    });
  }

  protected async _stop(): Promise<void> {
    this._socket?.destroy();
  }

  write(data: string | Buffer): void {
    if (!this._socket) throw new Error('Not connected');
    this.emit('transmit', Buffer.from(data));
    this._socket.write(data);
  }
}
```

`LineClientVariables`, `IoClientBaseComponent.Variables` sınıfını genişletir
ve `host` ile `port` değişkenlerini tanımlar. Temel sınıf `connect`,
`disconnect`, `read` ve `write` kayıtlarını `communication` kanalına yazar.

## Notlar

- `transmit` dinleyicisi veriyi verildiği gibi alır. Mümkünse bir `Buffer`
  yayın: olayın tipi `Buffer`'dır.
- `transmit`'i yazmadan önce yayın. Böylece başarısız bir yazma da günlükte
  görünür. `TcpClient` bu sırayla yapar.
