---
title: Redis, Redis bileşenlerinin temeli
order: 1
---

# Redis

Redis bileşenlerinin soyut temelidir. Tek başına kullanılmaz. Bir uygulama
tek bir sunucu için [RedisStandalone](../RedisStandalone/README.md), Sentinel
arkasındaki bir sunucu için [RedisSentinel](../RedisSentinel/README.md)
kullanır. Bu sayfa, kendi Redis bileşenini yazan bir geliştirici içindir;
örneğin bir cluster için.

## Neler sağlar

- Redis bileşenlerinin ortak ayarları: Veritabanı, Otomatik yeniden abone ol,
  Keep-alive, Gecikmesiz gönderim, Bağlantı adı, yeniden deneme ve zaman aşımı
  sınırları, TLS. SyncBridge her birini, ne işe yaradığıyla birlikte,
  bileşenin ayarlarında gösterir.
- `connect`, `disconnect` ve `reconnecting` olayları.
- Bu üç olayı kaydeden `communication` günlük kanalı. Bu temeli genişleten bir
  bileşen, istemcisi bu olayları yaydığında kendisi de yayar. Kayıtlar başka
  kod gerekmeden yazılır.
- Aynı olaylarla dolan `connection` panosu.
- `client` getter'ı. Bir bileşen onu override ederek kendi ioredis istemcisini
  döndürür. Temel sınıftaki getter
  `Not implemented` hatası fırlatır.

## İletişim günlüğü

| Olay           | Mesaj                                             |
| -------------- | ------------------------------------------------- |
| `connect`      | `Connected`                                       |
| `disconnect`   | `Disconnected` ya da `Disconnected: <error text>` |
| `reconnecting` | `Connecting again`                                |

Kanal varsayılan olarak kapalıdır. Her kaydın `direction` değeri `info` olur.

## Pano

Temel sınıf her Redis bileşenine olaylarıyla dolan bir pano verir:
`connection` (`RedisDashboard`). Bir bileşenin widget'ları kendi başına bir
sekme olmaz. Bir uygulama `include` ile aldığı widget'ları gösterir;
diğerleri hiç yazılmaz.

| Widget              | Id           | Gösterdiği                                                                                                                   |
| ------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Redis               | `link`       | Başta `Not connected`; `Connected`; `Connecting again` (uyarı); `Disconnected` (uyarı) ya da `Disconnected: <error>` (hata). |
| Yeniden bağlanmalar | `reconnects` | Worker başladığından beri gelen `reconnecting` olayları.                                                                     |

Bir uygulamanın çalıştırdığı komutlar doğrudan ioredis istemcisine gider. Bu
yüzden sayılmazlar.

```ts
@App({ displayName: 'Cache' })
export class CacheApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly redis: RedisStandaloneComponent;

  @UseDashboard({ title: 'Redis', include: [{ component: 'redis' }] })
  declare readonly redisTab: DashboardBase;
}
```

## Üzerine bileşen yazmak

Bir bileşen `RedisComponent` sınıfını genişletir ve kendi ioredis istemcisini
oluşturur. İstemcinin `ready`, `close` ve `reconnecting` olaylarını
`connect`, `disconnect` ve `reconnecting` olarak iletir. İstemciyi `client` getter'ından
döndürür. Bu modülün iki Redis bileşeni örnek olarak kullanılabilir:

- `redis-standalone.component.ts` tek bir sunucuya bağlanır.
- `redis-sentinel.component.ts` önce master'ı Sentinel'e sorar.

Bir bileşen dururken istemcinin tamamen kapanmasını beklemelidir. Böylece yeniden
başlatılabilir.
