# KafkaProducer

`KafkaProducer` (Kafka Üreticisi), Kafka topic'lerine mesaj gönderir. Bir uygulamanın bir Kafka kümesine
mesaj yazması gerekiyorsa bu bileşeni kullanın. Uygulama
`send()` çağırır. İstemciyi ve bağlantıyı bileşen yönetir.

## Ayarları değiştirmek

Bileşen çalışırken bütün bağlantı ayarları değişebilir. Bileşen o zaman
istemcisini kapatır ve yenisini oluşturur. Çalışıyorduysa yeniden başlar.
Durdurulmuş bir bileşen durmuş olarak kalır, yeni ayarları bir sonraki
başlangıcında kullanır.

## Olaylar

| Olay         | Argümanlar | Ne zaman                                                        |
| ------------ | ---------- | --------------------------------------------------------------- |
| `connect`    |            | Bir broker'a bağlantı kurulduğunda.                             |
| `disconnect` |            | Bir broker bağlantısı kapandığında.                             |
| `error`      | `error`    | Bileşen başlarken broker'a giden ilk istek başarısız olduğunda. |

## Metotlar

- `send(options)` mesajları gönderir ve `@platformatic/kafka` paketinin
  gönderim sonucuyla resolve olur. `options.messages`,
  `{ topic, key?, value?, partition?, headers? }` nesnelerinden oluşan bir
  dizidir. Anahtarlar ve değerler `Buffer`'dır. Mesajlar gönderilemezse
  istemcinin hatasıyla reject olur. Önce bileşenin durumunu denetlemez.
- `producer`, alttaki `@platformatic/kafka` üreticisidir. Ayarlar değişince
  yenilenir. Gerektiği anda `component.producer` değerini okuyun.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. Profilin günlük
ayarlarından açın.

| Yön    | Olay         | Veri                                                             | Ayrıntılar                | Ne zaman                                                           |
| ------ | ------------ | ---------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------ |
| `out`  |              | Mesajın değeri: bayt ve metin olduğu gibi, diğerleri JSON olarak | `topic[partition]@offset` | `send()` başarılı olduktan sonra, her mesaj için bir kez.          |
| `info` | `connect`    |                                                                  |                           | Bir broker bağlantısı kurulduğunda.                                |
| `info` | `disconnect` |                                                                  |                           | Bir broker bağlantısı kapandığında.                                |
| `info` | `error`      |                                                                  |                           | Bir broker bağlantısı başarısız olduğunda (`Kafka broker failed`). |

Gönderilen bir mesajda ayrıntılar topic'i içerir. Mesaj partition'ı
belirtiyorsa onu da içerir: `orders[0]` ya da `orders`. Gönderilemeyen bir
mesaj yazılmaz.

## Pano

Bileşenin bir panosu vardır: `kafka` (`KafkaDashboard`). Bir bileşenin
widget'ları kendi başına bir sekme olmaz. Bir uygulama `include` ile aldığı
widget'ları gösterir; diğerleri hiç yazılmaz.

| Widget                | Id       | Gösterdiği                                                                                                                                    |
| --------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Broker'lar            | `link`   | Başta `Not connected`; `Connected`; `Disconnected` (uyarı) ya da `Kafka broker failed` (hata).                                                |
| Mesajlar              | `rate`   | Saniyede gönderilen mesaj sayısı; son 200 saniyenin grafiği.                                                                                  |
| Hatalar               | `errors` | Worker başladığından beri gelen `error` olayları ve başarısız `send()` çağrıları. İlkinden itibaren uyarı verir; son hata yanında gösterilir. |
| Topic'e göre mesajlar | `topics` | Her topic için bir çubuk: worker başladığından beri gönderilen mesajlar.                                                                      |

Hız, grafiğin `count()` metoduyla sayılır. Worker'da toplanır ve topic'ler ne
kadar yoğun olursa olsun saniyede bir nokta olarak yazılır. Mesajların
içeriği gösterilmez. İçerikler, açıksa iletişim günlüğündedir.

```ts
@App({ displayName: 'Invoices' })
export class MyApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly producer: KafkaProducerComponent;

  @UseDashboard({ title: 'Kafka', include: [{ component: 'producer' }] })
  declare readonly kafkaTab: DashboardBase;
}
```

## Durum

- Started: bir broker bağlantısı kurulmuştur.
- Unhealthy: bileşen başlarken broker'a giden ilk istek başarısız olur, bir
  broker bağlantısı başarısız olur (`Kafka broker failed`) ya da bileşen
  çalışırken bir bağlantı kopar (`Kafka broker disconnected unexpectedly`).
- Stopped: istemci kapanmıştır. Durdurma sırasında bağlantının kopması
  beklenen bir durumdur. Bileşeni unhealthy yapmaz.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken `brokers`
listesindeki sunucular için, nedenini de yazarak izin ister. Yönetici izin
verene kadar hiçbir şey açmaz. Durumu `unhealthy`, mesajı
`Waiting for permission: ...` olur; uygulamanın geri kalanı çalışır. İzin
verilince kendiliğinden devam eder. Reddedilirse ayarları değişene ya da
worker yeniden başlayana kadar `unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir
şey sorulmaz.

İzin verilince bunlardan kümedeki broker'ları öğrenir, sonra onlar için de
izin ister: mesajlar onların üzerinden geçer. Sonradan eklenen bir broker
için, bileşen yeniden başlayana kadar izin istenmez.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { KafkaProducerComponent } from '@syncbridge/kafka';

@App({ description: 'Publishes orders' })
export class OrderPublisherApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly kafka: KafkaProducerComponent;

  async publish(order: object): Promise<void> {
    await this.kafka.send({
      messages: [
        { topic: 'orders', value: Buffer.from(JSON.stringify(order)) },
      ],
    });
  }
}
```

## Notlar

- Bir ayar değişince istemci kapanır ve yenisi oluşturulur.
