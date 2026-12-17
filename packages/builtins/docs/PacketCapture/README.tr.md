# PacketCapture

`PacketCapture` (Paket Yakalama) bir ağ arayüzünün frame'lerini okur.
Örneğin diğer portların trafiğini yansıtan bir switch portunu dinler. Her
frame'i yakalandığı gibi bildirir. Bir frame UDP datagramı taşıyorsa onu da
ayrıca bildirir. Başka bir cihazla konuşan cihazları, araya girmeden
dinlemek için kullanın. Örnek: merkezi istasyona veri gönderen hasta
monitörleri.

Worker hiçbir ayrıcalık taşımaz. Yakalamayı SyncBridge `tcpdump` ile yapar:
ayarlardaki arayüzü, ayarlardaki filtreyle yakalar, akışı worker'a verir. Bileşen bu
akışı düz JavaScript ile okur, native kod kullanmaz.

`@syncbridge/builtins` paketinin [`IoClient`](../guides/io-client.md)
sınıfını genişletir. Sınıfı `PacketCaptureComponent`, protokolü `pcap`.
`network:capture` worker iznini bildirir.

## Ayarlar

| Ayar              | Örnek            | Anlamı                                                                                                       |
| ----------------- | ---------------- | ------------------------------------------------------------------------------------------------------------ |
| Arayüz            | `enp4s0f1`       | Yakalanacak arayüz, sunucunun arayüzleri arasından seçilir. `any` arayüzü seçilemez.                         |
| Filtre            | `udp port 24000` | `tcpdump`'ın kabul ettiği biçimde bir BPF filtresi. Boşsa her frame yakalanır.                               |
| Promiscuous       | açık             | Başka makinelere giden frame'ler de yakalanır; mirror port onları da taşır. Kapalı: yalnız kendi frame'leri. |
| Snapshot uzunluğu | `65535`          | Her frame'den saklanan bayt. Daha uzun bir frame kesilir ve taşıdığı datagram kaybolur.                      |

Herhangi bir ayar değişince bileşen yeniden başlar.

## Onay

Worker'ın yapılandırmasında görünen bir Paket Yakalama onay gerektirmez.
Onu orada seçmek onay yerine geçer. Bu, kendi eklediğiniz bir bileşen de
olabilir, uygulamanın tanımladığı bir slot da. Bileşen başlar başlamaz
ayarlarındaki arayüzü, ayarlarındaki filtreyle yakalar; ayarlar değişince
de yeni ayarlarla yeniden yakalar. Bileşenin ve üstündeki her bileşenin açık olması gerekir.

Bazı yakalamaları kod ister ve yapılandırmada onları gösteren bir Paket
Yakalama yoktur. Böyle bir yakalama, bir yöneticinin arayüzünü ve filtresini
worker'ın sayfasında onaylamasını bekler. SyncBridge 1.33.0'dan eski sürümlerde her yakalama
böyle bekler. Onay gelene kadar bileşen `unhealthy` durumundadır. Mesajı
`Waiting for an admin to approve capturing <interface> (<filter>)` olur.
Bileşen 10 saniyede bir yeniden sorar. Onay gelince kendiliğinden başlar.

Sunucuda `tcpdump` ve yakalama yetkileri gerekir. SyncBridge'in Linux paketi
ikisini de içerir. Docker'da container'a `cap_add: [NET_RAW, NET_ADMIN]`
gerekir; SyncBridge'in kurulum kılavuzuna bakın.

## Olaylar

| Olay         | Argümanlar           | Ne zaman                                                                    |
| ------------ | -------------------- | --------------------------------------------------------------------------- |
| `frame`      | `frame: Frame`       | Bir frame yakalandığında.                                                   |
| `datagram`   | `datagram: Datagram` | Yakalanan bir frame bütün bir UDP datagramı taşıdığında.                    |
| `data`       | `data: Buffer, name` | Frame'in baytları, arayüzün adıyla; her `IoClient` gibi.                    |
| `connect`    |                      | Yakalama başladığında.                                                      |
| `disconnect` | `error?: Error`      | Yakalama bittiğinde: durdurulduysa hatasız, bir hatayla bittiyse o hatayla. |

`Frame` şu yapıdadır: `{ time, data, linkType }`. `data`, yakalandığı gibi
bütün link katmanı frame'idir. Ethernet arayüzünde (`linkType` 1) iki MAC
adresiyle Ethernet II başlığını içerir; 802.1Q etiketleri korunur. Başka
türden bir arayüz kendi `linkType` değerini bildirir ve frame'leri
çözümlenmez.

`Datagram` (`@syncbridge/builtins` paketinden) şu yapıdadır: `{ time, srcIp,
srcPort, dstIp, dstPort, payload }`. [`UdpListener`](../UdpListener/README.md)
de aynısını yayar; datagram alan bir bileşen ikisiyle de çalışır. Bileşen
Ethernet'i, bir ya da iki VLAN etiketini, IPv4'ü, IPv6'yı ve UDP'yi çözümler.
Bütün bir datagram olmayanı atlar: başka protokoller, IP parçaları ve
snapshot uzunluğu yüzünden kesilmiş frame'ler.

## İletişim günlüğü

`communication` kanalı varsayılan olarak kapalıdır. `connect`, `disconnect`,
`read` ve `write` olaylarını alır.

| Ne zaman        | `direction` | `event`      | `data` | `details`    |
| --------------- | ----------- | ------------ | ------ | ------------ |
| yakalama başlar | `info`      | `connect`    |        | arayüzün adı |
| bir frame gelir | `in`        |              | frame  | arayüzün adı |
| yakalama biter  | `info`      | `disconnect` |        | arayüzün adı |

## Pano

Bir uygulama panoyu `include` ile aldığında `capture` panosu şunları gösterir:
saniyedeki frame ve UDP datagramı sayısı, kesilen frame sayısı ve son frame.
`connection` panosu yakalamanın durumunu ve baytlarını gösterir; bkz.
[IoClient](../guides/io-client.md#pano).

## Durum

| Durum       | Ne zaman                                                                                      |
| ----------- | --------------------------------------------------------------------------------------------- |
| `started`   | Yakalama çalışıyor.                                                                           |
| `unhealthy` | Henüz onaylanmadı ya da yakalama bitti: 10 saniyede bir yeniden sorar.                        |
| `unhealthy` | Arayüz yok, filtre derlenmiyor ya da sunucu yakalama yapamıyor: ayarların değişmesini bekler. |
| `stopped`   | Durdurulduktan sonra. Yakalama kapanmıştır.                                                   |

## Örnek

```ts
import { PacketCaptureComponent, type Datagram } from '@syncbridge/builtins';
import { App, AppBase } from '@syncbridge/common';

@App({ displayName: 'Monitor listener' })
export class MonitorListenerApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly mirror: PacketCaptureComponent;

  protected async _init(): Promise<void> {
    await super._init();
    this.mirror.on('datagram', (datagram: Datagram) => {
      this.logger?.info(
        `${datagram.srcIp}:${datagram.srcPort} sent ${datagram.payload.length} bytes`,
      );
    });
  }
}
```
