---
title: IoServer, sunucu bileşenlerinin temeli
order: 3
---

# IoServer

`IoServer` soyut bir bileşendir. Birçok karşı uçtan bağlantı kabul eden
bileşenlerin temelidir: TCP sunucusu ya da HTTP sunucusu gibi. `data` ve
`transmit` olaylarını tanımlar ve bunları `communication` günlük kanalına
yazar. Ayarı yoktur ve tek başına bir uygulamaya eklenemez.

Sınıfı `IoServerBaseComponent`. Kayıtlı sınıf adı `IoServer`'dır ve
`abstract` olarak tanımlanmıştır.

[`IoClient`](io-client.md)'tan iki yönden ayrılır, çünkü birçok karşı ucu
vardır. `peerAddress`'i yoktur. Ayrıca her olay ilgili olduğu karşı ucu
taşır: `connect` ve `disconnect`, bileşenin değil, tek bir bağlantının
açıldığını ya da kapandığını bildirir.

## Değişkenler

Kendine ait değişkeni yoktur. `IoServerBaseComponent.Variables` boş bir
sınıftır (`IoServerComponentVariables`). Bir bileşen onu genişleterek kendi
değişkenlerini ekler.

## Olaylar

| Olay         | Argümanlar              | Ne zaman                                         |
| ------------ | ----------------------- | ------------------------------------------------ |
| `data`       | `data: Buffer, ...peer` | Alt sınıf tarafından, veri aldığında.            |
| `transmit`   | `data: Buffer, ...peer` | Alt sınıf tarafından, veri gönderdiğinde.        |
| `connect`    | `peer`                  | Alt sınıf tarafından, bir bağlantı açıldığında.  |
| `disconnect` | `peer`                  | Alt sınıf tarafından, bir bağlantı kapandığında. |

Temel sınıf bu olayları dinler, hiçbirini yaymaz. `peer` argümanı, verinin
geldiği ya da gittiği karşı uçtur: `address` ve `port` içeren bir nesne ya
da bir string. Bağlantılara değil isteklere hizmet eden bir sunucu, örneğin `HttpServer`,
`connect` ya da `disconnect` yaymaz.

## Metotlar

### `write(data: string | Buffer): void`

Temel uygulama her zaman hata fırlatır:

```
"<ClassName>" component do not support write operations.
```

Bir sunucunun birçok karşı ucu vardır. Bu yüzden `write()` isteyen bir alt
sınıf kime yazacağına kendisi karar verir. `TcpServer` ve `HttpServer` bunu
override etmez: uygulamalar bunun yerine bir bağlantının soketine ya da
yanıtına yazar.

### `protocol: string`

Salt okunur bir özellik. Temel sınıfta boş string'dir.

## İletişim günlüğü

Bileşen `communication` günlük kanalını tanımlar (türü `transmit`,
varsayılan olarak kapalı, saklama süresi 14 gün). Temel sınıf iki kayıt
yazar:

| Tetikleyen       | `direction` | `event` (\*) | `data` | `details`      |
| ---------------- | ----------- | ------------ | ------ | -------------- |
| `data` olayı     | `in`        | `read`       | veri   | `peerOf(peer)` |
| `transmit` olayı | `out`       | `write`      | veri   | `peerOf(peer)` |

(\*) Kayıt olay belirtmiyorsa kanal olayı yönden belirler. Kanal `connect`,
`disconnect`, `read` ve `write` olaylarını kabul eder. Temel sınıf
`connect` ve `disconnect` kayıtlarını yazmaz: alt sınıf bunları kendisi
yazar, `TcpServer`'ın yaptığı gibi.

Kanal yoksa (uygulamanın dışında oluşturulan bir bileşende) hiçbir şey
yazılmaz.

## Pano

Temel sınıf her sunucuya bir pano verir: `connections`
(`IoServerDashboard`). Bir bileşenin widget'ları kendi başına bir sekme
değildir. Bir uygulama aldığı widget'ları gösterir (bkz.
[Uygulamada göstermek](#uygulamada-göstermek)); diğerleri hiç yazılmaz.

| Widget      | Id            | Gösterdiği                                                                                                |
| ----------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| Bağlantılar | `count`       | Kaç bağlantının açık olduğu.                                                                              |
| Trafik      | `traffic`     | Tüm bağlantılarda saniyede alınan ve gönderilen bayt; son 200 saniyenin grafiği.                          |
| Bağlı uçlar | `connections` | Her açık bağlantı için bir satır: karşı ucu, ne zamandan beri bağlı olduğu, alınan ve gönderilen baytlar. |

Bir satır `connect` olunca eklenir, `disconnect` olunca kaldırılır.
Satırın anahtarı `peerOf(peer)`'dir. `data` ve `transmit`
olaylarının baytları, karşı ucun satırındaki baytlara eklenir ve `count()` ile
grafikte sayılır. Alt
sınıf yalnızca olayları yayar. Değerler değiştikçe ayarlanır. SyncBridge
her birinin son değerini saniyede en fazla bir kez gönderir. Grafiğin
baytları worker'da toplanır ve saniyede bir nokta olarak yazılır. Yoğun bir
bağlantı, sakin bir bağlantıdan fazla veri göndermez.

Pano kendine ait bir sınıftır ve bileşende tanımlanır:

```ts
export class IoServerDashboard extends DashboardBase {
  @Widget.Stat({ title: 'Connections' })
  declare readonly count: Widget.Stat;

  @Widget.Table({ title: 'Connected peers', columns: [/* ... */] })
  declare readonly connections: Widget.Table<IoServerConnectionRow>;
}

export class IoServerBaseComponent extends ComponentBase {
  @UseDashboard({ title: 'Connections' })
  declare readonly connections: IoServerDashboard;
}
```

Bir uygulamanın dışında oluşturulan bileşenin panosu yoktur: temel sınıf
`this.connections?.` ile yazar.

### Uygulamada göstermek

Bir uygulama, widget'ları `include` ile kendi panolarından birine alır.
Bileşeni özellik adıyla belirtir. Hepsini ya da id'si eşleşenleri alır
(`*` herhangi bir karakter dizisiyle eşleşir):

```ts
@App({ displayName: 'Gateway' })
export class GatewayApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly listener: TcpServerComponent;

  @UseDashboard({ title: 'Connections', include: [{ component: 'listener' }] })
  declare readonly connectionsTab: DashboardBase;
}
```

## Durum

Temel sınıf hiçbir şeyi başlatmaz ya da durdurmaz. Alt sınıf `_start()` ve
`_stop()` metotlarını yazar.

## Örnek

`IoServer` üzerine kurulmuş, gelen veriyi büyük harfle geri gönderen bir
sunucu:

```ts
import net from 'node:net';
import { IoServerBaseComponent, peerOf } from '@syncbridge/builtins';
import { Component } from '@syncbridge/common';

@Component({ className: 'ShoutServer', displayName: 'Shout Server' })
export class ShoutServerComponent extends IoServerBaseComponent {
  readonly protocol = 'shout';
  protected _server!: net.Server;

  @Component.UseVariables()
  declare values: ShoutServerVariables;

  protected async _init(): Promise<void> {
    await super._init();
    this._server = net.createServer(socket => {
      const peer = { address: socket.remoteAddress, port: socket.remotePort };
      this.emit('connect', peer);
      socket.on('close', () => this.emit('disconnect', peer));
      socket.on('data', chunk => {
        this.emit('data', chunk, peer);
        const answer = Buffer.from(chunk.toString().toUpperCase());
        this.emit('transmit', answer, peer);
        socket.write(answer);
      });
    });
  }

  protected async _start(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      this._server.once('error', reject);
      this._server.listen(this.values.port, resolve);
    });
  }

  protected async _stop(): Promise<void> {
    await new Promise<void>(resolve => this._server.close(() => resolve()));
  }
}
```

`ShoutServerVariables`, `IoServerBaseComponent.Variables` sınıfını
genişletir ve `port` değişkenini tanımlar.
