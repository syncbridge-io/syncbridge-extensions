# Tüketici grupları

Bir KafkaConsumer, Grup kimliği (`groupId`) ayarının adını verdiği tüketici
grubunun üyesi olarak okur. Kafka, topic'lerin partition'larını grubun üyeleri
arasında paylaştırır. Böylece her mesaj tek bir üyeye gider.

## Birkaç worker, tek grup

İki worker aynı Grup kimliği ve aynı topic'lerle bir uygulama çalıştırırsa,
partition'lar aralarında paylaşılır. Her worker'ın her mesajı okumasını
istiyorsanız her birine ayrı bir Grup kimliği verin.

## Okuma nereden başlar

Mod (`mode`) bir tüketicinin nereden başlayacağını belirler:

| Mod         | Başlangıç                                                                           |
| ----------- | ----------------------------------------------------------------------------------- |
| `latest`    | Her partition'ın sonundan: yalnız yeni mesajlar. Varsayılan.                        |
| `earliest`  | Erişilebilen ilk mesajdan.                                                          |
| `committed` | Grubun son commit edilmiş offset'inden. Böyle bir offset yoksa Yedek mod uygulanır. |
| `manual`    | Offset'leri akış belirlemez; `@platformatic/kafka` belgelerine bakın.               |

Yedek mod (`fallbackMode`) `latest`, `earliest` ya da `fail` olur. Mod
`committed` iken grubun commit edilmiş bir offset'i yoksa uygulanır.

## Commit etmek

Otomatik commit açıksa (varsayılan), offset'ler mesajlar tüketildikçe commit
edilir. İşleyiciniz başarısız olsa bile mesaj okunmuş sayılır. İşleyiciniz
başarılı olduktan sonra commit etmek için Otomatik commit'i kapatın ve
`message.commit()` çağırın:

```ts
this.orders.on('message', async message => {
  await this.handle(message);
  await message.commit();
});
```

## Yeniden dengeleme

Bir üye katılınca ya da ayrılınca grup yeniden dengelenir. Oturum zaman aşımı
içinde heartbeat göndermeyen bir üye çökmüş sayılır. Heartbeat aralığı,
heartbeat'lerin ne sıklıkla gönderileceğini belirler. Onu Oturum zaman
aşımının epey altında tutun. Broker statik üyeliği destekliyorsa Grup örneği
kimliği (`groupInstanceId`), bir üyeyi
yeniden başlatmalardan sonra da aynı üye olarak tanıtır.

Grup protokolü `classic`, özgün protokoldür. `consumer` ise KIP-848'in
protokolüdür: atama sunucu tarafında yapılır ve yeniden dengeleme artımlıdır.
Heartbeat aralığı ayarı bu protokole uygulanmaz.
