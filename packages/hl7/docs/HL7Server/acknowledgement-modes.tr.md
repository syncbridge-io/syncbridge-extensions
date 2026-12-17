# Onay modları

Bir HL7 göndericisi, her mesajın başlığında hangi onayları istediğini
belirtir. HL7Server bu isteğe uyar.

## Original mode ve enhanced mode

- Original mode: MSH-15 ve MSH-16 boştur. Sunucu tek bir onay gönderir:
  uygulama onayı (application acknowledgment). Bu onay `MSA-1` içinde `AA`
  (kabul edildi), `AE` (hata) ya da `AR` (reddedildi) taşır.
- Enhanced mode: MSH-15 (kabul) ve MSH-16 (uygulama) onayları şu değerlerle
  ister: `AL` (her zaman), `NE` (hiçbir zaman), `ER` (hata olursa) ya da
  `SU` (başarılı olursa). Kabul onayı (accept acknowledgment) `CA`, `CE` ve
  `CR` kodlarını kullanır.

## Kabul onayı ne zaman gönderilir

Kabul onayı (`acceptAcknowledgment`) ayarı, bir `CA` ya da `CE`'nin ne zaman
gönderileceğini belirler:

| Değer       | Kabul onayı ne zaman gönderilir                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------- |
| `processed` | İşleyiciler bittikten sonra: başarılı olduysa `CA`; biri hata fırlattıysa ya da yanıt zaman aşımı geçtiyse `CE`. |
| `receipt`   | Mesaj gelir gelmez, işleyiciler çalışmadan önce. Başarısız bir işleyici bunu değiştirmez.                        |

`CA`, sisteminizin mesajı kaydettiği anlamına gelmeliyse `processed` kullanın.
Varsayılan değer `processed`'tir.

## Yalnız AA ve AE'yi bilen cihazlar

Bazı cihazlar enhanced mode ister ama yalnız `AA` ve `AE`'yi anlar. Kodu bir
`beforeResponse` hook'unda değiştirin:

```ts
this.hl7.beforeResponse(res => {
  const code = res.get('MSA-1');
  if (code === 'CA') res.set('MSA-1', 'AA');
  if (code === 'CE') res.set('MSA-1', 'AE');
});
```

Hook, yerine gönderilecek başka bir mesaj da döndürebilir. Hiçbir şey
gönderilmemesi için `null` da döndürebilir.

## Doğrulamadan geçemeyen mesajlar

Mesajları doğrula açıksa, HL7 sürümüne uymayan bir mesaj olumsuz bir onayla
yanıtlanır. Bu onay hataları listeler. İşleyiciler bu mesajı görmez.
