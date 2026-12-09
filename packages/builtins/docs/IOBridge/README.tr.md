# IOBridge

`IOBridge` (IO Bridge) iki IO ucunu birbirine bağlar: bir ucun okuduğunu
diğer uca yazar. Aynı baytları konuşan iki cihazı ya da iki ağı birleştirmek
için kullanın. Örneğin bir seri port ile bir TCP soketi, ya da bir TCP
istemcisi ile bir UDP istemcisi.

Uygulama `IOBridge` adıyla kayıtlıdır. Koddaki sınıfı `IOBridgeApp`'tir.
2.1'den önceki sürümler onu `IOBridgeApp` adıyla kaydederdi. Bu adla
kurulmuş worker'lar yeni ada taşınır.

## Bileşenler

| Bileşen | Tür                                               | Zorunlu | Açıklama    |
| ------- | ------------------------------------------------- | ------- | ----------- |
| `peer1` | herhangi bir [`IoClient`](../guides/io-client.md) | evet    | Birinci uç. |
| `peer2` | herhangi bir [`IoClient`](../guides/io-client.md) | evet    | İkinci uç.  |

Her ucun bileşenini profilde seçin. `IoClient` üzerine kurulu her bileşen
uyar, örneğin `TcpClient`, `UdpClient`, `UdpListener` ya da bir seri port.
Uçların türü `IoClient`'tır. Bir `IoServer` bileşeni uç olarak
düşünülmemiştir, çünkü `write()` metodu her zaman hata fırlatır.

## Davranış

Uygulama iki ucun da `data` olayını dinler:

- `peer1` `data` yayar: uygulama `peer2.write(data)` çağırır.
- `peer2` `data` yayar: uygulama `peer1.write(data)` çağırır.

Veri olduğu gibi aktarılır. Çerçeveleme, ara belleğe alma ya da dönüştürme
yapılmaz.

Bir yazma hata fırlatırsa (örneğin diğer uç bağlı değilse), uygulama hatayı
hata mesajına ekler ve kendi üzerinde `error` yayar:

```
Failed to write data to peer2: Can't write while TCP socket is not connected
```

Yazılamayan veri atılır. Uygulama onu kuyruğa almaz.

## Olaylar

Uygulama yalnızca `error` yayar, yukarıdaki yazma hataları için. SyncBridge bunu günlüğe yazar.

## İletişim günlüğü

Uygulama kendine ait kayıt yazmaz. Her uç, kanalı açıksa trafiğini kendi
`communication` kanalına yazar.

## Pano

Uygulamanın tek bir sekmesi vardır: **Köprü** (`IOBridgeDashboard`, `bridge`
özelliği). Kendi widget'ları **Köprü** bölümündedir:

| Widget    | Id          | Gösterdiği                                                                                                                      |
| --------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Aktarılan | `forwarded` | Her yönde saniyede aktarılan bayt: `toPeer2` (Uç 1 → Uç 2 olarak gösterilir) ve `toPeer1`. Son 200 saniyenin grafiği.           |
| Düşürülen | `dropped`   | Worker başladığından beri, yazılamadığı için atılan bayt. İlk atılan bayttan itibaren uyarı verir, son hata yanında gösterilir. |
| Son hata  | `lastError` | `No errors` ya da son yazma hatasının mesajı.                                                                                   |

Yanlarında, **Uç 1** ve **Uç 2** bölümlerinde, uçların kendi widget'ları
bulunur: bağlantıları, aldıkları ve gönderdikleri baytlar, trafikleri
(bkz. [IoClient](../guides/io-client.md#pano)). Bunlar bileşenlerindir.
Uygulama onları `include` ile alır ve her birini kendi bölümüne koyar.
Böylece iki bağlantı birbirinden ayırt edilir:

```ts
@DashboardSections([
  { id: 'bridge', title: 'Bridge' },
  { id: 'peer1', title: 'Peer 1' },
  { id: 'peer2', title: 'Peer 2' },
])
export class IOBridgeDashboard extends DashboardBase {
  @Widget.Chart({ title: 'Forwarded', section: 'bridge',
    series: ['toPeer2', 'toPeer1'], unit: 'B/s',
    labels: { toPeer2: 'Peer 1 → Peer 2', toPeer1: 'Peer 2 → Peer 1' } })
  declare readonly forwarded: Widget.Chart;
  // ...
}

export class IOBridgeApp extends AppBase {
  @UseDashboard({
    title: 'Bridge',
    include: [
      { component: 'peer1', section: 'peer1' },
      { component: 'peer2', section: 'peer2' },
    ],
  })
  declare readonly bridge: IOBridgeDashboard;
}

// a write that went through
this.bridge?.forwarded.count('toPeer2', data.length);
```

Aktarılan baytlar `count()` ile sayılır. Köprü ne kadar yoğun olursa olsun,
worker'da toplanır ve saniyede bir nokta olarak yazılır.

## Durum

Uygulamanın durumu bileşenlerinin durumudur. İki uç da `started` olunca
uygulama da başlamıştır. Bir uç `unhealthy` olunca uygulama da `unhealthy`
olur (örneğin bağlantısını kaybetmiş ve yeniden bağlanan bir istemci).

## Örnek

Uygulama bir profilde yapılandırılır: `peer1` için bir bileşen, `peer2`
için bir bileşen seçin. Uygulamanın kendi kodu bu kadar kısadır. Aşağıda
onun sadeleştirilmiş bir hali var. Bileşenler üzerinde çalışan bir uygulama
için iyi bir örnektir:

```ts
import { App, AppBase } from '@syncbridge/common';
import { IoClientBaseComponent } from '@syncbridge/builtins';

@App({ description: 'Bridge two IO peers' })
export class MyBridgeApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly peer1: IoClientBaseComponent;

  @App.UseComponent({ required: true })
  declare readonly peer2: IoClientBaseComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.peer1.on('data', (data: Buffer) => this.peer2.write(data));
    this.peer2.on('data', (data: Buffer) => this.peer1.write(data));
  }
}
```

## Notlar

- `write()` metodunu desteklemeyen bir uç (temel `IoClient`) ilk veride
  hata fırlatır. Uygulama bunu her seferinde hata olarak bildirir.
- Uygulama döngüyü durdurmaz: birbirini yankılayan iki uç aynı veriyi
  durmadan ileri geri aktarır.
