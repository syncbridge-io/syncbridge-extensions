# HL7Endpoint

`HL7Endpoint`, [HL7Client](../HL7Client/README.md) ve
[HL7Server](../HL7Server/README.md) bileşenlerinin soyut temel sınıfıdır.
Tek başına kullanılmaz. Karşı taraf bir istemci de olabilir, bir sunucu da.
Bu durumda uygulama bu türde bir bileşen slot'u tanımlar. Kullanıcı da o
slot'ta ikisinden birini seçer.

HL7 konuşan bir cihaz çoğu zaman iki yönde de çalışır: ya SyncBridge'e bağlanır
ya da SyncBridge ona bağlanır. Her bileşen için birer tane, iki isteğe bağlı slot
olsaydı, bir profil ikisini de doldurabilir ya da hiçbirini doldurmayabilirdi.
Temel sınıf türünde tek bir slot ise zorunlu olabilir. Uygulama da mesajları,
slot'u hangi bileşen doldurursa doldursun aynı şekilde işler.

## İkisinde de olanlar

- `use(handler, priority?)` alınan mesajlar için bir işleyici ekler. İşleyici
  `(req, res) => void | Promise<void>` biçimindedir: `req.message` alınan
  mesaj, `res.message` gönderilecek yanıttır. Bileşen bir ayar
  değişikliğinden sonra yeniden kurulduğunda işleyiciler korunur.
- `beforeResponse(hook)` her yanıtı gönderilmeden önce gören bir hook ekler.
  Hook yanıtı yerinde değiştirebilir, başka bir mesaj döndürebilir ya da
  hiçbir şey gönderilmemesi için `null` döndürebilir. Hook'lar ayar
  değişikliklerinde korunur.
- `connected`, bir karşı uç bağlıyken `true` olur: istemci için sunucu,
  sunucu için en az bir cihaz.
- `communication` günlük kanalı; varsayılan olarak kapalıdır.
- `message`, `send`, `data`, `transmit` ve `error` olayları. Argümanları her
  bileşenin kendi argümanlarıdır. Sunucu, son argüman olarak karşı ucun
  `socket` nesnesini ekler.
- HL7 ayarları: Yanıt zaman aşımı, Kabul onayı, Mesajları doğrula,
  Varsayılan karakter seti ve Toplu mesaj onayı.
- Worker'ın sayfasında bir **Mesajlar** sekmesi; bkz. [Pano](#pano).

Uygulamanın kendi mesajını göndermesi ve bağlantı olayları her bileşende
ayrı kalır (HL7Client'ta `client`; HL7Server'da `connection` /
`disconnect`).

## Pano

İki bileşenin de `messages` (`HL7Dashboard`) adlı bir panosu vardır. Pano
`message`, `send` ve `error` olaylarından beslenir. Bir bileşenin widget'ları
kendi başına bir sekme olmaz: uygulama `include` ile aldıklarını gösterir (bkz.
[Bir uygulamada göstermek](#bir-uygulamada-göstermek)), diğerleri hiç
yazılmaz.

| Widget           | Id       | Gösterdiği                                                                                                 |
| ---------------- | -------- | ---------------------------------------------------------------------------------------------------------- |
| Mesajlar         | `rate`   | Saniyede alınan ve gönderilen mesajlar; son 200 saniyenin grafiği.                                         |
| Hatalar          | `errors` | Worker başladığından beri olan hatalar. İlk hatadan itibaren bir uyarı gösterir; son hata yanında görünür. |
| Türe göre alınan | `types`  | Alınan her mesaj türü için bir çubuk (`ORU^R01`, `ADT^A01`).                                               |
| Son mesajlar     | `last`   | Alınan ve gönderilen son 50 mesaj: yön, tür, kontrol no, onayın kodu (MSA-1), karşı uç.                    |

Onay da diğerleri gibi bir mesajdır. Sunucunun yanıtları gönderilen olarak
listelenir: `ACK^R01`, ACK sütununda `AA`, `AE` ya da `AR` ile. Bir
istemcinin aldığı onaylar ise alınan olarak listelenir.

Hız, grafiğin `count()` metoduyla sayılır. Worker'da toplanır ve saniyede
tek bir nokta olarak yazılır. Böylece yoğun bir arayüz, sakin bir arayüzden
daha fazla veri göndermez.

```ts
export class HL7Dashboard extends DashboardBase {
  @Widget.Chart({ title: 'Messages', series: ['received', 'sent'], unit: 'msg/s' })
  declare readonly rate: Widget.Chart;

  @Widget.Bars({ title: 'Received by type' })
  declare readonly types: Widget.Bars;
  // ...
}

// on each message received
this.messages?.rate.count('received');
this.messages?.types.upsert(type, { value: countOfType });
this.messages?.last.append({ direction: 'in', type, controlId, ack, peer });
```

Bir uygulamanın dışında oluşturulan bileşenin panosu yoktur: temel sınıf
`this.messages?.` ile yazar.

### Bir uygulamada göstermek

Uygulama, widget'ları `include` ile kendi panolarından birine alır. Bileşeni
özellik (property) adıyla belirtir. Hepsini alabilir ya da id'si
eşleşenleri alabilir (`*` herhangi bir karakter dizisiyle eşleşir):

```ts
@App({ displayName: 'Lab Interface' })
export class LabInterfaceApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly receiver: HL7ServerComponent;

  // A tab of the server's widgets alone
  @UseDashboard({ title: 'Messages', include: [{ component: 'receiver' }] })
  declare readonly messagesTab: DashboardBase;
}
```

## Örnek

Sonuçlarını SyncBridge'e gönderen ya da SyncBridge'in bağlanmasını bekleyen bir
cihaz için bir uygulama:

```ts
import { App, AppBase } from '@syncbridge/common';
import { HL7EndpointComponent } from '@syncbridge/hl7';

@App({ description: 'Receives the results of an HL7 device' })
export class DeviceResultsApp extends AppBase {
  /* HL7 Client or HL7 Server, whichever the device needs */
  @App.UseComponent({ required: true })
  declare readonly hl7: HL7EndpointComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.hl7.use(async (req, res) => {
      // Store req.message here; a thrown error becomes a negative answer.
      res.message = req.message.createAck();
    });
  }
}
```
