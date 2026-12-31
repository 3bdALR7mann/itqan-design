# قواعد العربي

أغلب أدوات الحركة والمكونات لا تذكر العربي، وإعداداتها الافتراضية تكسره. هذه القواعد تغلبها. اقرأ معها `<tools>/unslop/reference/rtl.md`.

## الاتجاه

- `<html lang="ar" dir="rtl">`، وحول التطبيق `<DirectionProvider direction="rtl">` من `npx shadcn@latest add direction`.
- بعد إضافة مكوّن من Cult UI أو React Bits أو Galaxy حوّله: `npx shadcn@latest migrate rtl <path> -y`، ثم راجعه بعينك.
- استخدم `ms- me- ps- pe- start- end- text-start` بدل `ml- mr- pl- pr- left- right- text-left`.
- في Motion وGSAP، قيمة `x` الموجبة تعني اليمين دائمًا. الدخول من بداية السطر العربي يبدأ من `x` موجب وينتهي بصفر.
- Embla يحتاج الخيار نفسه: `<Carousel opts={{ direction: "rtl" }}>`. بدونه ينعكس السحب والأزرار.
- أسهم الرجوع والتالي تنعكس: `rtl:rotate-180`. التشغيل والساعة وعلامة الصح والشعارات لا تنعكس.

## النص المتحرك

لا تقطّع الكلمة العربية إلى حروف، لأن الحروف تنفصل وتتغير أشكالها. حرّك الكلمات أو الأسطر:

| المكوّن | الافتراضي | اجعله |
|---|---|---|
| React Bits ‏`SplitText` | حروف | `splitType="words"` |
| React Bits ‏`ScrollFloat` | حروف | `splitBy="words"` |
| React Bits ‏`RotatingText` | حروف | `splitBy="words"` |
| React Bits ‏`BlurText` | كلمات | اتركه، ولا تختر `letters` |
| GSAP ‏`SplitText` | حروف وكلمات وأسطر | `type: "words,lines"` |

تجنّب مع العربي: `TextType` و`VariableProximity` و`DecryptedText` و`ScrambledText`، لأنها تعمل حرفًا حرفًا.

## الخط

- الخط الذي يأتي مع shadcn (`Geist`) لا يحتوي العربي، فيظهر النص بخط النظام. حمّل خطًا عربيًا من Fontsource، واستورد الأوزان التي تستخدمها، وعرّفه في `--font-sans` و`--font-heading`.
- اختر حسب الشخصية، ولا تبدأ دائمًا بـ Cairo أو Tajawal:

| الشخصية | خطوط متوفرة في Fontsource |
|---|---|
| عناوين هندسية قوية | `alexandria`، `noto-kufi-arabic`، `reem-kufi`، `kufam` |
| ودودة ومستديرة | `readex-pro`، `rubik`، `baloo-bhaijaan-2`، `zain` |
| عملية للتطبيقات | `ibm-plex-sans-arabic`، `noto-sans-arabic`، `almarai`، `vazirmatn` |
| تحريرية وأدبية | `markazi-text`، `noto-naskh-arabic`، `amiri` |
| ملصقات وعناوين كبيرة فقط | `lalezar`، `rakkas`، `changa`، `beiruti` |

- الخطوط المتغيرة في `@fontsource-variable/<name>`، والبقية في `@fontsource/<name>` (مثل `almarai` و`amiri` و`zain` و`ibm-plex-sans-arabic` و`lalezar` و`rakkas`).
- خطوط الأرقام والكود (Mono) لا تحتوي العربي. اكتب بها الرقم وحده، و«د.ك» و«ص» بخط النص.
- تباعد الحروف صفر دائمًا. احذف `tracking-*` من المكونات الجاهزة.
- ارتفاع السطر 1.6 إلى 1.8 للنص، و1.25 إلى 1.4 للعناوين، حتى لا تُقص النقاط والتشكيل.
- لا يوجد في العربي حرف كبير ولا مائل. التمييز بالوزن والحجم.

## الأرقام والنص المختلط

- نظام أرقام واحد في الشاشة كلها.
- الكلمة الإنجليزية ورقم الهاتف والرقم مع إشارة داخل `<bdi>`.
- حقول البريد والرابط والهاتف والرمز `dir="ltr"`.
- اكتب «،» و«؟» في النص العربي.

## النص نفسه

اكتب كما يتكلم صاحب المنتج مع عميله. لا ترجمة حرفية من الإنجليزية، ولا «أطلق إمكانياتك» و«تجربة لا مثيل لها». الزر يقول ماذا سيحدث: «احجز زيارة» وليس «اكتشف المزيد».
