# TcpServer

`TcpServer` (TCP Sunucusu) bir TCP portunu dinler ve bağlantıları kabul
eder. Bir Node.js `net.Server` oluşturur (TLS açıksa bir `tls.Server`) ve
onu uygulamanıza `server` olarak verir. Bağlantıları uygulama karşılar.
Bileşen, uygulamanın tekrar yazmaması gerekenleri ekler: dinlemek, bağlı
istemciler varken durmak, TLS ve soket seçenekleri, bir IP engelleme
listesi ve her bağlantının trafiğinin iletişim günlüğüne yazılması.

`@syncbridge/builtins` paketinin
[`IoServer`](../guides/io-server.md)
sınıfını genişletir. Sınıfı `TcpServerComponent`.

## Ayarları değiştirmek

Hiçbir ayar anlık uygulanmaz: herhangi birinin değişmesi worker'ı yeniden
başlatır.

## Engellenen adresler

Engelleme listeleri, sunucunun gördüğü adresle karşılaştırılır. Bir ters
proxy ya da NAT arkasında bu adres istemcinin değil, proxy'nin adresidir.

`blockedIps` girdileri bir IPv4 ya da IPv6 adresi, ya da `first-last`
biçiminde bir IPv4 aralığıdır. `blockedSubnets` girdileri `address,prefix`
ya da `address,prefix,ipv6` biçimindedir. Girdiler `,`, `;` ya da `|` ile
ayrılır. Prefix yoksa IPv4 alt ağı için 32, IPv6 alt ağı için 128 olur. Tür,
`ipv6` yazmıyorsa `ipv4`'tür. İki liste de uygulanır: bir adres
`blockedIps` içindeyse ya da `blockedSubnets` içindeki bir alt ağdaysa
reddedilir.

TLS değerleri PEM metnidir ve Node'un `tls.createServer()` fonksiyonuna
verilir.

## Olaylar

| Olay         | Argümanlar                     | Ne zaman                                                             |
| ------------ | ------------------------------ | -------------------------------------------------------------------- |
| `data`       | `data: Buffer, peer`           | Bir bağlantının soketinde bir `data` olayı yayıldığında.             |
| `transmit`   | `data: string \| Buffer, peer` | Bir bağlantının soketinde `write()` ya da `end(data)` çağrıldığında. |
| `connect`    | `peer`                         | Bir bağlantı kabul edildiğinde.                                      |
| `disconnect` | `peer`                         | Bir bağlantı kapandığında.                                           |
| `error`      | `error: Error`                 | Kalıtımla gelir.                                                     |

`peer`, bağlantının uzak ucunun `{ address, port }` değeridir.

Bileşen soketleri sizin yerinize okumaz ve onlara yazmaz. Sunucunun kabul
ettiği soketleri izler: her soketin `emit`, `write` ve `end` metotlarını
sarar. Böylece uygulamanın kendi kullanımı, bir dinleyici eklenmeden
bildirilir. Uygulamanın geç okuduğu ya da duraklattığı bir soket hiçbir şey
kaybetmez. Uygulama bir soketi hiç okumazsa `data` olayı olmaz.

## Sunucu ve soketler

`server` Node.js sunucusudur. Bağlantıları onun üzerinde karşılayın:

- TLS olmadan: `connection` olayı.
- TLS ile: `secureConnection` olayı. Bileşen trafik için bu olayı izler. TLS
  sunucusundaki bir `connection` dinleyicisi ham soketi, el sıkışmadan önce
  alır.

Sunucu `_init()` içinde oluşturulur. Bu yüzden bileşen hazırlandıktan sonra `server` vardır. Sunucunun `write()` metodu yoktur: bileşende `write()`
çağırmak `"TcpServerComponent" component do not support write operations.`
hatasını fırlatır. Bağlantının soketine yazın.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. `connect`, `disconnect`,
`read` ve `write` olaylarını alır.

| Ne zaman                                | `direction` | `event`      | `message`      | `data` | `details`      |
| --------------------------------------- | ----------- | ------------ | -------------- | ------ | -------------- |
| bir bağlantı kabul edilir               | `info`      | `connect`    | `Connected`    |        | `address:port` |
| bir bağlantının soketi `data` yayar     | `in`        | `read`       |                | veri   | `address:port` |
| bir sokette `write()` ya da `end(data)` | `out`       | `write`      |                | veri   | `address:port` |
| bir bağlantı kapanır                    | `info`      | `disconnect` | `Disconnected` |        | `address:port` |

`address`, `::ffff:127.0.0.1` gibi IPv4'e eşlenmiş bir IPv6 biçiminde
olabilir.

## Pano

Bir uygulama panoyu `include` ile aldığında `connections` panosu şunları gösterir: kaç bağlantının açık olduğu, saniyedeki bayt grafiği ve her bağlantı için bir satır (karşı ucu, ne zamandan beri bağlı olduğu, alınan ve gönderilen baytlar); bkz. [IoServer](../guides/io-server.md#pano).

## Durum

| Durum     | Ne zaman                                                          |
| --------- | ----------------------------------------------------------------- |
| `started` | Sunucu dinliyor.                                                  |
| `stopped` | Durdurulduktan sonra. Soketler yok edilmiş ve sunucu kapanmıştır. |

Sunucu dinleyemezse (örneğin port kullanımdaysa) başlatma başarısız olur ve
hatası bildirilir.

Durdurma bağlı soketleri yok eder, çünkü sunucu aksi halde onları bekler.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken dinlediği `port`
için, nedenini de yazarak izin ister. Yönetici izin verene kadar hiçbir şey
açmaz. Durumu `unhealthy`, mesajı `Waiting for permission: ...` olur;
uygulamanın geri kalanı çalışır. İzin verilince kendiliğinden devam eder.
Reddedilirse ayarları değişene ya da worker yeniden başlayana kadar
`unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir şey sorulmaz.

## Örnek

```ts
import net from 'node:net';
import { App, AppBase } from '@syncbridge/common';
import { TcpServerComponent } from '@syncbridge/builtins';

@App({ displayName: 'Shout' })
export class ShoutApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly listener: TcpServerComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.listener.server.on('connection', (socket: net.Socket) => {
      socket.on('data', data => socket.write(data.toString().toUpperCase()));
    });
  }
}
```

`tls_enabled` açıkken `connection` yerine `secureConnection` olayını
dinleyin.

## Notlar

- Bileşen ayarlarını oluşturulurken okur: `port`, `bindInterface`, TLS
  değerleri ve soket seçenekleri. Hiçbiri anlık uygulanmaz. Bu yüzden
  herhangi bir ayarın değişmesi worker'ı yeniden başlatır.
- `blockedSubnets` Node'a sunucu seçeneği olarak verilmez. Bileşen
  `blockedIps` ve `blockedSubnets`'ten tek bir engelleme listesi kurar.
