// Eight workshop services. Vehicle specialisms describe who we work with, not extra jobs.
export type TextPair = [string, string];
type Repair = {
  slug: string;
  icon: string;
  name: TextPair;
  heading: TextPair;
  summary: TextPair;
  question: TextPair;
  answer: TextPair;
  prompt: TextPair;
};
export const workshopPath = "/car-service-dubai/";
export const repairs: Repair[] = [
  {
    slug:"engine-repair", icon:"engine",
    name:["Engine repair","إصلاح المحرك"],
    heading:["Engine repair & overhaul","إصلاح المحرك وتوضيبه"],
    summary:["Our Al Quoz team handles engine repairs and complete overhauls. Describe the concern so we can plan the first inspection.",
      "يتولى فريق ورشتنا في القوز إصلاح المحركات وتوضيبها بالكامل. أخبرنا بما لاحظته لنحدد الفحص الأولي المناسب."],
    question:["Does an engine noise mean I need a full overhaul?","هل يعني صوت المحرك أنني بحاجة إلى توضيب كامل؟"],
    answer:["A noise alone cannot establish the scope of work. Tell us whether it appears on a cold start or after the engine warms up. We can discuss repair options after inspection.",
      "لا يكفي الصوت وحده لتحديد حجم الإصلاح. اذكر إن كان يظهر عند التشغيل البارد أو بعد ارتفاع حرارة المحرك إلى المستوى المعتاد. نناقش الخيارات بعد الفحص."],
    prompt:["When did the issue start? Include the mileage and any recent work.","متى ظهرت المشكلة؟ اذكر المسافة المقطوعة وأي إصلاحات حديثة."]
  },
  {
    slug:"gearbox-repair", icon:"gear",
    name:["Gearbox repair","إصلاح القير"],
    heading:["Gearbox repair","إصلاح ناقل الحركة"],
    summary:["For a delayed shift, a jolt when changing gears or a transmission warning, tell our Dubai workshop what happened and when.",
      "إذا لاحظت تأخراً أو نتعة عند تبديل السرعات أو ظهرت رسالة تحذير للقير، صف لفريقنا في دبي متى حدث ذلك."],
    question:["What helps the team plan a gearbox inspection?","ما المعلومات المفيدة قبل فحص القير؟"],
    answer:["Tell us which gear was involved and whether the vehicle was cold or warm. If you have a previous inspection report, you can share it in WhatsApp.",
      "اذكر الغيار الذي ظهرت فيه المشكلة وما إذا كانت السيارة باردة أو بعد فترة من القيادة. يمكنك مشاركة تقرير فحص سابق عبر واتساب."],
    prompt:["Which shift felt different? Was there a message on the dash?","عند أي غيار لاحظت الفرق؟ هل ظهرت رسالة على الشاشة؟"]
  },
  {
    slug:"suspension", icon:"spring",
    name:["Suspension & shocks","التعليق والمساعدات"],
    heading:["Suspension & shock absorbers","نظام التعليق والمساعدات"],
    summary:["Request a front suspension or shock absorber check in Al Quoz. Describe any knocking, changes in ride comfort or uneven tyre wear.",
      "اطلب فحص مقدمة السيارة ونظام التعليق والمساعدات في القوز. صف أي طقطقة أو تغيّر في راحة القيادة أو تآكل غير متساوٍ للإطارات."],
    question:["Can I ask about wheel alignment at the same visit?","هل يمكن طلب ضبط الزوايا في الزيارة نفسها؟"],
    answer:["Yes. Include both requests and tell us if you recently changed tyres or suspension parts. The workshop will confirm which checks can be arranged together.",
      "نعم. اذكر الطلبين وأخبرنا إن كنت قد بدلت الإطارات أو بعض قطع التعليق مؤخراً. تؤكد الورشة الفحوصات التي يمكن تنسيقها في الزيارة نفسها."],
    prompt:["Where do you hear the sound? Mention recent tyre or suspension work.","من أي جهة يأتي الصوت؟ اذكر آخر أعمال الإطارات أو التعليق."]
  },
  {
    slug:"ac-repair", icon:"cold",
    name:["A/C repair & recharge","إصلاح المكيّف وشحنه"],
    heading:["Car A/C repair & recharge","إصلاح مكيّف السيارة وشحنه"],
    summary:["Ask our Dubai team about cooling problems, airflow, A/C repair and refrigerant recharge for your model.",
      "تواصل مع ورشتنا في دبي بخصوص ضعف التبريد أو تدفق الهواء أو إصلاح المكيّف وشحن غاز التبريد لسيارتك."],
    question:["Can you quote a recharge before the visit?","هل يمكن معرفة سعر شحن المكيّف قبل الزيارة؟"],
    answer:["The model and year help the team check refrigerant requirements. Weak cooling may need further inspection, so ask us to confirm the scope and any diagnostic charge.",
      "يساعدنا الموديل وسنة الصنع في تحديد متطلبات غاز التبريد. قد يحتاج ضعف التبريد إلى فحص إضافي، لذا اسأل عن نطاق العمل وأي رسوم للفحص."],
    prompt:["Is cooling weak all the time or intermittent? Which vents are affected?","هل ضعف التبريد مستمر أم متقطع؟ وأي فتحات تتأثر؟"]
  },
  {
    slug:"brakes", icon:"brake",
    name:["Brake pads & discs","فحمات وأقراص الفرامل"],
    heading:["Brake pads & discs","فحمات وأقراص الفرامل"],
    summary:["Request an inspection or a quote for front or rear brake pads and discs from the Al Quoz workshop.",
      "اطلب فحص الفرامل أو عرض سعر لفحمات وأقراص الفرامل الأمامية أو الخلفية من فريقنا في القوز."],
    question:["Why does my exact model matter for brake pricing?","لماذا تحتاجون إلى فئة السيارة لتسعير الفرامل؟"],
    answer:["Brake components can vary between trims. Mention the engine or trim if known and whether you need the front, rear or both axles. We’ll confirm the parts and labour involved.",
      "قد تختلف قطع الفرامل بين فئات السيارة. اذكر المحرك أو الفئة إن كنت تعرفها وحدد إن كان الطلب للأمام أو الخلف أو كليهما. نوضح لك القطع المطلوبة وأجرة العمل."],
    prompt:["Front, rear or unsure? Describe any noise or vibration.","الفرامل الأمامية أم الخلفية أم غير متأكد؟ صف أي صوت أو اهتزاز."]
  },
  {
    slug:"oil-filter", icon:"oil",
    name:["Oil & filter change","تغيير الزيت والفلتر"],
    heading:["Engine oil & filter change","تغيير زيت المحرك والفلتر"],
    summary:["Ask for an engine oil and filter quote matched to your car, engine and model year at our Dubai workshop.",
      "اطلب من ورشتنا في دبي عرض سعر لتغيير زيت المحرك والفلتر وفق نوع السيارة ومواصفات المحرك وسنة الصنع."],
    question:["What should an oil change quote include?","ماذا يشمل عرض تغيير الزيت؟"],
    answer:["Ask the workshop to confirm oil specification and quantity, the matching filter and labour. If a larger scheduled service is due, mention that in your request.",
      "اطلب تأكيد مواصفات الزيت وكميته والفلتر المناسب وأجرة التغيير. إذا حان موعد صيانة دورية أشمل، اذكر ذلك في طلبك."],
    prompt:["Engine size, current mileage and last oil change, if known.","سعة المحرك والمسافة الحالية وآخر تغيير للزيت إن عُرف."]
  },
  {
    slug:"electrical-diagnostics", icon:"battery",
    name:["Electrical & diagnostics","الكهرباء وفحص الكمبيوتر"],
    heading:["Auto electrical & diagnostics","كهرباء السيارات وفحص الكمبيوتر"],
    summary:["Request electrical fault diagnosis or a computer scan in Al Quoz for a warning light, a starting issue or an intermittent electrical problem.",
      "اطلب تشخيص عطل كهربائي أو فحص كمبيوتر في القوز عند ظهور إشارة تحذير أو صعوبة تشغيل أو مشكلة كهربائية متقطعة."],
    question:["Can I send a photo of my dashboard?","هل يمكنني إرسال صورة للوحة العدادات؟"],
    answer:["Yes. After you open WhatsApp, attach a clear photo of the warning. Include the exact wording and when it appeared, plus any existing scan report.",
      "نعم. بعد فتح واتساب أرفق صورة واضحة للتحذير. اذكر نص الرسالة ووقت ظهورها وأضف تقرير فحص سابقاً إن توفر."],
    prompt:["What warning or message appeared? Does it come and go?","ما الإشارة أو الرسالة التي ظهرت؟ وهل تختفي ثم تعود؟"]
  },
  {
    slug:"scheduled-maintenance", icon:"calendar",
    name:["Periodic service","الصيانة الدورية"],
    heading:["Scheduled car servicing","الصيانة الدورية الشاملة"],
    summary:["Plan a full periodic service with the Al Quoz team. Send your mileage and service history to discuss the work due for your vehicle.",
      "نسّق الصيانة الدورية الشاملة مع فريق القوز. أرسل المسافة المقطوعة وسجل الصيانة لمناقشة الأعمال المستحقة لسيارتك."],
    question:["How do you decide what is due at my mileage?","كيف تحددون الصيانة المستحقة حسب المسافة؟"],
    answer:["Share the date and mileage of the last service. The team can compare the work already completed with your model’s service schedule and outline the parts and labour to quote.",
      "أرسل تاريخ الصيانة الأخيرة وقراءة العداد حينها. يراجع الفريق ما تم إنجازه مقارنة بجدول صيانة الموديل ليحدد القطع والأعمال المطلوبة للتسعير."],
    prompt:["Current mileage, date of last service and any previous work.","قراءة العداد وتاريخ آخر صيانة وأي أعمال سابقة."]
  }
];

export const symptoms = [
  ["wheel","Steering vibration","رجّة في المقود"],
  ["brake","Brake noise","صوت عند الفرملة"],
  ["cold","Weak A/C","ضعف التبريد"],
  ["battery","Hard to start","صعوبة التشغيل"],
  ["engine","Warning light","لمبة تحذير"],
  ["gear","Rough gear shifts","نتعة في القير"],
  ["spring","Knocking over bumps","طقطقة عند المطبات"],
  ["more","Other problem","مشكلة أخرى"]
] as const;
