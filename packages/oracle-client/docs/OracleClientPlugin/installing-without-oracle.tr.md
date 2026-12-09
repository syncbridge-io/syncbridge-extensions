---
title: Oracle'a ulaşmadan kurmak
order: 2
---

# Oracle'a ulaşmadan kurmak

Bir güvenlik duvarının arkasındaki sunucu ya da `download.oracle.com`'a
ulaşamayan bir ağdaki sunucu, Instant Client'ı kendisi indiremez. O zaman
eklenti paketi sizin ulaşabildiğiniz bir yerden alır.

## Sunucudaki bir dosyadan

1. Oracle'a ulaşan bir makinede, Oracle'ın Instant Client indirme sayfasından
   sunucunun mimarisi (`linux.x64` ya da `linux.arm64`) için
   **Instant Client Basic** paketini indirin. Oracle'ın lisansını orada da
   kabul edin: eklentinin sorduğu lisansla aynıdır.
2. Zip'i sunucuda eklentinin veri dizinine kopyalayın. Örneğin Linux
   paketiyle kurulmuş bir sunucuda
   `/var/lib/syncbridge/plugins/oracle-client/instantclient-basic.zip`.
   SyncBridge eklentinin yalnızca bu dizini okumasına izin verir. Başka bir yeri gösteren bir yol verilirse eylem bunu söyler ve dizinin adını verir.
3. Eklentinin kartında `Install from file` çalıştırın ve bu yolu verin.

Eklenti zip'i denetler, açar ve kendi indirdiği pakette olduğu gibi
worker'lara verir. Sunucudan hiçbir şey dışarı çıkmaz.

## Başka bir adresten değil

Eklenti yalnızca Oracle'dan indirir. `Install from file` bir adres değil,
sunucudaki bir yolu alır. Hiçbir ayar başka bir sunucu belirtmez. Şirket içi
bir artifact deposunda tutulan bir zip önce sunucuya kopyalanır.

## Lisans yine de kabul edilmeli

Dosyadan kurmak soruyu atlamaz. Eklenti, paket nereden gelirse gelsin, bir
şey kurmadan önce Oracle'ın lisansını sorar. Lisans reddedilirse eylem bunu
size söyler ve hiçbir şey kurulmaz.
