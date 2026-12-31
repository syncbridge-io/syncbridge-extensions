# PinggyTcpClient

`PinggyTcpClient` (Pinggy TCP Tünel İstemcisi), bir uygulamanın TCP
servisine [Pinggy](https://pinggy.io) üzerinden internetten erişilmesini
sağlar. Uzaktaki bir cihazın ya da sistemin sunucuya bağlanması
gerekiyorsa ama
sunucunun genel bir adresi yoksa kullanın.

## Nasıl çalışır

1. Bileşen `127.0.0.1` üzerinde bir TCP sunucusu açar. Port, `localPort`
   ayarındaki porttur; ayar boşsa kullanılmayan bir port seçilir.
2. Bu porta Pinggy SDK'sı (`@pinggy/pinggy`) ile bir Pinggy tüneli açar ve
   `tcp://localhost:<port>` adresine yönlendirir. Pinggy tünele bir ya da
   daha fazla genel adres verir. Tünel açılınca bileşenin `peerAddress`
   değeri `tcp://` ve ardından virgülle ayrılmış bu adresler olur.
3. Uzaktaki karşı uç genel adreslerden birine bağlanır. Pinggy bağlantıyı
   yerel sunucuya iletir.
4. Bileşen gelen baytları `data` olayı olarak yayar. Uygulamanın `write()`'a
   verdiğini gönderir.

Bileşen en son bağlantıyı kullanır: yeni bir bağlantı gelince öncekinden
artık okumaz, ona yazmaz. Önceki bağlantılar açık kalır. Adresi almak için
`peerAddress` değerini okuyun ya da bileşenin günlüğünde bulun
(`Tunnel started: ...`).

Bileşen SDK'dan kendi kendine yeniden bağlanmasını ister: 5 saniyede bir,
deneme sayısına sınır olmadan.

## Kimlik doğrulama token'ı

Tünel için bir Pinggy token'ı gerekir. Pinggy panelinde
[managetokens](https://dashboard.pinggy.io/managetokens) altında bir token
oluşturun ve `authToken` ayarına yazın. Token gizli bir bilgidir: kaynak kontrolüne
koymayın, günlüklere yazdırmayın. TCP tünelleri her Pinggy planında yoktur;
gereksinimler Pinggy dokümantasyonunda yazar.

## Ayarları değiştirmek

İki ayar da bileşen çalışırken değiştirilebilir. Bir değişiklik bileşeni
yeniden başlatır ve bileşen yeni bir tünel açar.

## Olaylar

| Olay         | Argümanlar      | Ne zaman                                                                                                                                                                      |
| ------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `connect`    |                 | Tünel açıldığında. `closed` olduktan sonra durumu yeniden `live` olduğunda da                                                                                                 |
| `disconnect` | `error?: Error` | Tünelin durumu `closed` olduğunda. Bileşen durdurulmuyorsa bir hata taşır                                                                                                     |
| `data`       | `data: Buffer`  | Karşı uç bayt gönderdiğinde                                                                                                                                                   |
| `transmit`   | `data`          | `write()` çağrıldığında, baytlar gönderilmeden önce                                                                                                                           |
| `error`      | `error: Error`  | Tünel bir hata bildirdiğinde ya da durum kontrolü başarısız olduğunda. `code` SDK'nın hata numarasıdır; `recoverable`, SDK'nın hatayı kendisi giderip gideremeyeceğini söyler |

Bileşen tünelin durumunu 100 milisaniyede bir sorar. Bu yüzden sonraki bir
`connect` ya da `disconnect`, değişikliğin ardından bu süre içinde gelir.

SDK kurtarılamayan bir hata bildirirse bileşen 1 saniye sonra yeni bir tünel
açar.

## Metotlar

| Metot         | Açıklama                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `write(data)` | Karşı uca bir string ya da bir `Buffer` gönderir. Bağlı bir karşı uç yoksa `Can't write while TCP socket is not connected` hatası fırlatır |
| `connected`   | Özellik: tünel üzerinden bir karşı uç bağlıyken true                                                                                       |
| `peerAddress` | Özellik: `tcp://` ve tünelin adresleri. Tünel açık değilken `undefined`                                                                    |

## İletişim günlüğü

`communication` (`Communication`) kanalı varsayılan olarak kapalıdır ve
kayıtlarını 14 gün saklar. Profilin günlük ayarlarından açılır. Kayıtlarda
`details`, `peerAddress` değeridir.

| Olay         | Yön    | Kayıt                                    |
| ------------ | ------ | ---------------------------------------- |
| `connect`    | `info` | `Connected`                              |
| `disconnect` | `info` | `Disconnected`, varsa nedeniyle birlikte |
| `read`       | `in`   | Karşı ucun gönderdiği baytlar            |
| `write`      | `out`  | `write()`'a verilen baytlar              |

## Durum

- `starting`: yerel sunucu dinliyor, tünel açılıyor. `start()` ilk denemenin
  bitmesini en çok 10 saniye bekler (worker'ın başlatma süresinin yarısı daha
  kısaysa o kadar). Yerel sunucu dinleyemezse (`localPort` kullanımdaysa)
  başlatma `Can't create local listener. <reason>` hatasıyla başarısız olur.
- `started`: tünel açık. Bileşen bir kez `connect` yayar.
- `The tunnel is not open yet` mesajıyla `unhealthy`: Pinggy bu sürede yanıt
  vermedi. Deneme sürer, başarılı olunca bileşen `started` olur.
- `Can't create tunnel. <reason>` mesajıyla `unhealthy`: Pinggy tüneli
  reddetti (örneğin token yanlış) ya da Pinggy'ye ulaşılamıyor. Bileşen
  hatayı günlüğüne yazar ve durdurulana kadar 5 saniyede bir yeniden dener.
  Bir deneme başarılı olunca `started` olur.
- `Tunnel disconnected` mesajıyla `unhealthy`: açık bir tünelin durumu
  `closed` oldu. Durum yeniden `live` olunca bileşen `started` olur.
- `stopped`: önce yerel bağlantı kapanır, sonra tünel durdurulur, en son
  yerel sunucu kapanır.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken `a.pinggy.io`
adresi (port 443) için, nedenini de yazarak izin ister. Yönetici izin verene
kadar hiçbir şey açmaz. Durumu `unhealthy`, mesajı
`Waiting for permission: ...` olur; uygulamanın geri kalanı çalışır. İzin
verilince kendiliğinden devam eder. Reddedilirse ayarları değişene ya da
worker yeniden başlayana kadar `unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir
şey sorulmaz.

İzin verildiği halde tünel açılmıyorsa ardından gelen istek reddedilen
adresi gösterir: ona da izin verin.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { PinggyTcpClientComponent } from '@syncbridge/pinggy';

@App({ displayName: 'Tunnel echo' })
export class TunnelEchoApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly tunnel: PinggyTcpClientComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.tunnel.on('data', (data: Buffer) => {
      if (this.tunnel.connected) this.tunnel.write(data);
    });
    this.tunnel.on('error', err => this.logger?.warn(err.message));
  }
}
```

## Notlar

- Genel adreslerden birini bilen herkes bağlanabilir. Tünel kendi başına
  kimlik doğrulama eklemez: uygulama aldığı veriyi kontrol etmelidir.
