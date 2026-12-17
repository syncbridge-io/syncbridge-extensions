---
title: Veritabanı sürücüleri
order: 2
---

# Veritabanı sürücüleri

`SqbClient`, SQB'nin Node.js adaptörü olan her veritabanını destekler.
`dialect` ayarı birini seçer. Her biri, SQB'nin yüklediği bir
sürücü paketiyle çalışır.

| Diyalekt   | Veritabanı           | SQB paketi      | Sürücü                              |
| ---------- | -------------------- | --------------- | ----------------------------------- |
| `postgres` | PostgreSQL           | `@sqb/postgres` | `postgrejs`                         |
| `oracle`   | Oracle               | `@sqb/oracle`   | `oracledb`, native bir addon        |
| `mssql`    | Microsoft SQL Server | `@sqb/mssql`    | `mssql` (tedious)                   |
| `mysql`    | MySQL                | `@sqb/mysql`    | `mysql2`                            |
| `mariadb`  | MariaDB              | `@sqb/mariadb`  | `mariadb`                           |
| `sqlite`   | SQLite               | `@sqb/sqlite`   | Node.js'in yerleşik `node:sqlite`'ı |

Hepsi modülle birlikte kurulur. Bileşen yalnızca seçilen diyalektin SQB
paketini içe aktarır, bunu da istemcisini ilk kez kurarken yapar. Böylece bir
worker tek bir sürücü yükler. `oracledb` Oracle yazılımı olmadan kurulur.

SQB'nin `@sqb/sqljs` adaptörü sunulmaz. Bu, WebAssembly'ye derlenmiş
SQLite'tır. Sunucudaki SQLite'ı `sqlite` karşılar.

## PostgreSQL

`host`, `port` (boşsa sürücünün varsayılanı geçerli olur), `username`,
`password` ve `database` ayarlarını girin. `schema` da sürücüye verilir.

## Oracle

`host`, `port`, `username`, `password` ve `database` ayarlarını girin. Bileşen
bunları `oracledb`'ye bir bağlantı dizesi olarak verir: `host:port/database`.
Yani `database` servis adıdır. Port varsayılan olarak 1521'dir. `host`
`host:port` ve `oracle://user:password@host:port/service` biçimlerini de
kabul eder. Ayarlar boşsa URL'deki kullanıcı ve şifre kullanılır. Bağlandıktan
sonra `schema` oturumun geçerli şeması olarak ayarlanır.

### Thin ve Thick mode

`oracledb` 6 ve sonrası varsayılan olarak Thin mode'da çalışır. Oracle
protokolünü kendisi konuşur ve Oracle istemci kütüphanelerine ihtiyaç duymaz.
Thin mode her Oracle özelliğini desteklemez; `oracledb` belgelerine bakın.

`@sqb/oracle`, Oracle Client kütüphanelerini bulursa Thick mode'a geçer. İçe
aktarıldığında `LD_LIBRARY_PATH` ve `ORA_HOME` ortam değişkenlerinde listelenen
dizinlerde `libclntsh.so` (Linux), `libclntsh.dylib` (macOS) ya da `oci.dll`
(Windows) arar. Kütüphaneyi içeren ilk dizin `oracledb.initOracleClient`'a
verilir. Hiçbirinde yoksa sürücü Thin mode'da kalır.

Thick mode'u kullanmak için:

1. Sunucuya Oracle Instant Client kurun.
2. SyncBridge başlamadan önce, Instant Client dizinini worker sürecinin
   ortamındaki `LD_LIBRARY_PATH`'e ekleyin (ya da `ORA_HOME`'u ayarlayın).
3. Worker'ı yeniden başlatın. Thick mode bir kez, worker Oracle'a ilk kez
   bağlandığında belirlenir. Süreç çalıştığı sürece değişmez.

Thick mode'u yalnızca ortam değişkeni açar: bileşenin bunun için bir ayarı yoktur.

## SQL Server

`host` (boşsa `localhost`), `port` (boşsa 1433), `username`, `password` ve
`database` ayarlarını girin. Bağlantı şifrelenmez ve sunucunun sertifikasına
güvenilir. Bu, güvenilir sertifikası olmayan, şirket içinde kurulu bir SQL
Server'a uygundur. `schema` kullanılmaz: şemayı SQL'de yazın ya da
kullanıcıya varsayılan bir şema verin.

## MySQL ve MariaDB

`host`, `port` (boşsa 3306), `username`, `password` ve `database` ayarlarını
girin. `schema` kullanılmaz: MySQL ve MariaDB'de şema bir veritabanıdır.
Decimal ve büyük tamsayı sütunları JavaScript sayısı olarak döner.

## SQLite

`database` ayarına veritabanı dosyasının yolunu ya da bellekte bir veritabanı
için `:memory:` girin. Göreli bir yol, worker'ın çalışma dizinine göre
çözülür. `host`, `port`, `username`, `password` ve `schema` kullanılmaz. Bir
dosyanın bağlantıları tek bir handle'ı paylaşır, çünkü SQLite'ın kendi havuzu
yoktur.

Sürücü `node:sqlite`'tır. Node.js 22.13 ve sonrasında Node.js'in parçasıdır.
Node.js 22.12'de `--experimental-sqlite` bayrağı gerekir.

## Bağlantıyı denetlemek

Bileşeni başlatın. Başarısız olursa durumu `unhealthy` olur, mesajı
`Database connection failed. <reason>` olur. Neden, sürücünün hatasıdır.
Ardından çalışan SQL'i görmek için `queries` günlük kanalını açın (bkz.
[SqbClient](README.md)).
