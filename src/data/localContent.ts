import { sharjahOpeningHours } from "./business";
import { getWhatsAppUrl } from "../utils/whatsapp";
// محتوای محلی یکتا برای صفحات شعبه‌ها (شارجه و دبی).
//
// شارجه: Industrial Area 4، ساعت ۹ صبح تا ۱۱ شب، مشتریان از سراسر شارجه، عجمان
// و بخشی از دبی و ابوظبی.
// دبی: Al Manara Street در Al Quoz Industrial Area 1، ساعت ۹ صبح تا ۲ بامداد.
//
// متن هر شعبه عمداً از زاویه‌ی متفاوتی نوشته شده تا صفحات دو شهر برای یک سرویس
// تکراریِ هم حساب نشوند.

export type BranchKey = "sharjah" | "dubai";
export type LocalPageKey = "tyres" | "rims" | "alignment" | "balancing";

export interface LocalHighlight {
  title: string;
  text: string;
  href?: string;
}

export interface LocalContent {
  sectionTitle: string;
  intro: string[];
  highlights: LocalHighlight[];
  closing: string;
  closingHref?: string;
}

const CLOSING_WHATSAPP =
  "Send your tyre or rim size on WhatsApp before you set off and we will confirm what is in stock at the Sharjah branch, so you only drive over once.";

const SHARJAH_CONTENT: Record<LocalPageKey, LocalContent> = {
  tyres: {
    sectionTitle: "Can I get a price for two tyres before driving to Industrial Area 4?",
    intro: [
      "Yes. Send our Sharjah team a photo of the size on your tyre. Say whether you need a front or rear pair, especially if the sizes differ.",
      "Ask for the pair price. It may differ from half the price of a four-tyre offer.",
    ],
    highlights: [
      {
        title: "Compare 225/40R19 tyres",
        href: "/tyres/size/225-40r19/#options;branch=sharjah&compare=all",
        text: "Check the model, production year, load index and speed rating for this example size.",
      },
      {
        title: "Check both tyres",
        text: "Confirm that two matching tyres are available in Sharjah before you travel.",
      },
      {
        title: "What the quote should include",
        href: "#sharjah-tyre-quote",
        text: "Ask for the price of both tyres, fitting, balancing and the final total including applicable VAT.",
      },
    ],
    closing: "WhatsApp Sharjah for a two-tyre quote ↗",
    closingHref: getWhatsAppUrl("sharjah", "Hi Sharjah team, I need 2 tyres. Size __, front or rear __. Can you confirm availability, model, production year, load index and speed rating? Please quote the total for both including fitting, balancing and applicable VAT."),
  },

  rims: {
    sectionTitle: "Rims and alloy wheels in Sharjah",
    intro: [
      "Rims are less forgiving than tyres, because a wheel that looks right can still be wrong for your car. Bolt pattern (PCD), offset and centre bore all have to match, and getting one of them wrong means the wheel either will not mount or will not sit true. For that reason we always start from the car rather than the wheel: tell us the make, model and year and we work back to the sizes that actually fit it.",
      "Compare the total for four rims before you decide. If a listing shows a single-rim price, ask our Industrial Area 4 team to confirm how many are available. For a tyre and rim package, send your current tyre size and ask for an itemised quote.",
    ],
    highlights: [
      {
        title: "Fitment checked first",
        text: "We confirm PCD, offset and centre bore against your car before anything is ordered or fitted.",
      },
      {
        title: "Rims and tyres together",
        text: "Change both in one visit instead of paying to mount tyres twice.",
      },
      {
        title: "Need another diameter?",
        text: "Use the rim size request above to ask our Sharjah team about other options for your car.",
      },
    ],
    closing:
      "Send your car make, model and year on WhatsApp and we will tell you which rim sizes fit, what we have at the Sharjah branch, and the price.",
  },

  alignment: {
    sectionTitle: "What does a wheel alignment check cover in Sharjah?",
    intro: [
      "At our Industrial Area 4 workshop, ask to see how the four wheel readings compare with the factory specifications for your car. If a reading is outside the specified range, the technician can explain which angles are adjustable before you approve any work.",
      "If you are changing tyres, show us the worn edges before the old set comes off. Mention any recent suspension work. This helps the team decide what to check during the same visit.",
    ],
    highlights: [
      {
        title: "Check the total for your car",
        href: "#branch-guide",
        text: "Choose your vehicle category in the price list. The same-visit adjustment total already includes the check.",
      },
      {
        title: "Is the steering wheel vibrating?",
        href: "/wheel-balancing-sharjah/",
        text: "Note when the vibration starts and whether you feel it through the steering wheel or seat. Ask the team about balancing.",
      },
      {
        title: "Changing tyres too?",
        href: "/tyres-sharjah/",
        text: "Compare tyre prices for your size. Ask for the fitting and alignment costs separately before confirming your visit.",
      },
    ],
    closing:
      `The Sharjah branch is open until ${sharjahOpeningHours.closes} daily. Confirm a workshop slot before travelling to First Industrial Street.`,
  },

  balancing: {
    sectionTitle: "Do I need to balance all four wheels if my steering wheel vibrates?",
    intro: [
      "Not necessarily. Vibration alone does not confirm an imbalance. Tyre or wheel damage and other faults may also need inspection.",
      "Ask our Sharjah Industrial Area 4 team to check the cause before deciding how many wheels need balancing.",
    ],
    highlights: [
      {
        title: "Wheel balancing",
        text: "Balancing corrects uneven weight distribution in the tyre and rim assembly.",
      },
      {
        title: "Wheel alignment",
        text: "Alignment adjusts wheel angles. Ask for a separate price if an alignment check is recommended.",
      },
      {
        title: "Recent tyre work",
        text: "Tell the team if the vibration started before or after a tyre change or puncture repair.",
      },
    ],
    closing:
      "Before agreeing to the work, confirm which wheels are covered and the total payable.",
  },
};

const DUBAI_CONTENT: Record<LocalPageKey, LocalContent> = {
  tyres: {
    sectionTitle: "Visiting our Al Quoz tyre shop",
    intro: [
      "Find us on Al Manara Street in Al Quoz Industrial Area 1. On Google Maps, look for Al Faris Al Malaki Tyres Trading LLC. The shop is open daily from 9 AM to 2 AM. For a late visit, ask the team when they can start fitting your tyres.",
      "A photo of the full sidewall helps us quote the right version. If you have different sizes on the front and rear, send a photo of each and tell us how many tyres you need.",
    ],
    highlights: [
      {
        title: "At the shop",
        text: "Fitting and balancing are included in the tyre price. Ask separately for a wheel alignment quote.",
      },
      {
        title: "At your location",
        text: "Send your Dubai location and parking access details to confirm the mobile fitting fee and arrival time.",
      },
      {
        title: "Before you collect",
        text: "Ask us to confirm the model, production year and quantity for your order, especially if you need a matching set of four.",
      },
    ],
    closing:
      "Contact the Al Quoz team on WhatsApp to confirm your tyres and fitting time.",
  },

  rims: {
    sectionTitle: "How much is a set of four alloy wheels in Al Quoz?",
    intro: [
      "Check the unit beside each design. If the listing shows a price per rim, ask the Al Quoz 1 team to confirm four matching wheels in that finish. For a package, ask for the rims, tyres and fitting on separate lines so you can compare like for like.",
      "Two wheels with the same diameter and bolt pattern can have different widths and offsets. Send the design code, your vehicle’s year and trim, and the tyre size on each axle. Ask us to check the centre bore, load rating and brake clearance before fitting.",
    ],
    highlights: [
      {
        title: "Compare rim designs",
        href: "/rims/",
        text: "Filter by diameter, bolt pattern and finish. Keep the wheel code for your quote.",
      },
      {
        title: "Considering 24-inch wheels?",
        href: "/rims/24-inch/",
        text: "Compare finishes and check the wheel dimensions against the specification for your exact vehicle.",
      },
      {
        title: "Adding tyres in Dubai?",
        href: "/tyres-dubai/",
        text: "Check the approved tyre sizes for the new wheels before comparing fitted prices.",
      },
    ],
    closing:
      "For an in-person fitment check, confirm the design code and your visit time with the Al Quoz 1 branch on Al Manara Street.",
  },

  alignment: {
    sectionTitle: "Wheel alignment for Dubai roads",
    intro: [
      "Dubai's highways run at 100 to 140 km/h for long stretches, and at those speeds alignment stops being a tyre-wear issue and becomes a stability one. A car that is slightly out of alignment can feel nervous at highway speed, wander in its lane, or need constant small steering corrections that are tiring over a long drive. Speed bumps in residential communities, rough patches around road works and the occasional kerb in a tight car park are the usual causes.",
      "An alignment adjusts three angles: toe, which is whether the wheels point straight ahead or slightly towards or away from each other; camber, the inward or outward tilt of the wheel; and caster, which affects how the steering self-centres. Getting toe right matters most for tyre life, while camber and caster shape how the car feels. We carry out alignment at the Dubai branch in Al Quoz, and with the branch open until 2 AM it is easy to fit in on the way home.",
    ],
    highlights: [
      {
        title: "Highway stability",
        text: "Correct alignment keeps the car settled and tracking straight at Dubai highway speeds.",
      },
      {
        title: "Toe, camber, caster",
        text: "All three angles are checked and set, not just the steering wheel centred.",
      },
      {
        title: "Late appointments",
        text: "Open until 2 AM, so alignment can be done after your working day.",
      },
    ],
    closing:
      "Send us your car model on WhatsApp and we will confirm a time and price for a wheel alignment at the Dubai branch.",
  },

  balancing: {
    sectionTitle: "Wheel balancing at the Dubai branch",
    intro: [
      "Wheel balance matters more on the cars Dubai drives. Large-diameter wheels with low-profile tyres have very little sidewall to soak up an imbalance, so a difference of a few grams that a small hatchback would hide comes straight through the steering wheel on a car riding on 21-inch rims. Add sustained speeds on Sheikh Zayed Road and Emirates Road, and an imbalance that is barely noticeable in town can become a steady vibration on the highway.",
      "Balance is not a one-off job. It is worth rechecking after a puncture repair, after hitting a deep pothole hard enough to feel it, whenever tyres are rotated, and of course every time a new tyre is fitted. At the Dubai branch in Al Quoz we balance every tyre we fit as standard, and we are open until 2 AM if a vibration appears on your drive home.",
    ],
    highlights: [
      {
        title: "Low-profile sensitive",
        text: "Big wheels and thin sidewalls transmit even small imbalances straight to the steering.",
      },
      {
        title: "When to recheck",
        text: "After a puncture repair, a hard pothole hit, a tyre rotation or any new tyre fitting.",
      },
      {
        title: "Balanced as standard",
        text: "Every tyre fitted at the Dubai branch is balanced as part of the job.",
      },
    ],
    closing:
      "If a vibration shows up at highway speed, message us on WhatsApp and bring the car to the Dubai branch — we are open until 2 AM.",
  },
};

const LOCAL_CONTENT: Record<BranchKey, Record<LocalPageKey, LocalContent>> = {
  sharjah: SHARJAH_CONTENT,
  dubai: DUBAI_CONTENT,
};

export function getLocalContent(branch: BranchKey, key: LocalPageKey): LocalContent | null {
  return LOCAL_CONTENT[branch]?.[key] ?? null;
}
