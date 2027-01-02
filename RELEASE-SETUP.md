# إعداد الإصدار الرسمي والتحديثات — آخر سيجارة

هذا الفرع مستقل عن `main` ويحتوي تجهيز إصدار Android v2. لا تنقل التغييرات إلى `main` قبل اكتمال الاختبار والمراجعة.

## ما يفعله نظام التحديث

1. عند فتح التطبيق، يتحقق من أحدث GitHub Release.
2. إذا وجد إصدارًا أحدث، يعرض تنبيهًا وبطاقة داخل الإعدادات.
3. عند ضغط المستخدم على زر التحديث، ينزّل ملف APK إلى مساحة التطبيق الخاصة.
4. يتحقق من بصمة SHA-256 قبل فتح ملف التثبيت.
5. يفتح مُثبّت Android الرسمي؛ ويجب على المستخدم الموافقة على التثبيت. لا يوجد تثبيت صامت أو تجاوز لموافقة Android.

تظل بيانات التطبيق المحلية محفوظة عند التحديث فوق التطبيق نفسه بنفس `applicationId` ومفتاح التوقيع. لا تغيّر `com.akhersegara.app` أو تفقد ملف التوقيع.

## تجهيز مفتاح التوقيع من Termux

أنشئ المفتاح على جهازك، وليس داخل المستودع العام:

```bash
pkg update
pkg install openjdk-21
keytool -genkeypair -v -keystore akher-segara-release.jks -alias akhersegara -keyalg RSA -keysize 4096 -validity 10000
base64 -w 0 akher-segara-release.jks > akher-segara-release.base64
```

احتفظ بنسخة آمنة من الملف `akher-segara-release.jks` وكلمات المرور في مكانين آمنين. فقدان المفتاح يمنع توقيع تحديثات متوافقة مع الإصدار المنشور. لا ترفع ملف JKS أو كلمات المرور إلى GitHub أو ترسلها في المحادثات.

## إضافة GitHub Actions Secrets

من صفحة المستودع:
**Settings → Secrets and variables → Actions → New repository secret**

أضف الأسرار الأربعة التالية:

| Secret name | القيمة |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | محتوى ملف `akher-segara-release.base64` كاملًا |
| `ANDROID_KEYSTORE_PASSWORD` | كلمة مرور ملف JKS التي أنشأتها |
| `ANDROID_KEY_ALIAS` | `akhersegara` |
| `ANDROID_KEY_PASSWORD` | كلمة مرور المفتاح داخل JKS |

لا تضع القيم في ملفات المشروع أو في GitHub Issues أو Pull Requests.

## بناء أول إصدار رسمي

بعد إضافة الأسرار الأربعة، أخبرني أن الإعداد اكتمل. سأضيف ملف `release-trigger.txt` بقيمة `1.0.0` إلى فرع الإصدار، وهذا يشغّل Workflow النشر الموقّع تلقائيًا. ويمكن أيضًا تشغيل Workflow يدويًا من تبويب Actions إذا كان GitHub يعرضه لهذا الفرع.

في التحديثات التالية تتغير قيمة الملف إلى `1.0.1` ثم `1.0.2` وهكذا. سينشئ Workflow إصدار Release موقّعًا، ويرفع:
- `akher-segara.apk`
- `akher-segara.apk.sha256`

كل تشغيل ناجح لاحق يزيد `versionCode` تلقائيًا باستخدام رقم تشغيل Workflow. غيّر `version_name` إلى `1.0.1` ثم `1.0.2` وهكذا.

## حدود الاختبار

نجاح بناء Debug لا يثبت وحده أن التحديث سيعمل على كل هاتف. يلزم اختبار تثبيت أول إصدار على جهاز فعلي، ثم نشر إصدار أعلى وتجربة التحديث عليه، والتحقق من بقاء بيانات المستخدم. لا يُعلن الإصدار نهائيًا قبل اجتياز هذين الاختبارين.

## التسجيل لدى Android Developer Console قبل التوزيع العام

توسّع Google نظام التحقق من مطوّري Android عالميًا خلال 2027. للتوزيع الواسع خارج Google Play، راجع Android Developer Console وسجّل هوية المطوّر واسم الحزمة `com.akhersegara.app` ومفتاح التوقيع نفسه. الحساب المحدود مناسب لمشاركة التطبيق مع ما يصل إلى 20 جهازًا، أما التوزيع الواسع فيتطلب مسار التوزيع الكامل والتحقق من الهوية. لا تغيّر اسم الحزمة أو مفتاح التوقيع بعد التسجيل.

المراجع الرسمية:
- https://developer.android.com/developer-verification
- https://developer.android.com/developer-verification/guides/faq
