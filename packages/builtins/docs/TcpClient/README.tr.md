# TcpClient

`TcpClient` (TCP İstemcisi) bir sunucuya TCP bağlantısı açar ve bağlantıyı
açık tutar. Bağlantı kurulamazsa ya da koparsa, giderek artan bir
beklemeden sonra yeniden bağlanır. Bunu bileşen durdurulana kadar sürdürür.
Bağlantıyı TLS ile sarabilir ve sunucuya bir SOCKS proxy üzerinden
ulaşabilir. Uygulamanızın kendilerine bağlanmasını bekleyen cihazlar ve
servisler için kullanın.

`@syncbridge/builtins` paketinin [`IoClient`](../guides/io-client.md)
sınıfını genişletir.

Sınıfı `TcpClientComponent`. Protokolü `tcp`.

## Ayarları değiştirmek

Her ayar worker çalışırken değişebilir. Bir değişiklik bağlantıyı yeniden
başlatır: bileşen durur, yeni değerlerle yeni bir istemci kurar ve yeniden
başlar. Bu başarısız olursa durumu `unhealthy` olur ve mesajı hata metnidir.

`host` boşsa bileşen `127.0.0.1` kullanır. `port` boşsa `0` kullanır.

Her yeniden bağlanma denemesinin beklemesi `initialDelay` değerinden
başlar. Stratejiye göre artar (her seferinde iki katına çıkarak ya da
Fibonacci dizisiyle) ve `maxDelay` değerinde artmayı bırakır. Başarılı bir
bağlantı beklemeyi sıfırlar. Deneme sayısının sınırı yoktur. TLS değerleri
PEM metnidir ve Node'un `tls.connect()` fonksiyonuna verilir; bkz.
[TLS ve proxy'ler](tls-and-proxies.md).

## Olaylar

| Olay           | Argümanlar                     | Ne zaman                                                                                                    |
| -------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `connect`      |                                | Bağlantı kurulduğunda (TLS açıksa el sıkışmadan sonra), durum `started` olduktan sonra.                     |
| `disconnect`   | `error?: Error`                | Bağlantı bittiğinde. Bağlantı koptuysa `error` doludur, durdurulduysa boştur.                               |
| `reconnecting` | `n: number, delay: number`     | Bir denemeden hemen önce: `n` denemeleri 0'dan sayar, `delay` az önce geçen bekleme süresidir (milisaniye). |
| `data`         | `data: Buffer, peer`           | Veri geldiğinde. `peer` şu yapıdadır: `{ address, port }`. Yapılandırılan sunucu adresi ve uzak port.       |
| `transmit`     | `data: string \| Buffer, peer` | `write()` veri göndermek üzereyken.                                                                         |
| `error`        | `error: Error`                 | Bir bağlanma denemesi başarısız olduğunda ya da soket bir hata bildirdiğinde.                               |

Bağlantı koptuğunda `disconnect` hatayı taşır. Hata ayrıca günlüğe yazılır ve
durum mesajı olur.

Reddedilen bir bağlantının mesajı `Connection refused to <address>:<port>`
olur. Kopan bir bağlantının mesajı `TCP socket connection lost: ...` olur.
Durdurma sırasındaki hatalar için `error` olayı yayılmaz.

## Metotlar

### `write(data: string | Buffer): void`

Soket üzerinden veri gönderir. Önce `transmit` yayar. Bağlantı kurulu
değilse `Can't write while TCP socket is not connected` hatası fırlatır.
Hatayı yakalayın ya da `connected` değerine bakın.

### `connected: boolean`

Bir getter. Bir soket açık olduğu sürece `true`.

### `peerAddress: string`

Bir getter. Ayarlardaki `host:port` (boşsa `127.0.0.1` ve `0`).

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. Onu profilin günlük
ayarlarında açın. Kanal `connect`, `disconnect`, `read` ve `write`
olaylarını alır.

| Ne zaman           | `direction` | `event`      | `message`                                                       | `data` | `details`                |
| ------------------ | ----------- | ------------ | --------------------------------------------------------------- | ------ | ------------------------ |
| bağlantı kurulur   | `info`      | `connect`    | `Connected`                                                     |        | `host:port` (ayarlardan) |
| bağlantı biter     | `info`      | `disconnect` | Durdurulduysa `Disconnected`, koptuysa `Disconnected: <reason>` |        | `host:port`              |
| veri gelir         | `in`        | `read`       |                                                                 | veri   | `host:remotePort`        |
| `write()` çağrılır | `out`       | `write`      |                                                                 | veri   | `host:remotePort`        |

Bir `disconnect` kaydındaki neden, olayın taşıdığı hatanın mesajıdır.

## Pano

Bir uygulama panoyu `include` ile aldığında `connection` panosu şunları gösterir: `host:port` bağlantısı, alınan ve gönderilen baytlar ve saniyedeki bayt grafiği; bkz. [IoClient](../guides/io-client.md#pano).

## Durum

| Durum       | Ne zaman                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------- |
| `starting`  | Bileşen başlıyor.                                                                           |
| `unhealthy` | Başlatmanın hemen ardından, ilk bağlantıya kadar. Bağlantı koptuktan sonra, mesajı hatadır. |
| `started`   | Bir soket bağlandı. Her başarılı yeniden bağlanmadan sonra yine `started` olur.             |
| `stopped`   | Durdurulduktan sonra. Soket yok edilir ve denemeler biter.                                  |

Başlatma bağlantıyı beklemez: hemen döner. Bileşen bağlanırken ya da
yeniden denerken `unhealthy` durumundadır. Bağlantıya ihtiyacı olan bir
uygulama `connect` ya da `status-change` olayını bekler.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken `host` ve `port`
için, proxy'si varsa proxy'nin adresi için, nedenini de yazarak izin ister.
Yönetici izin verene kadar hiçbir şey açmaz. Durumu `unhealthy`, mesajı
`Waiting for permission: ...` olur; uygulamanın geri kalanı çalışır. İzin
verilince kendiliğinden devam eder. Reddedilirse ayarları değişene ya da
worker yeniden başlayana kadar `unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir
şey sorulmaz.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { TcpClientComponent } from '@syncbridge/builtins';

@App({ displayName: 'Analyzer Reader' })
export class AnalyzerReaderApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly analyzer: TcpClientComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.analyzer.on('connect', () => this.analyzer.write('HELLO\r\n'));
    this.analyzer.on('data', data => {
      // data is a Buffer; a chunk is not always a whole message
      console.log(data.toString());
    });
    this.analyzer.on('reconnecting', (n, delay) =>
      console.log(`retry ${n + 1} after ${delay} ms`),
    );
  }
}
```

TCP bir akıştır: bir `data` olayı bir parça taşır. Bu parça bir mesajın bir
kısmı olabilir ya da birkaç mesaj içerebilir. Akışı uygulamanızda
mesajlara ayırın.

## Notlar

- Bir `reconnect` değişikliği, bileşenin her ayar değişikliği gibi,
  bağlantıyı yeniden başlatır.
- `connect` ve `started` durumu, TCP bağlantısı (ve proxy el sıkışması)
  kurulunca ayarlanır. TLS açıksa TLS el sıkışmasını da
  beklerler. Başarısız bir
  el sıkışma bağlantı hatası sayılır: bileşen `error` yayar ve yeniden
  dener.
- Denemeler kendiliğinden durmaz. Bileşen durdurulunca onları durdurur.
- Proxy ile `keepAlive` sokete uygulanmaz. `bindInterface` ve
  `connectTimeout` uygulanır.
- İstemcinin kendi varsayılan stratejisi `fibonacci`'dir. Ayarın
  varsayılanı `exponential`'dır.
