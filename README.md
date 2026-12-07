# NetCut — جدار حماية أندرويد بدون روت

NetCut تطبيق جدار حماية محلي لنظام أندرويد يمنع التطبيقات المختارة من الوصول إلى الإنترنت عبر Wi‑Fi أو بيانات الجوال، دون الحاجة إلى روت. يعمل عبر خدمة `VpnService` محلية على الجهاز، ولا يوجّه حركة المرور إلى أي خادم خارجي.

## الميزات

- حظر لكل تطبيق على حدة: Wi‑Fi وبيانات الجوال.
- دعم IPv4 وIPv6 لمنع التجاوز.
- إشعار دائم يعرض السرعة والإجماليات مع أزرار التشغيل والإيقاف.
- بلاطة إعدادات سريعة (Quick Settings Tile).
- استعادة الحماية بعد إعادة التشغيل.
- ملفات تعريف وجدولة (Pro).
- قفل التطبيق بـ PIN / بصمة، وإيقاف محمي.
- تجربة مجانية 7 أيام مرتبطة بالخادم، وترخيص Pro موقّع يعمل دون اتصال.
- تحديث تلقائي من GitHub Releases.

## التثبيت

1. نزّل أحدث ملف `netcut-*.apk` من [Releases](https://github.com/Alhaking1/NetCat/releases/latest).
2. اسمح بتثبيت التطبيقات من هذا المصدر عند مطالبة أندرويد.
3. افتح NetCut وامنح صلاحية VPN.
4. اختر التطبيقات التي تريد حظرها من قائمة التطبيقات.

**المتطلبات:** Android 8.0 (API 26) أو أحدث.

## قيود مهمة

- NetCut **لا يخنق السرعة**؛ هو جدار حماية وليس أداة تحديد نطاق ترددي.
- قائمة النطاقات/IP للمراقبة والتنبيه فقط، ولا تفرض حظراً على التطبيقات المسموح لها بالمرور.
- عند تفعيل «Block connections without VPN» في أندرويد، تُمنع أيضاً التطبيقات المستثناة من الحظر.
- PIN داخل التطبيق لا يمنع تعطيل VPN من إعدادات أندرويد.
- الحماية تعتمد على صلاحيات أندرويد وقد تتأثر بإعدادات الشركة المصنّعة.

## الخصوصية والوثائق

- [سياسة الخصوصية](docs/privacy.md)
- [شروط الاستخدام](docs/terms.md)
- [سياسة الاسترداد](docs/refunds.md)

## البناء

```bash
./gradlew :app:assembleRelease
```

التوقيع يُقرأ من `%USERPROFILE%\.netcut\keystore.properties` أو من الملف الذي يشير إليه `NETCUT_KEYSTORE_PROPERTIES`. لا تُضف المفتاح أو الأسرار إلى المستودع. راجع [RELEASING.md](RELEASING.md).

## الأمان

- لا ترفع تقارير الثغرات الحساسة كقضايا عامة؛ استخدم GitHub Security Advisories.
- الترخيص موقّع بـ Ed25519 ومربوط بمعرّف الجهاز.
- لا يحتوي التطبيق على مفاتيح PayPal أو مفاتيح توقيع التراخيص.

## الترخيص

جميع الحقوق محفوظة. هذا المستودع عام لعرض الإصدارات والتوثيق، ولا يمنح ترخيصاً لإعادة استخدام الكود أو إعادة توزيع التطبيق.

---

# NetCut — No-root Android firewall

NetCut is a local Android firewall that blocks selected apps from using Wi‑Fi or mobile data without root. It uses an on-device `VpnService` and does not route traffic through any remote server.

## Features

- Per-app Wi‑Fi and mobile blocking.
- IPv4 and IPv6 capture to prevent leaks.
- Persistent notification with live speeds, totals, and start/stop actions.
- Quick Settings tile.
- Restores protection after reboot.
- Profiles and schedules (Pro).
- PIN / biometric app lock and protected stop.
- 7-day server-bound trial and an offline-verifiable signed Pro license.
- In-app updates from GitHub Releases.

## Install

1. Download the latest `netcut-*.apk` from [Releases](https://github.com/Alhaking1/NetCat/releases/latest).
2. Allow installs from this source when Android asks.
3. Open NetCut and grant the VPN permission.
4. Choose the apps to block.

**Requires:** Android 8.0 (API 26) or newer.

## Important limitations

- NetCut **does not throttle speed**; it is a firewall, not a bandwidth shaper.
- The domain/IP watchlist logs and alerts only; it does not enforce rules for allowed apps.
- Android's "Block connections without VPN" also blocks apps allowed to bypass NetCut.
- The in-app PIN does not prevent disabling the VPN from Android settings.
- Protection depends on Android permissions and may be affected by manufacturer settings.

## Privacy and policies

- [Privacy policy](docs/privacy.md)
- [Terms of use](docs/terms.md)
- [Refund policy](docs/refunds.md)

## Build

```bash
./gradlew :app:assembleRelease
```

Signing is read from `%USERPROFILE%\.netcut\keystore.properties` or the file pointed to by `NETCUT_KEYSTORE_PROPERTIES`. Never commit the keystore or secrets. See [RELEASING.md](RELEASING.md).

## Security

- Do not report sensitive vulnerabilities as public issues; use GitHub Security Advisories.
- Licenses are Ed25519-signed and bound to the device ID.
- The app contains no PayPal secrets or license-signing private keys.

## License

All rights reserved. This public repository is for releases and documentation only; it does not grant a license to reuse the code or redistribute the app.
