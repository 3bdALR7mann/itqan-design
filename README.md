<p align="center"><img src="assets/banner.svg" alt="إتقان التصميم - itqan-design" width="100%"></p>

<p align="center"><b>العربية</b> · <a href="README.en.md">English</a></p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-e3b45c" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/ChatGPT_Codex-0f2a26" alt="ChatGPT Codex">
  <img src="https://img.shields.io/badge/Antigravity-0f2a26" alt="Google Antigravity">
  <img src="https://img.shields.io/badge/Node-22%2B-0f2a26" alt="Node 22+">
</p>

<div dir="rtl">

مهارة لوكلاء البرمجة تصمم المواقع والتطبيقات. تسألك أولًا وتقترح عليك أفكارًا، ثم تشتغل بـ14 أداة تصميم خطوة خطوة، وتثبت أثر كل واحدة في الكود.

</div>

<p align="center"><img src="assets/example.jpg" alt="قسم إيواء الخيل من موقع تجريبي: حصان عربي خلف كلمة إيواء الممدودة" width="100%"></p>

<div dir="rtl">

قسم من موقع تجريبي لإسطبل، بُني بنسخة سابقة من المهارة. الإسطبل غير حقيقي، والصورة مرخّصة للاستخدام الحر.

## التركيب

تحتاج Node 22 أو أحدث، وGit، ومتصفح Chrome أو Edge أو Chromium. على ماك أو لينكس:

</div>

```sh
git clone https://github.com/3bdALR7mann/itqan-design.git
cd itqan-design
./install.sh
```

<div dir="rtl">

يركّب المهارة في <code dir="ltr">~/.agents/skills</code>، وهو المجلد الذي يقرؤه Codex وAntigravity، ثم ينزّل أدلة الأدوات. افتح محادثة جديدة بعد التركيب.

<details>
<summary>خيارات تركيب أخرى</summary>

<br>

**وكيل له مجلد ثانٍ:** أضف المجلد بعد الأمر، فيُربط بالنسخة نفسها:

<div dir="ltr">

```sh
./install.sh ~/path/to/agent/skills
```

</div>

**بدون تنزيل المشروع:**

<div dir="ltr">

```sh
npx skills add 3bdALR7mann/itqan-design
```

</div>

في هذه الطريقة تنزل أدلة الأدوات عند أول استخدام.

</details>

## الاستخدام

استدعِ المهارة باسمها ومعها طلبك:

| الأداة | الاستدعاء |
|---|---|
| Codex | <code dir="ltr">$itqan-design</code> |
| Antigravity | <code dir="ltr">/itqan-design</code> |

أمثلة:

- «أبي موقع لمحل ورد بالسالمية اسمه ورد ندى»
- «طوّر شكل لوحة الحجوزات وحافظ على هويتها»
- «ورّني 3 اتجاهات لتطبيق يقسم الحساب بين الربع»

التعديل الصغير، مثل لون أو نص، يتم مباشرة بدون المراحل.

## كيف تعمل؟

### تسألك أولًا

جولتان، ولا يبدأ التصميم قبل إجاباتك:

1. **ماذا تريد؟** التصميم الذي ببالك، والإحساس، وقوة الحركة، ومصدر الصور، والمستخدم، وما لا تريد رؤيته.
2. **اقتراحات لمشروعك:** ثلاث أفكار كبيرة، ومعها أفكار حركة مرقمة تختار منها.

كل فكرة تختارها مطلوبة، وتركها يحتاج موافقتك.

### ثم تشتغل خطوة خطوة

لا تنتقل إلى الخطوة التالية إلا بعد إثبات أدوات الخطوة الحالية:

| الخطوة | ما يحدث | الأدوات |
|---|---|---|
| **1. الاتجاه** | الألوان والخط، وقصة الصفحة في مشاهد | Taste Skill |
| **2. الأساس** | صفحة كاملة ثابتة بالمحتوى الحقيقي | UI Skills، shadcn/ui، Lucide |
| **3. المكونات المميزة** | تفاصيل تخدم الأفكار التي اخترتها | Cult UI، React Bits، Galaxy، Embla |
| **4. الحركة** | الانتقالات ومشاهد التمرير | Motion Design، Motion، GSAP |
| **5. الصقل** | تجربة كل زر ونموذج | Make Interfaces Feel Better |
| **6. المراجعة** | تصوير كل قسم وإصلاح أضعف ما فيه | Impeccable، unslop-anything |

### ثم تثبت النتيجة

يقرأ الفاحص الكود الذي تستخدمه الصفحة فعلًا، ثم يفتحها على ثلاثة مقاسات. المكوّن المثبّت وغير المستخدم لا يُحسب. هذا رده على صفحة ثابتة طلب صاحبها حركة قوية:

</div>

```text
✗ page
  [still] اختار المستخدم حركة قوية، وأول شاشة ثابتة تمامًا بعد التحميل. أضف شيئًا من فكرته يتحرك وحده

✗ لم يكتمل: 14 من 14 أداة مثبتة. التصميم لم يجهز، فلا تسلّمه.
```

<div dir="rtl">

يكشف أيضًا الخط العربي الناقص، والأزرار المكسورة على سطرين، والروابط التي لا توصل لشيء، ومساحات اللمس الصغيرة، والتباين الضعيف.

## الصور المولّدة

إذا كانت عند الوكيل أداة صور، يستخدمها. وإلا يستخدم Nano Banana بمفتاح Gemini منك في المتغير <code dir="ltr">GEMINI_API_KEY</code>، وهو مدفوع بنحو 5 سنتات للصورة. ويفصل الصورة إلى طبقات تتحرك بسرعات مختلفة. هذا الجزء تجريبي.

## الحدود

- **الفاحص يقيس الحد الأدنى.** يثبت أن الأدوات استُخدمت وأن الصفحة سليمة، وجمال التصميم يحكم عليه نظرك.
- **بعض الوكلاء يتوقف قبل النهاية.** إذا لم يبدأ الرد الأخير بـ«✓ ناجح»، فقل له: كمّل.
- **تطبيقات الجوال** (Expo وSwift) تستخدم الأدوات التي تعمل عليها فقط، ويُفحص فيها الكود وحده.
- **العمل الكامل طويل** ويستهلك من رصيد الوكيل أكثر من طلب عادي.
- **النشر بإذنك:** لا ترفع المهارة شيئًا ولا تنشره من نفسها.

## الملفات

| الملف | المحتوى |
|---|---|
| [SKILL.md](skills/itqan-design/SKILL.md) | القواعد والأسئلة والمراحل |
| [steps.md](skills/itqan-design/references/steps.md) | الخطوات الست |
| [ideas.md](skills/itqan-design/references/ideas.md) | بنك الأفكار |
| [direction.md](skills/itqan-design/references/direction.md) | اختيار الاتجاه والصور |
| [tools.md](skills/itqan-design/references/tools.md) | دور كل أداة وحل التعارض بينها |
| [arabic.md](skills/itqan-design/references/arabic.md) | قواعد الخط والحركة للعربي |
| [scripts](skills/itqan-design/scripts) | الخطوات والفاحص وتوليد الصور |

تعليمات المهارة مكتوبة بالعربية، وترد بلغة المستخدم.

## الأدوات ورخصها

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

## الرخصة

المشروع مرخّص برخصة [MIT](LICENSE).

</div>
