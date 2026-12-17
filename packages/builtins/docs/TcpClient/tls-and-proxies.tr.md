# TLS ve proxy'ler

## TLS

`tls_enabled` ayarını açın ve `tls` ayarını doldurun. Önce bağlantı kurulur,
sonra Node'un `tls.connect()` fonksiyonuyla TLS ile sarılır: `tls`
değerleri ona olduğu gibi verilir.

- `rejectUnauthorized` varsayılan olarak `true`'dur. Sertifikasını güvenilen
  bir CA onaylamıyorsa sunucu reddedilir.
- `ca`, iyi bilinen CA'ların yerleşik listesinin yerine geçer. Sunucu özel
  bir CA kullanıyorsa, sunucunun sertifikasını imzalayan CA'yı buraya koyun.
- `servername` SNI adını belirler. Sertifikasını ada göre seçen bir sunucuya
  IP adresiyle bağlanıyorsanız bunu ayarlayın.
- `key` ve `cert` istemcinin sertifikasıdır. İstemciden sertifika isteyen
  sunucular içindir. `key`, `cert` ve `ca` isteğe bağlıdır.
- `passphrase` şifreli bir `key`'in şifresini çözer.

Bütün değerler PEM metnidir, dosya yolu değildir.

Bileşen `connect` olayını ve `started` durumunu TLS el sıkışması bitince
bildirir. Başarısız bir el sıkışma bağlantı hatası sayılır: bileşen `error`
yayar ve reddedilen bir bağlantıdan sonraki gibi yeniden dener.

## SOCKS proxy

`proxy_enabled` ayarını açın ve `proxy` ayarını doldurun. Bileşen proxy'ye
bağlanır ve ondan `host:port` adresine bağlanmasını ister. `proxyType`
varsayılan olarak `v5`'tir, diğer seçenek `v4`'tür. `username` ve
`password` kimlik doğrulama için proxy'ye verilir.

Proxy ile:

- `bindInterface` ve `connectTimeout` proxy'ye yapılan bağlantıya uygulanır.
- `keepAlive` uygulanmaz.
- TLS açıksa proxy üzerinden, hedefle uçtan uca çalışır.

## Yeniden bağlanma

Bileşen durmadan yeniden dener. Beklemeleri görmek için `reconnecting`
olayını izleyin. `maxDelay` değerini, bir kesintide bir sonraki denemeye kadar en fazla ne
kadar beklemeyi kabul edebileceğinize göre ayarlayın.
