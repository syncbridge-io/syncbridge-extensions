# SerialPort

`SerialPort` (Seri Port), sunucuda bir seri portu açar ve porttaki cihazla
bayt alışverişi yapar. Ölçü aletleri, sayaçlar, barkod okuyucular ve RS-232,
RS-485 ya da USB seri adaptör üzerindeki başka cihazlar için kullanın. Port
açılamazsa ya da cihaz çıkarılırsa bileşen, durdurulana kadar giderek artan
bir gecikmeyle yeniden dener.

Port adları ve izinler için [Cihaz kurulumu](device-setup.md) sayfasına
bakın. Bileşeni kullanan bir uygulamayı donanım olmadan test etmek için
[Test](testing.md) sayfasına bakın.

## Ayarları değiştirmek

Bütün ayarlar bileşen çalışırken değiştirilebilir. Bir değişiklik bileşeni
yeniden başlatır: bileşen portu kapatır ve yeni değerlerle yeniden açar.

`port` için port listesini SyncBridge, sunucunun seri portlarından doldurur.
Liste yalnızca bir öneridir: herhangi bir yol yazılabilir. Cihazı henüz
takılmamış bir yol da yazılabilir.

## Olaylar

`component.on(name, handler)` ile dinleyin.

| Olay           | Argümanlar     | Ne zaman                                                                                                                              |
| -------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `connect`      |                | Port açıldığında                                                                                                                      |
| `data`         | `data: Buffer` | Cihaz bayt gönderdiğinde. Parçalar geldiği gibidir: bileşen mesajlara ayırmaz                                                         |
| `transmit`     | `data`         | `write()` çağrıldığında, baytlar gönderilmeden önce                                                                                   |
| `reconnecting` | `n`, `delay`   | Bir deneme başarısız olduğunda. Sonraki deneme `delay` milisaniye sonra yapılır                                                       |
| `disconnect`   | `error?`       | Port kapandığında: bileşen bağlıyken durdurulduysa hatasız, cihaz çıkarıldıysa ya da bağlantısı koptuysa (varsa) hatayla              |
| `reconnect`    |                | Bir ya da daha fazla başarısız denemeden ya da kopan bir bağlantıdan sonra port yeniden açıldığında. `connect`'ten hemen önce yayılır |
| `stop`         |                | Bileşen durdurulduğu için port kapandığında (dinleyicileri `await` edilir)                                                            |
| `error`        | `error: Error` | Port bir hata bildirdiğinde                                                                                                           |

Bir `error` bileşenin günlüğüne da yazılır.

## Metotlar

| Metot         | Açıklama                                                                                                                                                         |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `write(data)` | Bir string ya da bir `Buffer` gönderir. Baytların çıkmasını beklemeden döner. Port açık değilse `Can't write while serial port is not connected` hatası fırlatır |
| `list()`      | Makinedeki seri portları, `serialport` paketinin `PortInfo[]` türünde döndürür (`path`, `manufacturer`, `serialNumber` vb.)                                      |
| `connected`   | Özellik: port açıkken true                                                                                                                                       |
| `peerAddress` | Özellik: `port` ayarı                                                                                                                                            |

## İletişim günlüğü

`communication` (`Communication`) kanalı varsayılan olarak kapalıdır ve
kayıtlarını 14 gün saklar. Profilin günlük ayarlarından açılır. Kayıtlarda
`details`, portun yoludur.

| Olay         | Yön    | Kayıt                                                                                                                                                                                                |
| ------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `connect`    | `info` | `Connected`                                                                                                                                                                                          |
| `disconnect` | `info` | `Disconnected`. Cihaz çıkarıldıysa ya da bağlantısı bir hatayla koptuysa `Disconnected: <error text>`. Bileşen bağlıyken durdurulduğunda ve cihaz çıkarıldığında ya da bağlantısı koptuğunda yazılır |
| `read`       | `in`   | Cihazın gönderdiği baytlar, her `data` olayından                                                                                                                                                     |
| `write`      | `out`  | `write()`'a verilen baytlar                                                                                                                                                                          |

Bileşen çalışırken bağlantısı kopan bir cihaz durumda ve metin günlüğünde da
gösterilir.

## Durum

- `started`: bileşen başlatılınca hemen başlar; portu beklemez. Port
  açıldıktan sonra `started` kalır.
- `unhealthy`: port açılamadı ya da bileşen çalışırken kapandı. Durum mesajı
  hatanın mesajıdır ya da `Disconnected`. Bileşen, Yeniden bağlanma
  seçenekleri altında ayarlanan gecikmeyle denemeye devam eder. Bir deneme
  başarılı olur olmaz yeniden `started` olur.
- `stopped`: port kapalıdır ve başka deneme yapılmaz.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { SerialClientComponent } from '@syncbridge/serialport';

@App({ displayName: 'Scale reader' })
export class ScaleReaderApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly scale: SerialClientComponent;

  readonly weights: number[] = [];
  #buffer = '';

  protected async _init(): Promise<void> {
    await super._init();
    this.scale.on('data', (chunk: Buffer) => {
      // The device ends each reading with a line feed
      this.#buffer += chunk.toString('ascii');
      let i: number;
      while ((i = this.#buffer.indexOf('\n')) >= 0) {
        this.weights.push(parseFloat(this.#buffer.slice(0, i)));
        this.#buffer = this.#buffer.slice(i + 1);
      }
    });
  }

  tare() {
    this.scale.write('T\r\n');
  }
}
```

## Notlar

- Bileşen akışı mesajlara ayırmaz. Frame'lere ihtiyacı olan bir uygulama
  `data` parçalarını kendisi toplar.
- Bir portu aynı anda yalnızca bir bileşen açık tutabilir.
