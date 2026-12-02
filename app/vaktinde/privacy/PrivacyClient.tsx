'use client';

import { LegalShell, mailLink, type LegalContent } from '@/components/vaktinde/LegalShell';

const email = 'emredurmusoglu1@gmail.com';

const content: Record<'tr' | 'en', LegalContent> = {
  tr: {
    title: 'Gizlilik Politikası',
    updated: 'Son güncelleme: Aralık 2026',
    intro:
      'Bu Gizlilik Politikası, Vaktinde ("Uygulama") uygulamasının bilgilerinizi nasıl işlediğini açıklar. Vaktinde, hesap oluşturmanızı veya adınız, e-posta adresiniz gibi kişisel bilgileri paylaşmanızı gerektirmeden çalışacak şekilde tasarlanmıştır.',
    sections: [
      {
        heading: '1. Topladığımız Bilgiler',
        body: (
          <p>
            Vaktinde, iOS ve Android&apos;de aynı ilkelerle çalışır: ad, e-posta adresi veya hesap
            bilgisi gibi kişisel veriler istemez. Namaz vakitlerini bulunduğunuz yere göre
            hesaplayabilmek için cihazınızın konum bilgisine ihtiyaç duyar. Reklam hizmetleri
            aracılığıyla bazı bilgiler (cihaz tipi, işletim sistemi, reklam kimliği, reklam
            etkileşimleri, yaklaşık bölge bilgisi gibi) otomatik olarak toplanabilir.
          </p>
        ),
      },
      {
        heading: '2. Konum Kullanımı',
        body: (
          <>
            <p>
              Konum verisi bizim sunucularımıza gönderilmez. Namaz vakitlerini almak için
              sunucumuza yalnızca seçili ilçenin kimlik numarası gider; konumunuz cihazınızda
              saklanır ve namaz vakti hesaplaması için kullanılır.
            </p>
            <p>
              <strong>iOS:</strong> Uygulama, bulunduğunuz ilçeye göre doğru namaz vakitlerini
              gösterebilmek için &quot;Kullanırken&quot; konum izni ister. Seyahat ettiğinizde
              vakitlerin, ezan alarmlarının ve widget&apos;ın otomatik güncellenebilmesi için isteğe
              bağlı olarak &quot;Her Zaman&quot; izni de verebilirsiniz; bu izin yalnızca önemli
              konum değişikliklerinde (ör. şehir değişimi) kullanılır.
            </p>
            <p>
              <strong>Android:</strong> Konumunuz yalnızca uygulama açıkken okunur; arka planda
              konum izni istenmez ve konumunuz takip edilmez. Seyahatte uygulamayı açtığınızda
              vakitler yeni şehre göre güncellenir. Bulunduğunuz ilçeyi ve saat dilimini
              belirlemek için konumunuzun koordinatları Google&apos;ın adres ve saat dilimi
              servislerine gönderilir. &quot;Yakındaki camiler&quot; özelliğini kullandığınızda
              ise çevrenizdeki camileri bulmak için koordinatlar OpenStreetMap verisi sunan
              servislere (Overpass, Photon, Nominatim) gönderilir. Bu servisler kendi gizlilik
              politikalarına tabidir.
            </p>
          </>
        ),
      },
      {
        heading: '3. Reklamlar ve Takip',
        body: (
          <>
            <p>
              Vaktinde, Google AdMob aracılığıyla banner reklam gösterir. Reklamlar, uygulamanın
              ücretsiz kalmasını sağlar.
            </p>
            <p>
              <strong>iOS:</strong> Kişiselleştirilmiş reklam gösterebilmek için Apple&apos;ın App
              Tracking Transparency (ATT) izni istenir. İzin verirseniz reklam sağlayıcıları
              IDFA&apos;yı kullanarak size daha ilgili reklamlar gösterebilir. İzin vermezseniz
              uygulama normal şekilde çalışmaya devam eder ve reklamlar kişiselleştirilmemiş
              olarak gösterilir.
            </p>
            <p>
              <strong>Android:</strong> Google AdMob, reklamları göstermek ve ölçmek için
              cihazınızın reklam kimliğini kullanabilir. Avrupa Ekonomik Alanı ve Birleşik
              Krallık gibi yasal olarak gerekli bölgelerde, kişiselleştirilmiş reklam
              gösterilmeden önce Google&apos;ın onay formuyla izniniz istenir; tercihinizi daha
              sonra uygulamanın Ayarlar bölümündeki &quot;Reklam tercihleri&quot;nden
              değiştirebilirsiniz. Reklam kimliğinizi cihazınızın ayarlarından sıfırlayabilir
              veya silebilirsiniz.
            </p>
          </>
        ),
      },
      {
        heading: '4. Ezan Alarmları ve Bildirimler',
        body: (
          <>
            <p>
              Ezan vakti alarmları tamamen cihazınızda kurulur. Alarm ayarlarınız (hangi vakitler
              açık, ihtiyat payı, seçtiğiniz sesler) yalnızca cihazınızda saklanır; herhangi bir
              sunucuya gönderilmez.
            </p>
            <p>
              <strong>iOS:</strong> Alarmlar Apple&apos;ın AlarmKit çerçevesiyle kurulur.
            </p>
            <p>
              <strong>Android:</strong> Alarmlar, vaktinde çalabilmeleri için sistemin kesin alarm
              özelliğiyle kurulur. Bildirim ve kesin alarm izinleri yalnızca vakit hatırlatmaları
              ve ezan alarmı için kullanılır; cihaz yeniden başlatıldığında alarmlar yeniden
              kurulur.
            </p>
          </>
        ),
      },
      {
        heading: '5. Kıble Pusulası ve Harita',
        body: (
          <p>
            Kıble yönü, cihazınızın konumu ve pusula sensörü kullanılarak hesaplanır. Harita
            görünümü iOS&apos;ta Apple Haritalar (MapKit), Android&apos;de Google Haritalar ile
            sağlanır; bu özellik ilgili sağlayıcının kendi gizlilik uygulamalarına tabidir.
          </p>
        ),
      },
      {
        heading: '6. Widget',
        body: (
          <p>
            Ana ekran widget&apos;ı, namaz vakitlerini gösterebilmek için uygulamanın cihazdaki
            verisini okur (iOS&apos;ta uygulamayla paylaşılan bir App Group deposundan). Bu veri
            cihazınızın dışına çıkmaz.
          </p>
        ),
      },
      {
        heading: '7. Veri Paylaşımı',
        body: (
          <p>
            Kullanıcı verileri satılmaz veya kiralanmaz. Veriler yalnızca uygulamanın çalışması
            için gerekli olan reklam sağlayıcılarıyla (Google AdMob) paylaşılabilir.
          </p>
        ),
      },
      {
        heading: '8. Çocukların Gizliliği',
        body: (
          <p>
            Vaktinde, 13 yaşın altındaki çocuklardan bilerek kişisel veri toplamaz. Ebeveynler
            veya yasal vasiler, çocuklarının uygulama kullanımını denetlemekten sorumludur.
          </p>
        ),
      },
      {
        heading: '9. Veri Güvenliği',
        body: (
          <p>
            Kullanıcı gizliliğini korumak için makul teknik ve organizasyonel önlemler alınır.
            Ancak internet üzerinden hiçbir veri iletiminin tamamen güvenli olduğu garanti
            edilemez.
          </p>
        ),
      },
      {
        heading: '10. Değişiklikler',
        body: (
          <p>
            Bu Gizlilik Politikası zaman zaman güncellenebilir. Değişiklikler bu sayfada
            yayımlanmasıyla yürürlüğe girer.
          </p>
        ),
      },
      {
        heading: '11. İletişim',
        body: <p>Bu Gizlilik Politikası hakkında sorularınız için: {mailLink(email)}</p>,
      },
    ],
  },
  en: {
    title: 'Privacy Policy',
    updated: 'Last updated: December 2026',
    intro:
      'This Privacy Policy explains how Vaktinde ("the App") handles information. Vaktinde is designed to work without requiring account creation or personal details such as your name or email address.',
    sections: [
      {
        heading: '1. Information We Collect',
        body: (
          <p>
            Vaktinde follows the same principles on iOS and Android: it does not request personal
            information such as name, email address, or account details. The App needs your
            device&apos;s location to calculate prayer times for where you are. Some information
            (device type, operating system, advertising ID, ad interactions, approximate region)
            may be collected automatically through advertising services.
          </p>
        ),
      },
      {
        heading: '2. Use of Location',
        body: (
          <>
            <p>
              Location data is never sent to our servers. To fetch prayer times, only the ID of
              the selected district is sent to our server; your location stays on your device and
              is used to calculate prayer times.
            </p>
            <p>
              <strong>iOS:</strong> The App requests &quot;While Using&quot; location access to show
              accurate prayer times for your district. You may optionally grant &quot;Always&quot;
              access so prayer times, adhan alarms, and the widget can update automatically while
              traveling; this is only used for significant location changes (e.g. changing
              cities).
            </p>
            <p>
              <strong>Android:</strong> Your location is only read while the App is open; the App
              does not request background location access and does not track your location. When
              you open the App while traveling, prayer times update for the new city. To determine
              your district and time zone, your coordinates are sent to Google&apos;s geocoding and
              time zone services. When you use the &quot;Nearby mosques&quot; feature, your
              coordinates are sent to services that provide OpenStreetMap data (Overpass, Photon,
              Nominatim) to find mosques around you. These services are subject to their own
              privacy policies.
            </p>
          </>
        ),
      },
      {
        heading: '3. Advertising and Tracking',
        body: (
          <>
            <p>
              Vaktinde displays banner ads through Google AdMob. Ads keep the App free.
            </p>
            <p>
              <strong>iOS:</strong> We request Apple&apos;s App Tracking Transparency (ATT)
              permission before showing personalized ads. If you grant permission, ad providers may
              use the IDFA to show more relevant ads. If you decline, the App continues to work
              normally and ads are shown in a non-personalized mode.
            </p>
            <p>
              <strong>Android:</strong> Google AdMob may use your device&apos;s advertising ID to
              serve and measure ads. Where legally required, such as in the European Economic Area
              and the United Kingdom, your consent is requested through Google&apos;s consent form
              before personalized ads are shown; you can change your choice later under &quot;Ad
              preferences&quot; in the App&apos;s Settings. You can reset or delete your
              advertising ID in your device settings.
            </p>
          </>
        ),
      },
      {
        heading: '4. Adhan Alarms and Notifications',
        body: (
          <>
            <p>
              Prayer-time alarms are scheduled entirely on your device. Your alarm settings (which
              prayers are on, the precautionary offset, the sounds you choose) are stored only on
              your device and never sent to a server.
            </p>
            <p>
              <strong>iOS:</strong> Alarms are scheduled using Apple&apos;s AlarmKit framework.
            </p>
            <p>
              <strong>Android:</strong> Alarms use the system&apos;s exact alarm feature so they
              ring on time. Notification and exact alarm permissions are used only for prayer
              reminders and adhan alarms; alarms are rescheduled after the device restarts.
            </p>
          </>
        ),
      },
      {
        heading: '5. Qibla Compass and Map',
        body: (
          <p>
            The qibla direction is calculated using your device&apos;s location and compass sensor.
            The map view is provided by Apple Maps (MapKit) on iOS and Google Maps on Android, and
            is subject to the respective provider&apos;s own privacy practices.
          </p>
        ),
      },
      {
        heading: '6. Widget',
        body: (
          <p>
            The home screen widget reads the App&apos;s prayer-time data stored on your device (on
            iOS, from storage shared with the App through an App Group). This data never leaves
            your device.
          </p>
        ),
      },
      {
        heading: '7. Data Sharing',
        body: (
          <p>
            User data is never sold or rented. Data may only be shared with advertising service
            providers (Google AdMob) as required for the App to operate.
          </p>
        ),
      },
      {
        heading: "8. Children's Privacy",
        body: (
          <p>
            Vaktinde does not knowingly collect personal data from children under 13. Parents or
            legal guardians are responsible for supervising their children&apos;s use of the App.
          </p>
        ),
      },
      {
        heading: '9. Data Security',
        body: (
          <p>
            We take reasonable technical and organizational measures to protect user privacy.
            However, no method of transmission over the internet can be guaranteed to be
            completely secure.
          </p>
        ),
      },
      {
        heading: '10. Changes',
        body: (
          <p>
            This Privacy Policy may be updated from time to time. Changes take effect once
            published on this page.
          </p>
        ),
      },
      {
        heading: '11. Contact',
        body: <p>If you have questions about this Privacy Policy, contact us at {mailLink(email)}</p>,
      },
    ],
  },
};

export function PrivacyClient() {
  return (
    <LegalShell content={content} />
  );
}
