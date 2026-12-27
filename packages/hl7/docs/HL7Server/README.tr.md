# HL7Server

`HL7Server` (HL7 Sunucusu) bir TCP portunda MLLP üzerinden HL7 v2
mesajlarını alır ve onaylar. Bir cihaz ya da sistem (monitör, HIS,
laboratuvar sistemi) SyncBridge'e mesaj gönderiyorsa kullanın. Uygulama `use()`
ile işleyiciler ekler; onayları bileşen gönderir.

HL7Client gibi [HL7Endpoint](../HL7Endpoint/README.md) sınıfını genişletir.
Bu türde bir slot tanımlayan uygulama, ikisinden birini alabilir.

## Ayarları değiştirmek

Yalnız `responseTimeout` ve dört protokol ayarı (Kabul onayı, Mesajları
doğrula, Varsayılan karakter seti, Toplu mesaj onayı) anlık uygulanır. Başka
herhangi bir ayar değişince worker yeniden başlar.

Soket grubu TCP sunucu ayarlarından gelir. Bileşen bu grubu ve TLS
ayarlarını,
[TcpServer](https://github.com/syncbridge-io/syncbridge-extensions/tree/main/packages/builtins/docs/TcpServer)
bileşeninin `variablesToNodeOptions()` fonksiyonuyla sunucuya verir. Bu
yüzden çalışırlar: engellenen bir adresten ya da alt ağdan gelen bağlantı
reddedilir. İki engelleme listesi de uygulanır. Bir alt ağın varsayılan
öneki IPv4 için 32, IPv6 için 128'dir.

## Olaylar

`component.on(name, listener)` ile dinleyin. Bir olay `info` verdiğinde bu,
karşı ucun `{ address, port }` bilgisidir; `toString()` adresi verir.

| Olay         | Argümanlar                  | Ne zaman                                                            |
| ------------ | --------------------------- | ------------------------------------------------------------------- |
| `listening`  |                             | Sunucu kendi portunu dinlemeye başladığında.                        |
| `close`      |                             | Sunucu kapandığında.                                                |
| `connection` | `info`, `socket`            | Bir karşı uç bağlandığında.                                         |
| `disconnect` | `info`, `socket`            | Bir karşı ucun bağlantısı kesildiğinde.                             |
| `message`    | `message`, `info`, `socket` | Bir mesaj alındığında. `message` bir `HL7Message` nesnesidir.       |
| `send`       | `message`, `info`, `socket` | Bir karşı uca bir mesaj (bir onay) gönderildiğinde.                 |
| `data`       | `data`, `info`, `socket`    | Ham baytlar alındığında. `data` bir `Buffer`'dır.                   |
| `transmit`   | `data`, `info`, `socket`    | Bir karşı uca ham baytlar yazıldığında. `data` bir `Buffer`'dır.    |
| `error`      | `error`, `info?`, `socket?` | Bir hata olduğunda. Bir karşı uçtan gelen `ECONNRESET` yok sayılır. |

## Metotlar

- `use(handler, priority?)` alınan mesajlar için bir işleyici ekler. İşleyici
  `(req, res) => void | Promise<void>` biçimindedir: `req.message` alınan
  mesaj, `res.message` gönderilecek yanıttır. İşleyici bir hata fırlatırsa
  ya da yanıt zaman aşımını geçerse gönderici olumsuz bir yanıt alır. Bileşen
  bir ayar değişikliğinden sonra yeniden kurulduğunda işleyiciler korunur.
- `beforeResponse(hook)` her yanıtı gönderilmeden önce gören bir hook ekler.
  Hook mesajı yerinde değiştirebilir, yerine gönderilecek başka bir mesaj
  döndürebilir ya da hiçbir şey gönderilmemesi için `null` döndürebilir.
  Hook'lar ayar değişikliklerinde korunur. Bkz.
  [Onay modları](acknowledgement-modes.md).
- `server`, hl7v2-net'in alttaki `HL7Server` nesnesidir. Bileşen başladığında
  ya da ayarları değiştiğinde yenilenir: ona bir referans saklamayın.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır; profilin günlük
ayarlarından açın. Her kayıtta bir `direction`, isteğe bağlı bir `event`,
`data`, `message` ve `details` (`address:port` biçiminde karşı uç) bulunur.

| Yön    | Olay         | Veri            | Ne zaman                                |
| ------ | ------------ | --------------- | --------------------------------------- |
| `info` | `connect`    |                 | Bir karşı uç bağlandığında.             |
| `info` | `disconnect` |                 | Bir karşı ucun bağlantısı kesildiğinde. |
| `in`   |              | Alınan baytlar  | Bir karşı uçtan veri geldiğinde.        |
| `out`  |              | Yazılan baytlar | Bir karşı uca veri yazıldığında.        |

## Pano

Bir uygulama panoyu `include` ile aldığında `messages` panosu şunları gösterir: saniyedeki
mesaj sayısı, hatalar, alınan mesaj türleri ve onaylarıyla birlikte son
mesajlar. Bkz. [HL7Endpoint](../HL7Endpoint/README.md#pano).

## Durum

- Started: sunucu dinliyordur.
- Unhealthy: sunucu dinlemiyorken bir sunucu hatası oldu (örneğin port
  kullanımda). Bileşen ayrıca `error` olayını yayar. Porta bind edilemezse
  bileşenin başlatılması bu hatayla başarısız olur.
- Stopped: sunucu kapalıdır. Çalışan işleyiciler için en fazla 30 saniye
  bekler.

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
import { HL7ServerComponent } from '@syncbridge/hl7';

@App({ description: 'Receives ORU messages' })
export class OruReceiverApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly hl7: HL7ServerComponent;

  protected async _init(): Promise<void> {
    await super._init();

    this.hl7.use(async (req, res) => {
      const controlId = req.message.get('MSH-10');
      await this.store(controlId, req.message.toString());
      res.message = req.message.createAck();
    });

    this.hl7.on('error', err => this.emit('error', err));
  }

  private async store(id: unknown, text: string): Promise<void> {
    // Write to a database, a queue, ...
  }
}
```

## Notlar

- Sunucu, bileşen başlayınca oluşturulur. Bileşen ilk hazırlanırken de bir
  kez oluşturulur; böylece `use()` ve `beforeResponse()` ekleyecek bir
  sunucu bulur. Bileşen çalışırken anlık uygulanan bir ayar değişirse bileşen yerinde,
  yeni bir sunucuyla yeniden başlar ve açık bağlantılar kapanır. `use()` ile
  eklenen işleyiciler ve `beforeResponse()` ile eklenen hook'lar korunur.
- Bileşenin `send()` metodu yoktur: bir HL7 sunucusu mesajları yanıtlar,
  mesaj başlatmaz.
