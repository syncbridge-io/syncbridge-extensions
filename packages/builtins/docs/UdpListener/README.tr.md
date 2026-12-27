# UdpListener

`UdpListener` (UDP Dinleyicisi) bir UDP portuna bind edilir ve oraya gelen
her datagramı yayar. Broadcast'i açabilir ve multicast gruplarına
katılabilir. Kendini duyuran ya da bir porta ölçüm gönderen cihazlar için
kullanın. Örnek: keşif broadcast'leri ve multicast yayınları. Sabit bir
hedefe göndermek için [`UdpClient`](../UdpClient/README.md) kullanın.

`@syncbridge/builtins` paketinin
[`IoClient`](../guides/io-client.md)
sınıfını genişletir. Sınıfı `UdpListenerComponent`, protokolü `udp`.

## Ayarları değiştirmek

Herhangi bir ayar değişince bileşen yeniden başlar.

## Olaylar

| Olay        | Argümanlar                     | Ne zaman                                                                           |
| ----------- | ------------------------------ | ---------------------------------------------------------------------------------- |
| `listening` | `port: number`                 | Soket bind edildiğinde.                                                            |
| `data`      | `data: Buffer, info`           | Bir datagram geldiğinde. `info` içinde `address`, `port`, `family`, `size` var.    |
| `datagram`  | `datagram: Datagram`           | Aynı datagram, Paket Yakalama'nın yakaladığı bir datagramı bildirdiği biçimde.     |
| `transmit`  | `data: string \| Buffer, info` | `write()` bir datagram gönderdiğinde. `info` içinde `address`, `port`, `size` var. |
| `error`     | `error: Error`                 | Soket bir hata bildirdiğinde, örneğin bind başarısız olduğunda.                    |

`data` ve `transmit` olaylarının `info` nesnesinde `address:port` döndüren
bir `toString()` vardır.

`Datagram` (`@syncbridge/builtins` paketinden) şu yapıdadır: `{ time, srcIp,
srcPort, dstIp, dstPort, payload }`. Bunu alan bir bileşen UDP Dinleyicisi
ile de Paket Yakalama ile de çalışır. Node bir datagramın hedefini
bildirmez. Bu yüzden `dstIp`, dinleyicinin bind edildiği adrestir. Dinleyici
her arayüzü dinliyorsa `0.0.0.0` olur.

Soket bir hata bildirdiğinde bileşen ayrıca `error` yayar. Örnekler:
başarısız bir bind (`EADDRINUSE`) ya da bir multicast grubuna katılamamak.
`connect` ya da `disconnect` hiç yaymaz.

`127.0.0.1` dahil her adresten gelen datagramlar `data` olarak yayılır.

## Metotlar

### `write(data: string | Buffer, port?: number, host?: string): void`

Dinleyen soketten bir datagram gönderir. Örneğin bir `data` olayının
göndericisine yanıt verir. `host` zorunludur: verilmezse metot
`You must provide the "host" argument to send a message over UDP socket`
hatası fırlatır. `port` verilmezse `port` ayarı kullanılır. Gönderme
çağrısından sonra `transmit` yayar.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. `connect`, `disconnect`,
`read` ve `write` olaylarını alır.

| Ne zaman           | `direction` | `event` | `data` | `details`                     |
| ------------------ | ----------- | ------- | ------ | ----------------------------- |
| datagram gelir     | `in`        | `read`  | veri   | göndericinin `address:port`'u |
| `write()` gönderir | `out`       | `write` | veri   | hedefin `address:port`'u      |

Bileşen `connect` ya da `disconnect` kaydı yazmaz.

## Pano

Bir uygulama panoyu `include` ile aldığında `connection` panosu şunları gösterir:
soket bind edilince `Listening on port <port>`, alınan ve gönderilen
baytlar ve saniyedeki baytların grafiği; bkz.
[IoClient](../guides/io-client.md#pano).

## Durum

| Durum       | Ne zaman                                         |
| ----------- | ------------------------------------------------ |
| `started`   | Soket bind edilip hazırlandıktan sonra.          |
| `unhealthy` | Soket bir hata bildirdi; mesaj hatanın metnidir. |
| `stopped`   | Durdurulduktan sonra. Soket kapanmıştır.         |

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken dinlediği `port`
(UDP) için, nedenini de yazarak izin ister. Yönetici izin verene kadar
hiçbir şey açmaz. Durumu `unhealthy`, mesajı `Waiting for permission: ...`
olur; uygulamanın geri kalanı çalışır. İzin verilince kendiliğinden devam
eder. Reddedilirse ayarları değişene ya da worker yeniden başlayana kadar
`unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir şey sorulmaz.

`write()` ile gönderilen adresler için izin istemez: bunlar için uygulama
`requestNetwork()` ile kendisi izin ister.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { UdpListenerComponent } from '@syncbridge/builtins';

@App({ displayName: 'Beacon Reader' })
export class BeaconReaderApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly beacons: UdpListenerComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.beacons.on('data', (data, info) => {
      console.log(`beacon from ${info.address}:${info.port}`, data.toString());
      this.beacons.write('ACK', info.port, info.address);
    });
  }
}
```

## Notlar

- Bileşen, soket bind edilince multicast gruplarına katılır ve broadcast'i
  ayarlar.
- Sokette bir hata, örneğin başarısız bir bind, günlüğe yazılır, `error` olarak
  yayılır ve bileşeni `unhealthy` yapar. Bir multicast grubuna
  katılamamak ya da broadcast'i açamamak da aynı biçimde bildirilir.
