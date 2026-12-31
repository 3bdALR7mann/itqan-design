<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/name-dark.png">
    <img src="assets/name-light.png" alt="إتقان التصميم" width="560">
  </picture>
</p>

<p align="center" dir="rtl">مهارة تجعل وكيل البرمجة يعمل مثل مصمم: يسألك، ويقترح عليك، ثم يبني بـ14 أداة ويثبت النتيجة.</p>

<p align="center">Claude Code &nbsp;·&nbsp; Codex &nbsp;·&nbsp; Antigravity &nbsp;·&nbsp; Hermes Agent</p>

<p align="center"><b>العربية</b> &nbsp;|&nbsp; <a href="README.en.md">English</a></p>

<br>

<img src="assets/stable.jpg" alt="موقع إسطبل المدى: حصان عربي واقف على حرف ممدود من اسم الإسطبل" width="100%">

<p align="center" dir="rtl"><sub>موقع تجريبي لإسطبل: الاسم نفسه صار الأرض التي يقف عليها الحصان.</sub></p>

<div dir="rtl">

## التركيب

</div>

```sh
git clone https://github.com/3bdALR7mann/itqan-design.git
cd itqan-design
./install.sh
```

<div dir="rtl">

يركّبها لكل وكيل مدعوم يجده على جهازك. افتح محادثة جديدة بعد التركيب، ثم استدعِها مع طلبك:

| الوكيل | الاستدعاء | تركيبها له وحده |
|---|---|---|
| **Claude Code** | <code dir="ltr">/itqan-design</code> | <code dir="ltr">./install.sh claude</code> |
| **Codex** | <code dir="ltr">$itqan-design</code> | <code dir="ltr">./install.sh codex</code> |
| **Antigravity** | <code dir="ltr">/itqan-design</code> | <code dir="ltr">./install.sh antigravity</code> |
| **Hermes Agent** | <code dir="ltr">/itqan-design</code> | <code dir="ltr">./install.sh hermes</code> |

تحتاج ماك أو لينكس، وNode 22 أو أحدث، ومتصفح Chrome أو Edge أو Chromium. لوكيل آخر، اكتب مسار مجلد مهاراته بعد الأمر.

## كيف تعمل؟

> **أنت:** أبي موقع لمحل ورد بالسالمية اسمه ورد ندى

1. **تسألك.** عن إحساس الزائر، وقوة الحركة، ومصدر الصور، وما لا تريد رؤيته.
2. **تقترح عليك.** ثلاث أفكار كبيرة لمشروعك، ومعها أفكار حركة مرقمة تختار منها.
3. **تبني خطوة خطوة.** الاتجاه، ثم الأساس، ثم المكونات، ثم الحركة، ثم الصقل، ثم المراجعة.
4. **تثبت النتيجة.** فاحص يفتح الصفحة على الجوال والآيباد والكمبيوتر، ويرفضها إذا نقصت فكرة اخترتها أو أداة لم تُستخدم.

## قبل وبعد

لوحة حجوزات لمغسلة سيارات. الطلب: يحرّك الموظف الطابور بسرعة، ويعرف من تأخر.

| قبل | بعد |
|---|---|
| <img src="assets/dashboard-before.jpg" alt="اللوحة قبل: رأس بنفسجي وجدول عادي"> | <img src="assets/dashboard-after.jpg" alt="اللوحة بعد: المتأخرون في الأعلى والطابور مقسوم على مراحل"> |

## من صفحة بيضاء

محل ورد طلب صاحبه شكل كتالوج مطبوع: ورق أبيض، وصورة كبيرة، وكلام قليل.

<img src="assets/flowers.jpg" alt="موقع ورد ندى: باقة ورد أبيض كبيرة بجانب اسم المحل" width="100%">

<sub>المشاريع الثلاثة تجريبية وبُنيت بنسخ سابقة من المهارة. الصور مرخّصة للاستخدام الحر.</sub>

## قبل أن تبدأ

- **الفاحص يقيس الحد الأدنى.** يثبت أن الصفحة سليمة والأدوات مستخدمة، والجمال يحكم عليه نظرك.
- **العمل الكامل طويل** ويستهلك من رصيد الوكيل أكثر من طلب عادي. إذا توقف قبل «✓ ناجح»، فقل له: كمّل.
- **لا تنشر شيئًا** إلا بإذنك.

<details>
<summary><b>الصور المولّدة</b></summary>

<br>

إذا كانت عند الوكيل أداة صور، يستخدمها. وإلا يستخدم Nano Banana بمفتاح Gemini منك في المتغير <code dir="ltr">GEMINI_API_KEY</code>، وهو مدفوع بنحو 5 سنتات للصورة. هذا الجزء تجريبي.

</details>

<details>
<summary><b>الأدوات الـ14 ورخصها</b></summary>

<br>

لا يحتوي هذا المشروع على ملفات الأدوات. تنزل من مصادرها على جهازك، وكل أداة برخصة أصحابها:

| الأداة | الرخصة |
|---|---|
| [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | MIT |
| [unslop-anything](https://github.com/erkamyaman/unslop-anything) | MIT |
| [UI Skills](https://github.com/ibelick/ui-skills) | MIT |
| [Make Interfaces Feel Better](https://github.com/jakubkrehel/make-interfaces-feel-better) | MIT |
| [Motion Design](https://github.com/LottieFiles/motion-design-skill) | MIT |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | MIT |
| [Lucide](https://github.com/lucide-icons/lucide) | ISC |
| [Cult UI](https://github.com/nolly-studio/cult-ui) | MIT |
| [React Bits](https://github.com/DavidHDev/react-bits) | MIT + Commons Clause |
| [Galaxy](https://github.com/uiverse-io/galaxy) | MIT |
| [Embla Carousel](https://github.com/davidjerleke/embla-carousel) | MIT |
| [Motion](https://github.com/motiondivision/motion) | MIT |
| [GSAP](https://github.com/greensock/GSAP) | [رخصة GSAP المجانية](https://gsap.com/standard-license) |

</details>

<br>

المشروع مرخّص برخصة [MIT](LICENSE).

</div>
