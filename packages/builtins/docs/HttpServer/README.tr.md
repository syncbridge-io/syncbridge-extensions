# HttpServer

`HttpServer` (HTTP Sunucusu) HTTP isteklerini dinler. TLS açıksa HTTPS
isteklerini dinler. Bir Node.js `http.Server` oluşturur (TLS ile
`https.Server`) ve onu uygulamaya `server` olarak verir. İstekleri uygulama
karşılar: bir `request` dinleyicisi ekler ve yanıt verir. Bileşen şunları
üstlenir: dinlemek, keep-alive istemciler bağlıyken durmak, TLS ve her
isteğin ve yanıtın iletişim günlüğüne yazılması.

`@syncbridge/builtins` paketinin
[`IoServer`](../guides/io-server.md)
sınıfını genişletir. Ayarları da [`TcpServer`](../TcpServer/README.md)
ayarlarını genişletir. Sınıfı `HttpServerComponent`.

## Ayarları değiştirmek

[TcpServer](../TcpServer/README.md)'ın bütün ayarları, aynı kurallarla, bunda
da vardır. Bunlara HTTP protokol seçeneklerini (`http`) ekler. Hiçbiri
anlık uygulanmaz: bir değişiklik worker'ı yeniden başlatır.

`http` nesnesi `http.createServer()` / `https.createServer()`
seçenekleriyle birleştirilir. Node.js bunlardan `requestTimeout`,
`headersTimeout`, `keepAliveTimeout`, `keepAliveTimeoutBuffer`,
`maxHeaderSize` ve `connectionsCheckingInterval` değerlerini okur.
`timeout` ve `maxHeadersCount` oluşturma seçeneği değildir, sunucunun
özellikleridir. Bu yüzden bileşen onları sunucuyu oluşturduktan sonra
sunucuya atar.

## Olaylar

Bileşen kendine ait bir olay yaymaz. `data` ya da `transmit` yaymaz.
Node.js sunucusunu dinleyin:

```ts
this.web.server.on('request', (req, res) => { /* ... */ });
```

`error` kalıtımla gelir.

## Metotlar

`write()` hata fırlatır. Onu override etmeyen her `IoServer`'da böyledir:
`"HttpServerComponent" component do not support write operations.` Bir
isteği kendi `res` nesnesi üzerinden yanıtlayın.

## İletişim günlüğü

Bileşen kendi `communication` kanalını tanımlar ve temel sınıfınkinin
yerine geçer. Açıklaması "The requests it is sent and what it answers",
varsayılan olarak kapalıdır, saklama süresi 14 gündür. `request` ve
`response` olaylarını alır.

| Ne zaman         | `direction` | `event`    | `message`                                                                   | `details`      |
| ---------------- | ----------- | ---------- | --------------------------------------------------------------------------- | -------------- |
| bir istek alınır | `in`        | `request`  | `<METHOD> <url>`, örneğin `POST /orders?id=1`                               | `address:port` |
| yanıt tamamlanır | `out`       | `response` | `<status> <METHOD> <url> (<n> ms)`, örneğin `201 POST /orders?id=1 (12 ms)` | `address:port` |

İsteklerin ve yanıtların gövdeleri yazılmaz. Tamamlanmadan iptal edilen bir
yanıtın `response` kaydı olmaz.

## Pano

`connections` panosu [IoServer](../guides/io-server.md#pano)'dan kalıtımla gelir. `HttpServer` bağlantılara değil isteklere hizmet eder, bu yüzden pano boş kalır: bir uygulamanın onu kullanması için bir neden yoktur.

## Durum

| Durum     | Ne zaman                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------- |
| `started` | Sunucu dinliyor.                                                                                      |
| `stopped` | Durdurulduktan sonra. Keep-alive olanlar dahil bütün bağlantılar kapanmıştır (`closeAllConnections`). |

Sunucu dinleyemezse başlatma başarısız olur ve hatası bildirilir.

Sunucu dinlemeye başlayınca bileşen `Http listener started on` ve ardından
URL'yi günlüğe yazar.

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
import { App, AppBase } from '@syncbridge/common';
import { HttpServerComponent } from '@syncbridge/builtins';

@App({ displayName: 'Webhook Receiver' })
export class WebhookApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly web: HttpServerComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.web.server.on('request', (req, res) => {
      const chunks: Buffer[] = [];
      req.on('data', chunk => chunks.push(chunk));
      req.on('end', () => {
        console.log(req.method, req.url, Buffer.concat(chunks).toString());
        res.statusCode = 204;
        res.end();
      });
    });
  }
}
```

## Notlar

- Ayarlar, `TcpServer`'da olduğu gibi, bileşen oluşturulurken okunur.
  Hiçbiri anlık uygulanmaz: herhangi bir ayar değişince worker yeniden
  başlar.
- `TcpServer`'ın `socket` seçenekleri ve engelleme listeleri HTTP
  sunucusunun oluşturma seçeneklerine de konur.
- Başlangıçtaki günlük satırı adresi şemadan sonra
  `<bindInterface or localhost>:<port>` olarak gösterir, örneğin
  `http://localhost:8080`.
