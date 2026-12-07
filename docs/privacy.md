# سياسة الخصوصية — NetCut

**آخر تحديث:** 7 ديسمبر 2026

## 1. من نحن

NetCut تطبيق جدار حماية محلي لنظام أندرويد. يعمل عن طريق خدمة VPN محلية على الجهاز لتصفية حزم التطبيقات ومنعها من الوصول إلى الإنترنت، ولا يوجّه حركة المرور إلى أي خادم تابع لنا.

## 2. ما لا نجمعه

- لا نقرأ محتوى اتصالاتك أو سجل التصفح.
- لا نجمع جهات الاتصال أو الموقع أو الرسائل أو الصور.
- لا نستخدم إعلانات ولا محلّلات سلوكية ولا نبيع بياناتك.
- لا نمرّر حركة المرور عبر خوادمنا؛ كل التصفية تتم على جهازك.

## 3. البيانات المحفوظة على جهازك

يحفظ التطبيق محلياً: قواعد الحظر لكل تطبيق، الإعدادات، ملفات التعريف، إحصاءات الاستهلاك، وسجل الاتصالات المحظورة إن فعّلت السجل. يمكنك مسح السجل من داخل التطبيق، وحذف التطبيق يزيل بياناته المحلية.

## 4. البيانات المرسلة إلى خدماتنا

### أ. التجربة المجانية
عند بدء التجربة يرسل التطبيق **معرّف أندرويد (ANDROID_ID)** ووقت بدء التجربة إلى خادم التجربة المستضاف على Cloudflare Workers. يُستخدم ذلك لمنع إعادة ضبط التجربة، ويُحفظ وقت البداية مرتبطاً بالمعرّف. لا يُرسل أي محتوى اتصالات.

### ب. التفعيل والترخيص
عند الشراء أو التفعيل يرسل التطبيق معرّف الجهاز وبيانات الطلب إلى خادم الترخيص، ويعيد الخادم ترخيصاً موقّعاً (Ed25519) مرتبطاً بالجهاز. يُخزَّن الترخيص مشفّراً على الجهاز عبر Android Keystore.

### ج. الدفع
تتم عملية الدفع عبر PayPal. نستقبل من PayPal معرّف الطلب وحالته والمبلغ والعملة، ولا نستقبل بيانات بطاقتك أو كلمة مرور حسابك. تخضع بيانات الدفع لسياسة خصوصية PayPal.

### د. التحديثات
يتحقق التطبيق من إصدارات GitHub عبر واجهة GitHub البرمجية. يتلقى GitHub عنوان IP وإصدار التطبيق وفق سياسة خصوصية GitHub.

## 5. الأذونات وأغراضها

- **VPN**: لتصفية حزم التطبيقات ومنعها من الاتصال. لا يُستخدم لتوجيه المرور إلى خارج الجهاز.
- **الوصول إلى إحصاءات الاستخدام** (اختياري): لعرض استهلاك كل تطبيق وتطبيق حدود البيانات.
- **الإشعارات**: لإظهار حالة الحماية وأزرار التشغيل والإيقاف.
- **تثبيت تطبيقات غير معروفة** (اختياري): لتثبيت تحديثات NetCut التي تنزّلها من GitHub.
- **تجاهل تحسين البطارية** (اختياري): للحفاظ على عمل الحماية في الخلفية.

## 6. الأمان

نستخدم TLS في كل الاتصالات، وتوقيع Ed25519 للتراخيص، وتشفير Android Keystore للمفاتيح المحلية. لا يمكن ضمان أمان أي نظام بنسبة 100%، لكننا لا نحتفظ ببيانات دفع أو محتوى اتصالات.

## 7. المشاركة

لا نبيع بياناتك ولا نشاركها لأغراض تسويقية. نستخدم مزوّدي الخدمات الضروريين فقط: Cloudflare (استضافة الخادم)، PayPal (الدفع)، GitHub (التحديثات). قد نكشف البيانات إذا ألزمنا القانون بذلك.

## 8. الاحتفاظ والحذف

يُحفظ سجل التجربة مرتبطاً بمعرّف الجهاز لمنع إعادة الضبط. يمكنك طلب حذفه عبر صفحة الدعم مع ذكر معرّف الجهاز. سجلات الاتصالات المحلية تبقى على جهازك حتى تمسحها أو تحذف التطبيق.

## 9. الأطفال

التطبيق غير موجّه لمن هم دون 13 عاماً، ولا نجمع بياناتهم عن قصد.

## 10. حقوقك

يمكنك طلب الوصول إلى بيانات التجربة أو تصحيحها أو حذفها عبر صفحة الدعم. قد نطلب معلومات للتحقق من ملكية الجهاز.

## 11. التغييرات

قد نحدّث هذه السياسة، وسننشر التاريخ الجديد هنا. استمرارك في استخدام التطبيق بعد التحديث يعني موافقتك على النسخة المحدّثة.

## 12. التواصل

- البريد الإلكتروني: mjyblwan0@gmail.com
- واتساب: https://wa.me/967781238648
- صفحة الدعم: https://github.com/Alhaking1/NetCat/issues
- المشروع: https://github.com/Alhaking1/NetCat

---

# Privacy Policy — NetCut

**Last updated:** December 7, 2026

## 1. Who we are

NetCut is a local Android firewall. It uses an on-device VPN service to filter app packets and block selected apps from reaching the internet. It does not route your traffic to any server operated by us.

## 2. What we do not collect

- We do not read the content of your communications or your browsing history.
- We do not collect contacts, location, messages, or photos.
- We do not use ads or behavioral analytics, and we do not sell your data.
- We do not carry your traffic through our servers; all filtering happens on your device.

## 3. Data stored on your device

The app stores app rules, settings, profiles, usage statistics, and (if enabled) a local blocked-connection log. You can clear the log in the app, and uninstalling the app removes its local data.

## 4. Data sent to our services

### a. Free trial
When the trial starts, the app sends your **Android ID (ANDROID_ID)** and the trial start time to our trial server hosted on Cloudflare Workers. This prevents trial resets. No traffic content is sent.

### b. Activation and licensing
When you purchase or activate, the app sends your device ID and order details to the license server, which returns an Ed25519-signed license bound to the device. The license is stored encrypted on the device using Android Keystore.

### c. Payments
Payments are processed by PayPal. We receive the order ID, status, amount, and currency. We do not receive your card details or PayPal password. PayPal's privacy policy applies to payment data.

### d. Updates
The app checks GitHub Releases through the GitHub API. GitHub receives your IP address and app version under GitHub's privacy policy.

## 5. Permissions and purposes

- **VPN**: to filter app packets. It is not used to route traffic off your device.
- **Usage access** (optional): to show per-app usage and data caps.
- **Notifications**: to show protection status and start/stop controls.
- **Install unknown apps** (optional): to install NetCut updates downloaded from GitHub.
- **Ignore battery optimizations** (optional): to keep protection running in the background.

## 6. Security

We use TLS for all connections, Ed25519 signatures for licenses, and Android Keystore encryption for local keys. No system can be guaranteed 100% secure, but we do not store payment data or traffic content.

## 7. Sharing

We do not sell or share your data for marketing. We use only necessary providers: Cloudflare (server hosting), PayPal (payments), and GitHub (updates). We may disclose data if required by law.

## 8. Retention and deletion

The trial record is kept against your device ID to prevent resets. You may request deletion through the support page with your device ID. Local connection logs remain on your device until you clear them or uninstall the app.

## 9. Children

The app is not directed to children under 13, and we do not knowingly collect their data.

## 10. Your rights

You may request access, correction, or deletion of trial data through the support page. We may ask for information to verify device ownership.

## 11. Changes

We may update this policy and will publish the new date here. Continued use after an update means you accept the revised policy.

## 12. Contact

- Email: mjyblwan0@gmail.com
- WhatsApp: https://wa.me/967781238648
- Support: https://github.com/Alhaking1/NetCat/issues
- Project: https://github.com/Alhaking1/NetCat
