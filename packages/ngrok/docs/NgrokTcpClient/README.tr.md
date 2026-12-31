# NgrokTcpClient

`NgrokTcpClient` (ngrok TCP İstemci Tüneli), bir uygulamanın TCP servisine
[ngrok](https://ngrok.com) üzerinden internetten erişilmesini sağlar. Uzaktaki bir
cihazın ya da sistemin sunucuya bağlanması gerekiyorsa ama sunucunun genel bir
adresi yoksa kullanın.

## Nasıl çalışır

1. Bileşen `127.0.0.1` üzerinde bir TCP sunucusu açar. Port, `localPort`
   ayarındaki porttur; ayar boşsa kullanılmayan bir port seçilir.
2. Bu porta ngrok agent SDK'sı (`@ngrok/ngrok`) ile bir ngrok tüneli açar.
   ngrok tünele genel bir adres verir, örneğin
   `tcp://0.tcp.ngrok.io:12345`. Tünel açılınca bileşenin `peerAddress`
   değeri bu adres olur.
3. Uzaktaki karşı uç genel adrese bağlanır. ngrok agent'ı worker'ın süreci
   içinde çalışır. Yerel sunucuya bağlanır ve baytları iki yönde de taşır.
4. Bileşen gelen baytları `data` olayı olarak yayar. Uygulamanın `write()`'a
   verdiğini gönderir.

Bileşen en son bağlantıyı kullanır: yeni bir bağlantı gelince öncekinden
artık okumaz, ona yazmaz. Adresi almak için `peerAddress` değerini okuyun ya
da bileşenin günlüğünde bulun (`Ngrok tunnel connected: ...`).

## Kimlik doğrulama token'ı

Tünel için bir ngrok hesabı gerekir. ngrok paneline giriş yapın. `Your
Authtoken` sayfasından token'ı kopyalayın ve `authToken` ayarına yazın.
Token gizli bir bilgidir: kaynak kontrolüne koymayın, günlüklere yazdırmayın. TCP
endpoint'leri her ngrok planında yoktur; gereksinimler ngrok
dokümantasyonunda yazar.

## Ayarları değiştirmek

İki ayar da bileşen çalışırken değiştirilebilir. Bir değişiklik bileşeni
yeniden başlatır ve bileşen yeni bir tünel açar.

## Olaylar

| Olay         | Argümanlar      | Ne zaman                                                                  |
| ------------ | --------------- | ------------------------------------------------------------------------- |
| `connect`    |                 | Tünel açıldığında. Kapandıktan sonra her yeniden bağlandığında da         |
| `disconnect` | `error?: Error` | Tünelin durumu `closed` olduğunda. Bileşen durdurulmuyorsa bir hata taşır |
| `data`       | `data: Buffer`  | Karşı uç bayt gönderdiğinde                                               |
| `transmit`   | `data`          | `write()` çağrıldığında, baytlar gönderilmeden önce                       |

## Metotlar

| Metot         | Açıklama                                                                                                                                   |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `write(data)` | Karşı uca bir string ya da bir `Buffer` gönderir. Bağlı bir karşı uç yoksa `Can't write while TCP socket is not connected` hatası fırlatır |
| `connected`   | Özellik: tünel üzerinden bir karşı uç bağlıyken true                                                                                       |
| `peerAddress` | Özellik: tünelin genel adresi. Tünel açık değilken `undefined`                                                                             |

## İletişim günlüğü

`communication` (`Communication`) kanalı varsayılan olarak kapalıdır ve
kayıtlarını 14 gün saklar. Profilin günlük ayarlarından açılır. Kayıtlarda
`details`, tünelin genel adresidir.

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
- `The tunnel is not open yet` mesajıyla `unhealthy`: ngrok bu sürede yanıt
  vermedi. Deneme sürer, başarılı olunca bileşen `started` olur.
- `Can't create Ngrok tunnel. <reason>` mesajıyla `unhealthy`: ngrok tüneli
  reddetti (örneğin token yanlış) ya da ngrok'a ulaşılamıyor. Bileşen hatayı
  günlüğüne yazar ve durdurulana kadar 5 saniyede bir yeniden dener. Bir
  deneme başarılı olunca `started` olur.
- `Ngrok tunnel disconnected` mesajıyla `unhealthy`: açık bir tünelin
  durumu `closed` oldu. Tünelin durumu yeniden `connected` olunca bileşen
  `started` olur.
- `stopped`: önce tünel, sonra yerel sunucu kapanır.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken
`connect.ngrok-agent.com` adresi (port 443) için, nedenini de yazarak izin
ister. Yönetici izin verene kadar hiçbir şey açmaz. Durumu `unhealthy`,
mesajı `Waiting for permission: ...` olur; uygulamanın geri kalanı çalışır.
İzin verilince kendiliğinden devam eder. Reddedilirse ayarları değişene ya
da worker yeniden başlayana kadar `unhealthy` kalır. Ağ sınırlanmıyorsa
hiçbir şey sorulmaz.

Bu adın arkasındaki IP adresleri değişir; kuralda henüz olmayan bir adres
reddedilebilir. İzin verildiği halde tünel açılmıyorsa her adrese TCP 443
için izin verin.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { NgrokTcpClientComponent } from '@syncbridge/ngrok';

@App({ displayName: 'Tunnel echo' })
export class TunnelEchoApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly tunnel: NgrokTcpClientComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.tunnel.on('connect', () =>
      this.logger?.info(`Tunnel is open at ${this.tunnel.peerAddress}`),
    );
    this.tunnel.on('data', (data: Buffer) => {
      if (this.tunnel.connected) this.tunnel.write(data);
    });
  }
}
```

## Notlar

- Genel adresi bilen herkes bağlanabilir. Tünel kendi başına kimlik
  doğrulama eklemez: uygulama aldığı veriyi kontrol etmelidir.
- Yeni bir bağlantı gelince önceki bağlantılar açık kalır. Yalnızca
  onlardan artık okunmaz, onlara yazılmaz.
