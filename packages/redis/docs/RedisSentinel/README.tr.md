# RedisSentinel

`RedisSentinel` (Redis Sentinel İstemcisi), Redis Sentinel üzerinden bir
Redis grubunun master'ına bağlanır. Redis Sentinel ile çalışıyorsa ve master
değişebiliyorsa onu kullanın. Bileşen, adı verilen grubun master'ını
sentinel'lere sorar ve ona bağlanır. Bağlantı koparsa yeniden sorar. Uygulama
komutları bileşenin sunduğu [ioredis](https://www.npmjs.com/package/ioredis)
istemcisinde çalıştırır. Tek bir sunucu için
[RedisStandalone](../RedisStandalone/README.md) kullanın.

İki Redis bileşeninin ortak ayarları, olayları ve iletişim günlüğü soyut bir
temel bileşenden, [Redis](../guides/redis.md) bileşeninden gelir. O tek başına
kullanılmaz.

## Olaylar

| Olay           | Argümanlar | Ne zaman                                                    |
| -------------- | ---------- | ----------------------------------------------------------- |
| `connect`      |            | İstemci hazır olduğunda (master'a bağlandı ve oturum açtı). |
| `disconnect`   | `error?`   | Bağlantı kapandığında; bileşen durduğunda da.               |
| `reconnecting` |            | İstemci yeniden bağlanırken.                                |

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

- Started: istemci hazırdır, sentinel'in bildirdiği master'a bağlıdır.
- Unhealthy: bileşen durmuyorken bağlantı kapanmıştır.
- Başlatma başarısız: ilk bağlantı başarısız olursa `start()` hatayla reject olur.
  İstemcinin bağlantısı kesilir, böylece yeniden denemeyi sürdürmez. Bileşen
  durmuş olarak kalır.
- Stopped: istemci `QUIT` gönderir ve tamamen kapanana kadar bekler. Bileşen yeniden
  başlatılabilir.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken `sentinels`
listesindeki sunucular için, nedenini de yazarak izin ister. Yönetici izin
verene kadar hiçbir şey açmaz. Durumu `unhealthy`, mesajı
`Waiting for permission: ...` olur; uygulamanın geri kalanı çalışır. İzin
verilince kendiliğinden devam eder. Reddedilirse ayarları değişene ya da
worker yeniden başlayana kadar `unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir
şey sorulmaz.

İzin verilince Sentinel'lere grubun ana sunucusunun (master) ve kopyalarının
(replica) yerini sorar, sonra onlar için de izin ister: herhangi biri ana
sunucu olabilir. Sonradan eklenen bir kopya için, bileşen yeniden başlayana
kadar izin istenmez.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { RedisSentinelComponent } from '@syncbridge/redis';

@App({ description: 'Publishes events' })
export class EventsApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly redis: RedisSentinelComponent;

  async publish(channel: string, text: string): Promise<void> {
    await this.redis.client.publish(channel, text);
  }
}
```

## Notlar

- İstemci bir kez, bileşen hazırlanırken, o anki ayarlarla oluşturulur. Sonra
  yapılan bir değişiklik açık istemciye ulaşmaz.
- Boş bırakılan bir ayar istemciye geçirilmez. ioredis kendi varsayılanını
  uygular.
- Şifre ve Kullanıcı adı ayarları master'a gönderilir. Sentinel şifresi ve
  Sentinel kullanıcı adı ise sentinel'lere gönderilir; sentinel'ler kendi
  kimlik bilgilerini isteyebilir.
