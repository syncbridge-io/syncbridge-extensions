# HL7Client

`HL7Client` (HL7 İstemcisi) MLLP üzerinden bir HL7 v2 sunucusuna bağlanır.
Sunucuya mesaj gönderir ve sunucunun gönderdiği mesajları alır. SyncBridge'in bir HIS'e, bir laboratuvar sistemine ya da bir cihaza mesaj göndermesi
gerektiğinde kullanın. Bağlantı, bileşen başlayınca açılır. Bağlantı koparsa
yeniden açılır.

HL7Server gibi [HL7Endpoint](../HL7Endpoint/README.md) sınıfını genişletir.
Bu türde bir slot tanımlayan uygulama, ikisinden birini alabilir.

## Olaylar

`component.on(name, listener)` ile dinleyin. `info`, sunucunun
`{ address, port }` bilgisidir; `toString()` `address:port` verir.

| Olay       | Argümanlar        | Ne zaman                                                                                                  |
| ---------- | ----------------- | --------------------------------------------------------------------------------------------------------- |
| `connect`  | `info`            | Bağlantı açıldığında.                                                                                     |
| `ready`    | `info`            | Alttaki istemci hazır olduğunu bildirdiğinde.                                                             |
| `close`    | `info`            | Bağlantı kapandığında.                                                                                    |
| `message`  | `message`, `info` | Bir mesaj alındığında. `message` bir `HL7Message` nesnesidir.                                             |
| `send`     | `message`, `info` | Bir mesaj gönderildiğinde.                                                                                |
| `data`     | `data`, `info`    | Ham baytlar alındığında.                                                                                  |
| `transmit` | `data`, `info`    | Ham baytlar yazıldığında. `data` bir `Buffer`'dır. İletişim günlüğü bunları `out` kayıtları olarak yazar. |
| `error`    | `error`, `info`   | Bir hata olduğunda. Reddedilen bir bağlantının mesajı `Connection refused to host:port` olur.             |

## Metotlar

- `client`, hl7v2-net'in alttaki `Hl7Client` nesnesidir. Mesajları onunla
  gönderin: `client.sendMessage(message)` beklemeden gönderir.
  `client.sendMessageWaitAck(message)` ise onayı bekler ve onayla resolve olur.
  Bileşen her başladığında ya da ayarları değiştiğinde `client` yenilenir.
  Gerektiğinde `component.client` değerini okuyun, onu saklamayın.
- `use(handler, priority?)`, sunucunun istemciye gönderdiği mesajlar için bir
  işleyici ekler. İşleyici `(req, res) => void | Promise<void>` biçimindedir.
  Yanıt vermek için `res.message` değerini atayın. İşleyiciler ayar
  değişikliklerinde korunur.
- `beforeResponse(hook)`, her yanıtı gönderilmeden önce gören bir hook ekler.
  Hook yanıtı yerinde değiştirebilir, başka bir mesaj döndürebilir ya da
  hiçbir şey gönderilmemesi için `null` döndürebilir. Hook'lar ayar
  değişikliklerinde korunur.

Gönderme metotlarının hangi hataları fırlattığını hl7v2-net belgelerinde
bulabilirsiniz.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır; profilin günlük
ayarlarından açın. Her kayıtta bir `direction`, isteğe bağlı bir `event`,
`data`, `message` ve `details` (`address:port` biçiminde sunucu) bulunur.

| Yön    | Olay         | Veri            | Ne zaman                    |
| ------ | ------------ | --------------- | --------------------------- |
| `info` | `connect`    |                 | Bağlantı açıldığında.       |
| `info` | `disconnect` |                 | Bağlantı kapandığında.      |
| `in`   |              | Alınan baytlar  | Sunucudan veri geldiğinde.  |
| `out`  |              | Yazılan baytlar | Sunucuya veri yazıldığında. |

## Pano

Bir uygulama panoyu `include` ile aldığında `messages` panosu şunları gösterir: saniyedeki
mesaj sayısı, hatalar, alınan mesaj türleri ve onaylarıyla birlikte son
mesajlar. Bkz. [HL7Endpoint](../HL7Endpoint/README.md#pano).

## Durum

- Starting: `start()` ilk bağlanma denemesini bekler; en fazla Bağlantı zaman
  aşımı kadar (ve en fazla worker'ın başlatma süresinin yarısı kadar).
- Started: bağlantı açıktır.
- Unhealthy: ilk deneme başarısız oldu (reddedildi, zaman aşımı, sunucu
  bulunamadı; nedeni durum mesajındadır) ya da bağlantı koptu. Bileşen Yeniden
  bağlanma ayarlarıyla yeniden bağlanır.
- Stopped: bağlantı kapalıdır. Çalışan işleyiciler için en fazla 30 saniye
  bekler.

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
import { HL7ClientComponent } from '@syncbridge/hl7';
import { HL7Message } from 'hl7v2';

@App({ description: 'Sends lab results to the HIS' })
export class ResultSenderApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly his: HL7ClientComponent;

  async send(text: string): Promise<boolean> {
    const ack = await this.his.client.sendMessageWaitAck(HL7Message.parse(text));
    return ack.get('MSA-1') === 'AA';
  }
}
```

## Notlar

- İstemci, bileşen başlayınca oluşturulur. Bileşen ilk hazırlanırken de bir
  kez oluşturulur; böylece `use()` ve `beforeResponse()` ekleyecek bir
  istemci bulur. Bileşen çalışırken bir ayar değişirse bileşen yerinde, yeni
  bir istemciyle yeniden başlar. İşleyiciler ve hook'lar korunur.
- TLS ile de `bindInterface` yerel adres olarak uygulanır, TLS olmadan olduğu gibi; yeniden bağlanma stratejisi de varsayılan olarak
  `exponential` olur.
- **Proxy etkin** ayarı açıksa her bağlantı, yeniden bağlanmalar da dahil, SOCKS proxy
  üzerinden geçer (v4 ya da v5; v5 proxy isterse kullanıcı adı ve parola
  gönderilir). TLS ile önce tünel açılır, TLS el sıkışması onun içinden
  yapılır. El sıkışma, proxy olmadığı zamanki gibi HL7 sunucusunun host'una
  göre doğrulanır. Bağlantı zaman aşımı proxy'yi, tüneli ve el sıkışmayı
  birlikte kapsar.
