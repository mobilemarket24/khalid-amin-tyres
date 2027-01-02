type SearchCopy = {
  next: string;
  tip: string;
};

// The catalogue supplies the offer. These tips describe how to identify a tyre,
// even if the specific models listed at the branch change.
const copy: Partial<Record<string, { en: SearchCopy; ar: SearchCopy }>> = {
  nexen: {
    en: {
      next: "Check your Nexen model code and fitting time with Al Quoz.",
      tip: "The lowest Nexen set price may be for a different size. For an N’Priz AH8 in 235/45R17, filter by that size and ask each branch for the same quantity.",
    },
    ar: {
      next: "أكّد رمز الموديل وموعد التركيب مع فرع القوز.",
      tip: "قد يخصّ أقل سعر لطقم نكسن مقاساً آخر. إذا كنت تبحث عن AH8 بمقاس 235/45R17، اختر هذا المقاس واطلب من الفرعين سعر الكمية نفسها.",
    },
  },
  bridgestone: {
    en: {
      next: "Ask Al Quoz to confirm the production year for each tyre.",
      tip: "Two 19-inch Potenza tyres can have different profiles. If your sidewall reads 235/35R19, include the 35 when asking for a quote to distinguish it from 235/40R19.",
    },
    ar: {
      next: "اسأل فرع القوز عن سنة إنتاج كل إطار في الطقم.",
      tip: "عند طلب سعر بوتنزا لجنط 19 إنش، اذكر الرقم الذي يلي الشرطة المائلة. فمقاس 235/35R19 يختلف عن 235/40R19 رغم تطابق العرض وقطر الجنط.",
    },
  },
  continental: {
    en: {
      next: "Send Al Quoz a sidewall photo to check the exact version.",
      tip: "If your EcoContact 6 Q tyres are wider at the rear, send both sizes. Ask for a total covering two fronts and two rears before comparing set prices.",
    },
    ar: {
      next: "أرسل صورة لجانب الإطار إلى فرع القوز لتحديد النسخة.",
      tip: "إذا كانت إطارات إيكو كونتاكت 6 كيو الخلفية أعرض من الأمامية، فأرسل المقاسين واطلب المجموع لإطارين أماميين وإطارين خلفيين قبل مقارنة أسعار الأطقم.",
    },
  },
  michelin: {
    en: {
      next: "Ask Al Quoz to check the size and Run Flat marking.",
      tip: "If your tyre says Energy XM2+, include the plus sign in your message. Send the full size and the number of tyres you need for a fitted quote.",
    },
    ar: {
      next: "أكّد المقاس ووجود علامة ران فلات مع فرع القوز.",
      tip: "إذا كان اسم الموديل على الإطار إنرجي إكس إم 2 بلس، اكتب علامة الجمع أيضاً في رسالتك. أرسل المقاس كاملاً والعدد المطلوب لمعرفة السعر مع التركيب.",
    },
  },
  dunlop: {
    en: {
      next: "Confirm your pattern code and fitted price with Al Quoz.",
      tip: "For a Blue Response TG EV replacement, include the code after the size. For example, in 215/65R16 98H, the branch needs 98H to check the load and speed ratings.",
    },
    ar: {
      next: "أكّد رمز النقشة والسعر مع التركيب في فرع القوز.",
      tip: "لطلب إطار بلو ريسبونس TG EV، أرسل الرمز الذي يلي المقاس. مثلاً، إذا كان المقاس 215/65R16 ويليه 98H، فالرمز يحدّد مؤشر الحمولة وفئة السرعة.",
    },
  },
  goodyear: {
    en: {
      next: "Check the rim diameter with Al Quoz before booking fitting.",
      tip: "For an EfficientGrip quote, check the first three digits as well as the rim size. Both 205/60R16 and 215/60R16 use a 16-inch rim, but the widths differ.",
    },
    ar: {
      next: "تأكّد من مقاس الجنط مع فرع القوز قبل حجز التركيب.",
      tip: "لطلب سعر إفيشنت غريب، راجع أول ثلاثة أرقام من المقاس. فالإطاران 205/60R16 و215/60R16 يختلفان في العرض رغم أن قطر الجنط في الحالتين 16 إنش.",
    },
  },
  pirelli: {
    en: {
      next: "Ask Al Quoz to match your tyre’s original equipment markings.",
      tip: "Comparing P Zero PZ4 sets? If your front and rear sizes differ, ask the branch to list the size, quantity and production year for each axle on the same quote.",
    },
    ar: {
      next: "أرسل رموز اعتماد الإطار لفرع القوز لمطابقة النسخة.",
      tip: "عند مقارنة أطقم بي زيرو PZ4 بمقاسين مختلفين للأمام والخلف، اطلب من الفرع تدوين المقاس والعدد وسنة الإنتاج لكل محور في عرض سعر واحد.",
    },
  },
  yokohama: {
    en: {
      next: "Ask Al Quoz to check the full size and load rating.",
      tip: "Need four BluEarth ES32 tyres in 195/65R15? If the listing shows only a single tyre price, ask the branch to confirm four in that size and quote the full set.",
    },
    ar: {
      next: "أكّد المقاس الكامل ومؤشر الحمولة مع فرع القوز.",
      tip: "تحتاج إلى أربعة إطارات بلو إيرث ES32 بمقاس 195/65R15؟ إذا ظهر سعر الإطار الواحد فقط، فاسأل الفرع عن توفّر أربعة بهذا المقاس وسعر الطقم كاملاً.",
    },
  },
};

export function brandSearchCopy(slug: string, ar: boolean) {
  return copy[slug]?.[ar ? "ar" : "en"];
}
