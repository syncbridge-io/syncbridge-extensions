# SqbClient

`SqbClient` bir PostgreSQL, Oracle, SQL Server, MySQL, MariaDB
ya da SQLite veritabanına bir bağlantı havuzu tutar. Uygulamaya da
[SQB](https://github.com/panates/sqb) istemcisini verir. Bir uygulama
ilişkisel bir veritabanını okuyor ya da ona yazıyorsa bunu kullanın. Bileşen
bağlantıyı başlarken ve sonra 5 saniyede bir test eder. Böylece veritabanına
erişilemezse bu, uygulamanın durumunda görünür.

Her veritabanının kendi sürücüsü vardır ve ayarları kendi biçiminde kullanır;
bkz. [Veritabanı sürücüleri](drivers.md).

## Ayarları değiştirmek

Bileşen çalışırken bütün ayarlar değiştirilebilir. Bir değişiklik bileşeni
yeniden başlatır: bileşen istemcisini kapatır ve yeni değerlerle yenisini
kurar.

## Olaylar

Bileşenin kendi olayı yoktur. Döndürdüğü istemci şu olayları yayar:
`execute` (bir sorgu çalışır), `error`, `acquire`, `closing`, `close` ve
`terminate`. Bir uygulama bunları `getClient()` üzerinden dinleyebilir.

## Metotlar

| Metot         | Açıklama                                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `getClient()` | SQB `SqbClient` nesnesini döndürür. Bileşen hazırlanmadan önce çağrılırsa `SqbClient component is not initialized`, bileşen durdurulduktan sonra yeniden başlatılana kadar `SqbClient component is stopped` hatası fırlatır. |

İstemci nesnesi bileşen her başladığında yenilenir. Bu yüzden uygulama
sonucu saklamaz, her kullanımda `getClient()` çağırır. İstemcinin kendi API'si
(`execute`, `acquire`, repository'ler) için SQB belgelerine bakın.

## İletişim günlüğü

Bileşenin bir günlük kanalı vardır: `queries` (`Queries`). Varsayılan olarak
kapalıdır ve kayıtlarını 7 gün tutar. Olayları `execute` ve `error`'dur.

| Olay      | Düzey   | Mesaj                                                           | Alanlar                               |
| --------- | ------- | --------------------------------------------------------------- | ------------------------------------- |
| `execute` | `info`  | SQL metni                                                       | Sorgunun parametresi varsa `params`   |
| `error`   | `error` | Hata mesajı; hata sorguyu taşıyorsa ardından `SQL: <sql>` gelir | Hata parametreleri taşıyorsa `params` |

Parametreler oldukları gibi yazılır. Saklanmaması gereken veri içerebilirler.
Kanalın varsayılan olarak kapalı olmasının nedeni budur. Bileşenin logger'ı
`debug` düzeyindeyse başarısız bir sorgu SQL'i ve parametreleriyle metin
günlüğüne da yazılır.

## Pano

Bileşenin bir panosu vardır: `database` (`SqbClientDashboard`). Bir
bileşenin widget'ları ayrı bir sekme olmaz. Uygulama `include` ile aldıklarını
gösterir, diğerleri hiç yazılmaz.

| Widget                   | Id       | Gösterdiği                                                                                                                                                                                                             |
| ------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Veritabanı               | `link`   | Başta `Not connected`. Bağlantı testi geçince `Connected to <dialect>`. Test başarısız olunca `Database connection failed. <error>` (bir hata). Başlangıçta test edilir; havuz kullanıldıktan sonra da 5 saniyede bir. |
| Sorgular                 | `rate`   | Saniyedeki sorgu sayısı ve bunlardan başarısız olanlar; son 200 saniyenin grafiği.                                                                                                                                     |
| Hatalar                  | `errors` | Worker başladığından beri istemcinin hataları. İlk hatadan itibaren bir uyarı gösterir, son hata yanında görünür.                                                                                                      |
| Kullanımdaki bağlantılar | `inUse`  | Havuzdan alınmış ve henüz geri verilmemiş bağlantılar.                                                                                                                                                                 |

Hız, grafiğin `count()` metoduyla sayılır. Worker'da toplanır ve saniyede bir
nokta olarak yazılır; kaç sorgu çalışırsa çalışsın. SQL'in kendisi
gösterilmez. O, açıksa `queries` günlük kanalındadır.

```ts
@App({ displayName: 'Records' })
export class RecordsApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly db: SqbClientComponent;

  @UseDashboard({ title: 'Database', include: [{ component: 'db' }] })
  declare readonly databaseTab: DashboardBase;
}
```

## Durum

- `starting`: bileşen istemcisini kurar ve bir bağlantı testi yapar.
- `started`: test başarılı oldu.
- Başlarken test başarısız olursa durum `unhealthy` olur. Mesajı
  `Database connection failed. <reason>` olur ve başlatma bu hatayla
  başarısız olur. Ardından SyncBridge bileşeni durdurur.
- Bileşen çalışırken bağlantıyı 5 saniyede bir test eder (her bağlantı
  alımında zamanlayıcı yeniden başlar). Başarısız bir test durumu `unhealthy` yapar.
  Sonraki başarılı test durumu yeniden `started` yapar.
- `stopped`: istemci kapatılmıştır. Kapatma, havuzun boşalmasını bekler.
  Durdurmadan önce alınmış bir istemciyle sonradan yapılan sorgu
  `Pool is closed` hatasıyla düşer; havuz yeniden açılmaz.

## Ağ izni

SyncBridge bir worker'ın ağını yöneticinin verdiği kurallarla
sınırlayabilir. Böyle bir worker'da bu bileşen başlarken veritabanı sunucusu
için, nedenini de yazarak izin ister. Yönetici izin verene kadar hiçbir şey
açmaz. Durumu `unhealthy`, mesajı `Waiting for permission: ...` olur;
uygulamanın geri kalanı çalışır. İzin verilince kendiliğinden devam eder.
Reddedilirse ayarları değişene ya da worker yeniden başlayana kadar
`unhealthy` kalır. Ağ sınırlanmıyorsa hiçbir şey sorulmaz.

Adres, sürücünün yaptığı gibi `host` ve `port` ayarlarından okunur; port
boşsa sürücünün varsayılanı alınır. SQLite için ve PostgreSQL'in Unix soketi
için izin istenmez. Adlandırılmış bir SQL Server örneğinde
(`server\instance`) yalnızca SQL Server Browser (UDP 1434) için izin
istenir: örneğin kendi portu bilinmez, ona elle izin verin.

## Örnek

```ts
import { App, AppBase } from '@syncbridge/common';
import { SqbClientComponent } from '@syncbridge/sqb';

@App({ displayName: 'Orders' })
export class OrdersApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly db: SqbClientComponent;

  async findOrder(id: number) {
    const result = await this.db
      .getClient()
      .execute('select * from orders where id = :id', {
        params: { id },
        objectRows: true,
      });
    return result.rows?.[0];
  }
}
```

## Notlar

- Seçilen diyalektin sürücüsü modül yüklenirken değil, bileşen istemcisini
  ilk kez kurarken yüklenir. Bilinmeyen bir diyalekt başlatmayı
  `Unknown database dialect "<dialect>"` hatasıyla başarısız kılar.
- `applicationName` ayarı SQB'ye bağlantının `name` değeri olarak verilir.
  SQB 6.3.1 adaptörleri onu kullanmaz. Bu yüzden veritabanının oturum
  listesinde görünmez.
