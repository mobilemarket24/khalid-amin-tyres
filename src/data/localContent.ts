import { sharjahOpeningHours } from "./business";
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
}

export interface LocalContent {
  sectionTitle: string;
  intro: string[];
  highlights: LocalHighlight[];
  closing: string;
}

const CLOSING_WHATSAPP =
  "Send your tyre or rim size on WhatsApp before you set off and we will confirm what is in stock at the Sharjah branch, so you only drive over once.";

const SHARJAH_CONTENT: Record<LocalPageKey, LocalContent> = {
  tyres: {
    sectionTitle: "Buying tyres at our Sharjah branch",
    intro: [
      "Our Sharjah branch sits in Industrial Area 4, which is why it ends up being the practical choice for a wide area rather than just the immediate neighbourhood. Drivers reach us from across Sharjah and from Ajman in a short run, and we regularly fit tyres for customers who drive over from Dubai — and occasionally from as far as Abu Dhabi — because the branch is easy to get in and out of without city-centre traffic.",
      `The branch is open from ${sharjahOpeningHours.opens} until ${sharjahOpeningHours.closes}, every day. That late closing matters more than it sounds: most tyre problems are noticed on the drive home, not at nine in the morning, and being open until ${sharjahOpeningHours.closes} means you can deal with a worn or damaged tyre the same evening instead of taking time off work. Fitting and wheel balancing are both carried out here in branch, so a tyre change is finished in one visit.`,
    ],
    highlights: [
      {
        title: `Open until ${sharjahOpeningHours.closes}`,
        text: `Come after work rather than taking time off — the Sharjah branch stays open until ${sharjahOpeningHours.closes}, seven days a week.`,
      },
      {
        title: "Stock checked first",
        text: "Message us your size and we confirm it is physically in the Sharjah branch before you make the trip.",
      },
      {
        title: "Fitted in one visit",
        text: "Tyre fitting and wheel balancing are done on site, so you leave with the job completed.",
      },
    ],
    closing: CLOSING_WHATSAPP,
  },

  rims: {
    sectionTitle: "Rims and alloy wheels in Sharjah",
    intro: [
      "Rims are less forgiving than tyres, because a wheel that looks right can still be wrong for your car. Bolt pattern (PCD), offset and centre bore all have to match, and getting one of them wrong means the wheel either will not mount or will not sit true. For that reason we always start from the car rather than the wheel: tell us the make, model and year and we work back to the sizes that actually fit it.",
      "The Sharjah branch in Industrial Area 4 serves customers from across the emirate and from Ajman, and a good share of our rim work is for SUVs and 4x4s on 18 to 22-inch wheels — the Land Cruiser, Patrol and similar models that are common on UAE roads. If you are changing rims and tyres at the same time, we can handle both in a single visit, which saves fitting the old tyres onto new wheels and then changing them again later.",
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
        title: "SUV and 4x4 sizes",
        text: "Strong coverage of the 18 to 22-inch fitments used on the SUVs most common here.",
      },
    ],
    closing:
      "Send your car make, model and year on WhatsApp and we will tell you which rim sizes fit, what we have at the Sharjah branch, and the price.",
  },

  alignment: {
    sectionTitle: "Wheel alignment at the Sharjah branch",
    intro: [
      "Alignment goes out of specification gradually, and in the UAE it usually happens for ordinary reasons: a kerb taken slightly too fast, a deep expansion joint on a highway, or simply accumulated kilometres on long inter-emirate drives. The symptoms are easy to miss at first — the car pulls gently to one side, the steering wheel sits slightly off centre when you are driving straight, or one edge of a tyre wears noticeably faster than the rest.",
      "That last symptom is the expensive one. A car driven out of alignment can wear the shoulder of a tyre away long before the rest of the tread is finished, which means replacing tyres early for no other reason. We carry out alignment at the Sharjah branch in Industrial Area 4, and it is worth having it checked whenever you fit new tyres so the new set starts its life wearing evenly.",
    ],
    highlights: [
      {
        title: "Signs to watch for",
        text: "Pulling to one side, an off-centre steering wheel, or uneven wear on one tyre edge.",
      },
      {
        title: "Check with new tyres",
        text: "Having alignment checked at fitting time protects the tread life of the new set.",
      },
      {
        title: "Open late",
        text: `Until ${sharjahOpeningHours.closes} daily, so an alignment check fits around a working day.`,
      },
    ],
    closing:
      "Message us on WhatsApp with your car model and we will confirm timing and price for a wheel alignment at the Sharjah branch.",
  },

  balancing: {
    sectionTitle: "Wheel balancing in Sharjah",
    intro: [
      "Balancing and alignment are often confused, but they fix different problems. Alignment is about the angles the wheels sit at; balancing is about weight distribution around each wheel. If a wheel is even slightly heavier on one side, that imbalance turns into a vibration once the wheel is spinning fast — which is why the classic symptom is a shake through the steering wheel or the seat that appears at around 80 to 120 km/h and fades when you slow down.",
      "Left alone, an unbalanced wheel does more than annoy. The vibration works on suspension components and bearings, and it scallops the tread in patches so the tyre becomes noisy and wears out early. Wheel balancing is carried out at our Sharjah branch in Industrial Area 4 and is done as a matter of course whenever we fit new tyres, so a fresh set runs smoothly from the first drive.",
    ],
    highlights: [
      {
        title: "Vibration at speed",
        text: "A shake that appears around 80 to 120 km/h and settles when you slow down usually means imbalance.",
      },
      {
        title: "Not the same as alignment",
        text: "Balancing corrects wheel weight distribution; alignment corrects wheel angles. Many cars need both.",
      },
      {
        title: "Done with every fitting",
        text: "New tyres fitted at the Sharjah branch are balanced as part of the job.",
      },
    ],
    closing:
      "If you feel a vibration at highway speed, message us on WhatsApp and we will check the balance at the Sharjah branch.",
  },
};

const DUBAI_CONTENT: Record<LocalPageKey, LocalContent> = {
  tyres: {
    sectionTitle: "Tyres in Dubai, open until 2 AM",
    intro: [
      "Our Dubai branch is on Al Manara Street in Al Quoz Industrial Area 1, and it keeps hours few tyre shops in the city match: open from 9:00 in the morning until 2:00 at night, every day. In the summer months that is not a gimmick. A lot of Dubai drivers simply prefer to get car jobs done after dark when the temperature drops, and plenty of people — shift workers, drivers who are on the road all day, anyone who picks up a puncture on the way home from a late dinner — need a tyre shop that is still open at midnight.",
      "Al Quoz sits in the middle of the city, a short drive from Sheikh Zayed Road and Al Khail Road, which keeps the branch within easy reach of Al Barsha, Jumeirah, Business Bay and Downtown. Dubai's roads also lean heavily towards performance and luxury cars on 19 to 22-inch wheels, so a large part of what we stock reflects that: Michelin Pilot Sport 4 S, Pirelli P Zero and Davanti DX640 in the low-profile sizes those cars use, alongside SUV and saloon fitments from Bridgestone and Yokohama.",
    ],
    highlights: [
      {
        title: "Open until 2 AM",
        text: "Nine in the morning until two at night, seven days a week — including the cooler summer evenings.",
      },
      {
        title: "Central Al Quoz",
        text: "Quick to reach from Sheikh Zayed Road, Al Khail Road and the neighbourhoods around them.",
      },
      {
        title: "Performance sizes",
        text: "Low-profile 19 to 22-inch fitments for the sports and luxury cars common on Dubai roads.",
      },
    ],
    closing:
      "Send your tyre size on WhatsApp — even late at night — and we will confirm what is in stock at the Dubai branch and the price before you set off.",
  },

  rims: {
    sectionTitle: "Rim upgrades in Dubai",
    intro: [
      "Most rim enquiries we get in Dubai are upgrades: moving from a factory 18 or 19-inch wheel to a 20 or 22-inch design. Done properly, it changes the look of a car completely. Done carelessly, it upsets the speedometer, rubs the wheel arches on full lock, or leaves the car riding on a tyre so thin it cracks a rim on the first pothole. The key is keeping the overall rolling diameter close to the original, which means a larger rim has to be paired with a lower-profile tyre in the right size.",
      "We work that out with you before anything is fitted. Tell us the car, the rim size you have in mind and how you use it — daily commuting on Sheikh Zayed Road is a different brief from weekend trips out to the desert — and we will suggest wheel and tyre combinations that suit it. Because the Dubai branch in Al Quoz is open until 2 AM, you can come in for the fitting after work rather than losing a day to it.",
    ],
    highlights: [
      {
        title: "Rolling diameter kept",
        text: "Larger rims paired with the right lower-profile tyre, so the speedometer and handling stay accurate.",
      },
      {
        title: "Clearance checked",
        text: "We check arch and brake clearance so the new wheels do not rub on full steering lock.",
      },
      {
        title: "Fitted after work",
        text: "Open until 2 AM, so a full wheel and tyre change does not cost you a working day.",
      },
    ],
    closing:
      "Message us on WhatsApp with your car model and the rim size you are considering, and we will tell you what fits and what it costs at the Dubai branch.",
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
