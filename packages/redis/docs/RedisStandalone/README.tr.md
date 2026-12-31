# RedisStandalone

`RedisStandalone` (Redis Tek Sunucu İstemcisi) tek bir Redis sunucusuna
bağlanır. Bir uygulama anahtarlar, kuyruklar, pub/sub ya da stream'ler için
Redis'e ihtiyaç duyuyorsa ve sunucuya doğrudan erişiliyorsa onu kullanın.
Bileşen bağlantıyı yönetir: oturum açma, TLS, yeniden bağlanma ve durum.
Uygulama komutları bileşenin sunduğu
[ioredis](https://www.npmjs.com/package/ioredis) istemcisinde çalıştırır.
Redis'e Sentinel üzerinden erişmek için
[RedisSentinel](../RedisSentinel/README.md) kullanın.

İki Redis bileşeninin ortak ayarları, olayları ve iletişim günlüğü soyut bir
temel bileşenden, [Redis](../guides/redis.md) bileşeninden gelir. O tek başına
kullanılmaz.

## Olaylar

| Olay           | Argümanlar | Ne zaman                                           |
| -------------- | ---------- | -------------------------------------------------- |
| `connect`      |            | İstemci hazır olduğunda (bağlandı ve oturum açtı). |
| `disconnect`   | `error?`   | Bağlantı kapandığında; bileşen durduğunda da.      |
| `reconnecting` |            | İstemci yeniden bağlanırken.                       |

İstemcinin hataları bileşenin logger'ına yazılır. Olay olarak yayılmazlar.

## Metotlar

- `client` ioredis istemcisini döndürür. Komutları onda çalıştırın:
  `await component.client.get('key')`. Bileşen hazırlanmadan önce
  `Not initialized yet.` hatası fırlatır. Durdurup yeniden başlattıktan sonra
  da aynı istemci kullanılır.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. Profilin günlük
ayarlarından açın. Komutları değil, bağlantıyı kaydeder. Her kaydın
`direction` değeri `info` olur.

| Olay           | Mesaj                                             | Ne zaman                     |
| -------------- | ------------------------------------------------- | ---------------------------- |
| `connect`      | `Connected`                                       | İstemci hazır olduğunda.     |
| `disconnect`   | `Disconnected` ya da `Disconnected: <error text>` | Bağlantı kapandığında.       |
| `reconnecting` | `Connecting again`                                | İstemci yeniden bağlanırken. |

## Pano

Bir uygulama panoyu `include` ile aldığında `connection` panosu bağlı olup olmadığını
ve ne sıklıkla yeniden bağlandığını gösterir; bkz.
[Redis](../guides/redis.md#pano).

## Durum

- Started: istemci hazırdır. `start()` bunu bekler.
- Unhealthy: bileşen durmuyorken bağlantı kapanmıştır. İstemci sonra ioredis'in
  yeniden deneme kurallarına göre yeniden bağlanır.
- Başlatma başarısız: ilk bağlantı başarısız olursa `start()` hatayla reject olur.
  İstemcinin bağlantısı kesilir, böylece yeniden denemeyi sürdürmez. Bileşen
  durmuş olarak kalır.
- Stopped: istemci `QUIT` gönderir ve tamamen kapanana kadar bekler. Hâlâ bağlanmaya
  çalışan bir istemcinin bağlantısı kesilir. Bileşen yeniden başlatılabilir.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken `host` ve `port`
için, nedenini de yazarak izin ister. Yönetici izin verene kadar hiçbir şey
açmaz. Durumu `unhealthy`, mesajı `Waiting for permission: ...` olur;
uygulamanın geri kalanı çalışır. İzin verilince kendiliğinden devam eder.
Reddedilirse ayarları değişene ya da worker yeniden başlayana kadar
`unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir şey sorulmaz.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { RedisStandaloneComponent } from '@syncbridge/redis';

@App({ description: 'Caches lookups' })
export class CacheApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly redis: RedisStandaloneComponent;

  async lookup(id: string): Promise<string | null> {
    return this.redis.client.get(`item:${id}`);
  }

  async remember(id: string, value: string): Promise<void> {
    await this.redis.client.set(`item:${id}`, value, 'EX', 300);
  }
}
```

## Notlar

- İstemci bir kez, bileşen hazırlanırken, o anki ayarlarla oluşturulur. Sonra
  yapılan bir değişiklik açık istemciye ulaşmaz.
- Boş bırakılan bir ayar istemciye geçirilmez. ioredis kendi varsayılanını
  uygular.
- Events tipi, IO istemcisi temel bileşeninden kalıtılan `data` ve `transmit`
  olaylarını da bildirir. Bu bileşen onları hiç yaymaz.
