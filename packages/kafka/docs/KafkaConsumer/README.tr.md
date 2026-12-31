# KafkaConsumer

`KafkaConsumer` (Kafka Tüketicisi), bir tüketici grubunun üyesi olarak Kafka
topic'lerinden mesaj okur. Bir uygulamanın Kafka kümesindeki
mesajlara tepki vermesi gerekiyorsa bu bileşeni kullanın. Uygulama `message` olayını dinler. İstemciyi,
akışı ve bağlantıyı bileşen yönetir. Grup ayarlarının nasıl çalıştığı için
[Tüketici grupları](consumer-groups.md) sayfasına bakın.

## Ayarları değiştirmek

Bileşen çalışırken bütün bağlantı ayarları değişebilir. Bileşen o zaman
istemcisini kapatır ve yenisini oluşturur. Çalışıyorduysa yeniden başlar.
Durdurulmuş bir bileşen durmuş olarak kalır, yeni ayarları bir sonraki
başlangıcında kullanır.

## Olaylar

| Olay         | Argümanlar | Ne zaman                                                                                                     |
| ------------ | ---------- | ------------------------------------------------------------------------------------------------------------ |
| `message`    | `message`  | Bir mesaj okunduğunda. Aşağıya bakın.                                                                        |
| `connect`    |            | Bir broker'a bağlantı kurulduğunda.                                                                          |
| `disconnect` |            | Bir broker bağlantısı kapandığında.                                                                          |
| `error`      | `error`    | Akış başlatılamadığında, akış hata verdiğinde ya da bir `message` dinleyicisinin Promise'i reject olduğunda. |

`message`, bir `@platformatic/kafka` mesajıdır: `topic`, `partition`,
`offset`, `key`, `value`, `headers`, `timestamp`. Otomatik commit kapalıysa
`commit()` de içerir. Anahtarlar ve değerler `Buffer`'dır.

## Metotlar

- `consumer`, alttaki `@platformatic/kafka` tüketicisidir. `stream` ise onun
  döndürdüğü mesaj akışıdır. Ayarlar değişince ya da bileşen yeniden
  başlayınca ikisi de yenilenir. Bu yüzden onları gerektiği anda okuyun.

Bileşenin kendine ait metodu yoktur. Uygulama mesajları olaylar üzerinden
okur.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. Profilin günlük
ayarlarından açın.

| Yön    | Olay         | Veri                                                             | Ayrıntılar                | Ne zaman                                                           |
| ------ | ------------ | ---------------------------------------------------------------- | ------------------------- | ------------------------------------------------------------------ |
| `in`   |              | Mesajın değeri: bayt ve metin olduğu gibi, diğerleri JSON olarak | `topic[partition]@offset` | Bir mesaj okunduğunda, `message` yayılmadan önce.                  |
| `info` | `connect`    |                                                                  |                           | Bir broker bağlantısı kurulduğunda.                                |
| `info` | `disconnect` |                                                                  |                           | Bir broker bağlantısı kapandığında.                                |
| `info` | `error`      |                                                                  |                           | Bir broker bağlantısı başarısız olduğunda (`Kafka broker failed`). |

## Pano

Bileşenin bir panosu vardır: `kafka` (`KafkaDashboard`). Bir bileşenin
widget'ları kendi başına bir sekme olmaz. Bir uygulama `include` ile aldığı
widget'ları gösterir; diğerleri hiç yazılmaz.

| Widget                | Id       | Gösterdiği                                                                                                    |
| --------------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| Broker'lar            | `link`   | Başta `Not connected`; `Connected`; `Disconnected` (uyarı) ya da `Kafka broker failed` (hata).                |
| Mesajlar              | `rate`   | Saniyede okunan mesaj sayısı; son 200 saniyenin grafiği.                                                      |
| Hatalar               | `errors` | Worker başladığından beri gelen `error` olayları. İlkinden itibaren uyarı verir; son hata yanında gösterilir. |
| Topic'e göre mesajlar | `topics` | Her topic için bir çubuk: worker başladığından beri okunan mesajlar.                                          |

Hız, grafiğin `count()` metoduyla sayılır. Worker'da toplanır ve topic'ler ne
kadar yoğun olursa olsun saniyede bir nokta olarak yazılır. Mesajların
içeriği gösterilmez. İçerikler, açıksa iletişim günlüğündedir.

```ts
@App({ displayName: 'Orders' })
export class MyApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly consumer: KafkaConsumerComponent;

  @UseDashboard({ title: 'Kafka', include: [{ component: 'consumer' }] })
  declare readonly kafkaTab: DashboardBase;
}
```

## Durum

- Started: bir broker bağlantısı kurulmuştur.
- Unhealthy: akış başlatılamaz, akış hata verir, bir broker bağlantısı
  başarısız olur (`Kafka broker failed`) ya da bileşen çalışırken bir bağlantı
  kopar (`Kafka broker disconnected unexpectedly`).
- Stopped: akış ve istemci kapanmıştır. Durdurma sırasında bağlantının
  kopması beklenen bir durumdur. Bileşeni unhealthy yapmaz.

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
import { KafkaConsumerComponent } from '@syncbridge/kafka';

@App({ description: 'Handles new orders' })
export class OrderHandlerApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly orders: KafkaConsumerComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.orders.on('message', async message => {
      const order = JSON.parse(String(message.value));
      await this.handle(order);
    });
    this.orders.on('error', err => this.emit('error', err));
  }

  private async handle(order: unknown): Promise<void> {
    // ...
  }
}
```

## Notlar

- Bir ayar değişince akış ve istemci kapanır, yeni bir istemci oluşturulur.
  Bileşen çalışıyorduysa okumaya yeniden başlar.
- Okuma, bileşen başlayınca Mod ayarının belirttiği yerden başlar. Hiçbir
  mesajı kaçırmamak için `message` dinleyicisini uygulamanın `_init()`
  metodunda ekleyin.
