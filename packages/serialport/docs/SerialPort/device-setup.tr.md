---
title: Cihaz kurulumu
order: 2
---

# Cihaz kurulumu

## Port adları

`port` ayarı, işletim sisteminin porta verdiği yolu alır.

| Sistem  | Adlar                                                                                              |
| ------- | -------------------------------------------------------------------------------------------------- |
| Linux   | `/dev/ttyS0` (dahili), `/dev/ttyUSB0` (çoğu USB adaptör), `/dev/ttyACM0` (CDC sınıfı USB cihazlar) |
| macOS   | `/dev/tty.usbserial-XXXX`, `/dev/tty.usbmodemXXXX`                                                 |
| Windows | `COM1`, `COM2`, ...                                                                                |

Numaralar cihazların takılma sırasına bağlıdır. Bu yüzden bir USB adaptör
yeniden başlatmadan sonra farklı bir ad alabilir. Linux'ta
`/dev/serial/by-id/` ve `/dev/serial/by-path/` altındaki sembolik
bağlantılar
değişmez; `port` değeri olarak bunlar kullanılabilir.

Ayar formu, sunucudaki portları önerir. Bileşen aynı bilgi için `list()`
çağırır, böylece bir uygulama da bu bilgiyi gösterebilir.

## Hat ayarları

`baudRate`, `dataBits`, `stopBits` ve `parity` cihazla uyuşmalıdır. Yaygın
cihazlar 9600 baud, 8 veri biti, 1 durdurma biti ve eşliksiz (9600 8N1)
kullanır; varsayılanlar da bunlardır. Cihazın kılavuzuna bakın. Akış
kontrolü varsayılan olarak kapalıdır. Yalnızca cihaz gerektiriyorsa donanım
akış kontrolü için `rtscts`'i, yazılım akış kontrolü için `xon`/`xoff`'u
açın.

## Linux'ta izinler

Bileşen `serial-ports` worker iznini bildirir. Her worker kendine ait bir
kullanıcıyla çalışır ve SyncBridge ona seri portlara erişim verir. Bu yüzden bir
worker için sunucuda `dialout` ayarı gerekmez.

Uygulamayı bunun yerine elle node ile çalıştırırsanız seri cihazlar
`dialout` grubuna aittir (Arch'ta ve bazı başka dağıtımlarda `uucp`).
node'u çalıştıran kullanıcı bu grupta olmalıdır:

```bash
sudo usermod -aG dialout <user>
```

Değişikliğin geçerli olması için kullanıcının yeniden oturum açması ya da
sürecin yeniden başlatılması gerekir. Bu yapılmazsa port açılırken bir izin hatası (`EACCES`)
alınır. Bileşen `unhealthy` kalır ve yeniden denemeye devam eder.

Bir container'da cihazı içeri verin (`--device /dev/ttyUSB0`) ve
container'daki kullanıcının onu okuyabildiğinden emin olun.

macOS ve Windows'ta grup ayarı gerekmez.

## Native paket

`serialport` native bir pakettir. Yaygın platformlar için hazır derlenmiş
dosyalarla gelir; bunlar paketle birlikte kurulur. Platforma uyan yoksa npm, paketi
kaynaktan derler. Bunun için bir C++ derleme araç zinciri ve Python gerekir.
Desteklenen platformlar için `serialport` dokümantasyonuna bakın.

## Port açılmadığında

- Durum mesajı, `serialport` paketinin bildirdiği hatadır. Eksik bir
  dosyadan söz eden mesaj, yolun olmadığı anlamına gelir. İzinden söz eden
  mesaj, kullanıcının portu açmaya yetkisi olmadığı anlamına gelir; yukarıya
  bakın.
- Portu başka bir süreç (bir terminal programı, bir modem yöneticisi) tutuyor
  olabilir.
- Sonradan takılan bir cihazı bileşen yeniden denemeleriyle yakalar.
  `reconnect.initialDelay` ve `reconnect.maxDelay` değerlerini cihazın geri
  gelme süresine göre ayarlayın.
