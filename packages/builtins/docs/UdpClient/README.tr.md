# UdpClient

`UdpClient` (UDP İstemcisi) UDP datagramları gönderir ve yanıtları alır.
Ona bir `host` ve bir `port` verirseniz o hedefe gönderir ve yalnız ondan
alır ("bağlı" bir UDP soketi). `port` boş kalırsa `write()`'a verdiğiniz her
host'a ve porta gönderir, her göndericiden alır.

`@syncbridge/builtins` paketinin
[`IoClient`](../guides/io-client.md)
sınıfını genişletir. Sınıfı `UdpClientComponent`, protokolü `udp`. Bir portu
yalnızca dinlemek için [`UdpListener`](../UdpListener/README.md) kullanın.

## Ayarları değiştirmek

Herhangi bir ayar değişince bileşen yeniden başlar: soket kapanır ve yeni
bir soket açılır.

## Olaylar

| Olay        | Argümanlar                     | Ne zaman                                                                           |
| ----------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| `connect`   |                                | Soket `host:port` adresine bağlandığında (yalnız `port` verildiyse).               |
| `listening` | `port: number`                 | Soket bind edildiğinde. `port` yerel porttur.                                      |
| `data`      | `data: Buffer, info`           | Bir datagram geldiğinde. `info` içinde `address`, `port`, `family`, `size` var.    |
| `transmit`  | `data: string \| Buffer, info` | `write()` bir datagram gönderdiğinde. `info` içinde `address`, `port`, `size` var. |
| `error`     | `error: Error`                 | Soket bir hata bildirdiğinde, örneğin bind başarısız olduğunda.                    |

İki olayın `info` nesnesinde de `address:port` döndüren bir `toString()`
vardır.

Soket bir hata bildirdiğinde, örneğin bind başarısız olduğunda
(`EADDRINUSE`), bileşen ayrıca `error` yayar. `disconnect` hiç yaymaz.

`127.0.0.1` dahil her adresten gelen datagramlar `data` olarak yayılır.

## Metotlar

### `write(data: string | Buffer, port?: number, host?: string): void`

Bir datagram gönderir. `host` ve `port` verilmezse ayarlardaki değerler
kullanılır. Host yoksa
`You must provide "host" variable to send message over UDP socket` hatası
fırlatır. Gönderme çağrısından sonra `transmit` yayar.

Soket, bileşen başlarken oluşturulur. `write()`'ı ondan sonra çağırın.

Bir broadcast adresine göndermek için bileşenin `socket` nesnesinde
`socket.setBroadcast(true)` çağırın. Bileşenin `socket` nesnesinde ayrıca
salt okunur bir `isBroadcastEnabled` vardır. Bu değer `setBroadcast`
çağrılarını izler.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. `connect`, `disconnect`,
`read` ve `write` olaylarını alır.

| Ne zaman               | `direction` | `event`   | `message`   | `data` | `details`                     |
| ---------------------- | ----------- | --------- | ----------- | ------ | ----------------------------- |
| `connect` yayıldığında | `info`      | `connect` | `Connected` |        | `host:port`                   |
| datagram gelir         | `in`        | `read`    |             | veri   | göndericinin `address:port`'u |
| `write()` gönderir     | `out`       | `write`   |             | veri   | hedefin `address:port`'u      |

Bileşen `disconnect` kaydı yazmaz.

## Pano

Bir uygulama panoyu `include` ile aldığında `connection` panosu bağlantıyı, alınan
ve gönderilen baytları ve saniyedeki baytların grafiğini gösterir; bkz.
[IoClient](../guides/io-client.md#pano).

## Durum

| Durum       | Ne zaman                                                                                 |
| ----------- | ---------------------------------------------------------------------------------------- |
| `started`   | `port` yoksa: başlar başlamaz. `port` varsa: soket bağlandığında ya da bind edildiğinde. |
| `unhealthy` | Soket bir hata bildirdi; mesaj hatanın metnidir.                                         |
| `stopped`   | Durdurulduktan sonra. Soket kapanmıştır.                                                 |

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken `host` ve `port`
(UDP) için, nedenini de yazarak izin ister. Yönetici izin verene kadar
hiçbir şey açmaz. Durumu `unhealthy`, mesajı `Waiting for permission: ...`
olur; uygulamanın geri kalanı çalışır. İzin verilince kendiliğinden devam
eder. Reddedilirse ayarları değişene ya da worker yeniden başlayana kadar
`unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir şey sorulmaz.

`port` boşsa izin istemez: kime göndereceğini `write()` çağrısından öğrenir.
Bu adresler için uygulama `requestNetwork()` ile kendisi izin ister.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { UdpClientComponent } from '@syncbridge/builtins';

@App({ displayName: 'Discovery' })
export class DiscoveryApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly udp: UdpClientComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.udp.on('data', (data, info) =>
      console.log(`${info.address}: ${data.toString()}`),
    );
    this.udp.on('listening', () => this.udp.write('WHO IS THERE', 9999, '192.168.1.255'));
  }
}
```

## Notlar

- `bindInterface` verilirse soket o arayüzde boş bir yerel porta bind
  edilir. `port` verildiyse ardından `host:port` adresine bağlanır. Yerel
  port, hedefin portu değildir.
- `bindInterface` ve `port` verilmezse soket ilk gönderimde boş bir porta
  bind edilir. Ancak ondan sonra veri alır.
- `host` ve `port` verilirse soket bağlıdır: işletim sistemi ona yalnız o
  adresten gelen datagramları iletir.
- Sokette bir hata, örneğin başarısız bir bind, günlüğe yazılır, `error` olarak
  yayılır ve bileşeni `unhealthy` yapar.
