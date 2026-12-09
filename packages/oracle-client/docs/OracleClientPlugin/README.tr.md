# OracleClientPlugin

`OracleClientPlugin` (Oracle Instant Client), bir SyncBridge sunucusuna Oracle
Instant Client kurar ve onu worker'lara verir. Bir uygulama Oracle'a
`@syncbridge/sqb` ile ulaşır. Sürücü bir Oracle 11 veritabanına yalnızca
Thick mode'da bağlanabilir, Thick mode da Instant Client ister. Oracle'ın
lisansı, SyncBridge'in istemciyi kendi imajında ya da paketinde taşımasına
izin vermez. Bu yüzden lisansı burada bir yönetici kabul eder ve eklenti
istemciyi Oracle'dan indirir.

## Nasıl çalışır

1. Eklenti Ayarlar → Eklentiler altında açılır
   (`plugins.oracle-client.enabled`) ve sunucu yeniden başlatılır. Bir
   yönetici eklentinin izinlerini kartında onaylar (bkz.
   [Erişim izinleri](#erişim-izinleri)). O zamana kadar eklentiye hiçbir izin
   verilmez.
2. Eklenti kartında Oracle'ın lisansını sorar. Yanıt, kimin verdiği ve ne
   zaman verdiğiyle birlikte saklanır. Böylece soru her başlangıçta değil, bir
   kez sorulur. Reddedilirse eklenti hiçbir şey kurmaz, worker'lara hiçbir şey
   vermez ve bunu söyler.
3. Kabul edilirse ve kurulu bir istemci yoksa Basic paketini arka planda
   indirir. Sunucu bu sırada başlar. İlerlemeyi kartta gösterir.
4. Gelenin bir Instant Client paketi olduğunu denetler (ayar bir SHA-256
   veriyorsa onu da). Sonra paketi eklentinin veri dizini altında
   `shared/instantclient` içine açar. `shared/`, worker'ların okuyabildiği
   yerdir. Oracle'ın zip'inden kütüphaneleri içeren dizin kurulur. Böylece
   kütüphaneler doğrudan `instantclient` içinde durur.
5. Başlayan her worker için bu dizini `LD_LIBRARY_PATH`'e,
   `instantclient/network/admin` dizinini de `TNS_ADMIN`'e ekler. Zaten
   çalışan bir worker `Yeniden başlatma gerekli` olarak işaretlenir. İstemciyi
   yeniden başladığında alır.
6. Ardından durumu `Instant Client <version>` olur.

Zaten kurulu bir istemci, sonraki başlangıçta Oracle'a hiçbir şey sormadan
worker'lara verilir. Yeter ki ayarların belirttiği sürüm olsun.

## İstemciyi güncellemek

Sürüm ayarı, kurulacak Instant Client'ı seçer. Seçenekler, Oracle'ın hem x64
hem arm64 için sunduğu sürümlerdir:

| Sürüm          | Bağlandığı Oracle Database |
| -------------- | -------------------------- |
| `23.26.4.0.0`  | 19 ve sonrası              |
| `23.9.0.25.07` | 19 ve sonrası              |
| `19.32.0.0.0`  | 11.2 ve sonrası            |

Varsayılan 19'dur. Bir Oracle 11 veritabanına bağlanan son istemci odur.
Eklentinin yeni bir sürümü, Oracle'ın daha yeni sürümlerini listeye ekler.

Güncellemek için sürümü değiştirip sunucuyu yeniden başlatın ya da
`Install now` çalıştırın. Başlangıçta eklenti kurulu istemcinin başka bir
sürüm olduğunu görür. Bu sırada onu worker'lara verir, yenisini indirir ve
eskisinin yerine koyar. Çalışan bir worker yenisini yeniden başladığında alır.
Başarısız bir indirme eski istemciyi bozmadan bırakır. Worker'lar onu
kullanmaya devam eder ve kart nedenini söyler.

## Erişim izinleri

Eklenti, kendi veri dizini dışında nelere eriştiğini bildirir. Bir yönetici
eklentinin kartında onaylayınca SyncBridge bunları ona verir:

- **Worker ortamı**: istemciyi her worker'ın ortamına eklemek için. Bu izin
  olmadan istemci kurulur ama hiçbir worker onu görmez.
- **Ağ**, yalnızca `download.oracle.com` için: Oracle'dan indirmek için.

Başka hiçbir program başlatmaz. Sunucuda libaio olup olmadığını sistemin
kütüphane dizinlerinde (`/lib`, `/usr/lib`, `/usr/local/lib`) görür. SyncBridge bu dizinleri her eklentinin okumasına izin verir. Eklenti yalnızca kendi veri
dizinine yazar.

`@syncbridge/plugin-api` 2.2 ya da daha yenisiyle derlenmiş bir SyncBridge
gerekir. İzin veren ilk sürüm odur.

## Oracle'ın lisansı

Soru, [Oracle'ın Instant Client
lisansına](https://www.oracle.com/downloads/licenses/instant-client-lic.html)
bağlantı verir. Kabul etmeden önce okuyun. Bu sunucunun istemciyi indirmesine
izin veren şey lisansı kabul etmektir. SyncBridge, kimin kabul ettiğinin kaydını
tutar.

Soruyu yeniden yanıtlamak için `Install now` çalıştırın; soruyu yeniden sorar.
Örneğin yeni bir lisans sürümü çıktıysa ya da bir reddi geri almak
istiyorsanız.

## Nereden indirir

Yalnızca Oracle'dan. Eklenti, Oracle'ın kendi adresini `download.oracle.com`
üzerinde Sürüm ayarından ve sunucunun mimarisinden (`x64` ya da `arm64`)
oluşturur. Ağ izni de yalnızca bu adres için verilir. Yöneticiye hiçbir
adres sorulmaz. Oracle indirmelerini taşırsa eklentinin yeni bir sürümü onu
izler. Bu sırada indiremeyen bir sunucu dosyadan kurar.

## Eylemler

| Eylem       | Ne yapar                                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------------------- |
| `install`   | İstemciyi Oracle'dan yeniden indirir; önce Oracle'ın lisansını yeniden sorar                                   |
| `from-file` | Sunucuda zaten bulunan bir zip'i yoluyla kurar; bkz. [Oracle'a ulaşmadan kurmak](installing-without-oracle.md) |
| `remove`    | İstemciyi siler ve worker'ların ortamından geri alır. Worker'lar yeniden başlayana kadar istemciyi tutar       |

Bunları yalnızca ayar izni olan bir yönetici çalıştırır. SyncBridge'in günlüğü
kimin neyi çalıştırdığını gösterir.

## libaio

Instant Client, `libaio.so.1` kütüphanesine bağımlıdır. Bu kütüphane bu eklentiye değil,
sunucuya aittir: SyncBridge'in Docker imajı onu içerir, Linux paketi de ona
bağımlıdır. Bu kütüphanenin olmadığı bir sunucuda eklenti istemciyi kurar. Sonra
worker'lara yükleyemeyecekleri bir istemci vermek yerine `libaio`'nun eksik
olduğunu söyler. `libaio1`'i kurun (Debian, Ubuntu 22.04'e kadar) ve sunucuyu
yeniden başlatın.

### Ubuntu 24.04 ve sonrası

Ubuntu 24.04, `libaio1` yerine `libaio1t64` getirdi. Bu paket kütüphaneyi
yalnızca `libaio.so.1t64` adıyla kurar. Instant Client onu bu adla bulamaz.
Bu yüzden eklenti onu istemcinin kendi dizinine `libaio.so.1` adıyla kopyalar.
Worker'ların kütüphane yolu da oraya işaret eder. Sonra istemciyi worker'lara
verir. Sistemde hiçbir şey değişmez ve root gerekmez. SyncBridge yalnızca 64
bit sunucularda çalışır; bunlarda iki ad aynı kütüphaneyi tutar. İstemci
yeniden kurulduğunda ve sunucunun `libaio`'su değiştiğinde kopya yeniden
yapılır.

Kopyalama başarısız olursa eklenti bunu kartında söyler ve worker'lara hiçbir
şey vermez. Kütüphane için bir kez, Instant Client'ın istediği adla, root
olarak sembolik bağlantı oluşturun:

```bash
# amd64
sudo ln -s libaio.so.1t64 /usr/lib/x86_64-linux-gnu/libaio.so.1
# arm64
sudo ln -s libaio.so.1t64 /usr/lib/aarch64-linux-gnu/libaio.so.1
```

Sonra SyncBridge'i yeniden başlatın. Eklenti sembolik bağlantıyı
bulur ve kopya yerine onu kullanır.

## Neler yapmaz

Eklenti bir worker'ın verisini asla okumaz ya da yazmaz. Hiçbir parçası
tarayıcıda çalışmaz: kartını, sorusunu ve düğmelerini SyncBridge çizer. Zip'i
tarayıcıdan yüklemek henüz mümkün değil. `from-file` sunucudaki bir yolu alır.
