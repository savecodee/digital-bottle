import type { Lang } from "@/lib/drift";

export type Reason = "empty" | "long" | "slow" | "private" | "full" | "sea";

type Dict = {
  name: string;
  kicker: string;
  lede: string;
  ritual: string;
  write: string;
  draw: string;
  journal: string;
  journalLabel: string;
  langLabel: string;
  back: string;
  letter: string;
  placeholder: string;
  penLabel: string;
  penPlaceholder: string;
  caution: string;
  seal: string;
  sealing: string;
  leaving: string;
  sentTitle: string;
  sentBody: string;
  another: string;
  drawing: string;
  arrived: string;
  from: string;
  unsigned: string;
  passOn: string;
  shore: string;
  quietTitle: string;
  quietBody: string;
  sentHeading: string;
  foundHeading: string;
  emptySent: string;
  emptyFound: string;
  openLetter: string;
  fromJournal: string;
  track: string;
  voyageTitle: string;
  voyageLede: string;
  firstHand: string;
  nextHand: string;
  yourHand: string;
  pulled: string;
  report: string;
  reported: string;
  reportLimit: string;
  ownReport: string;
  continueNote: string;
  stillAdrift: string;
  reasons: Record<Reason, string>;
  tide: (n: number) => string;
  unread: (n: number) => string;
  opensLine: (n: number) => string;
  handsLine: (n: number) => string;
};

const ar: Dict = {
  name: "زجاجة رقمية",
  kicker: "بحر الرسائل",
  lede: "اكتب ما يصعب قوله وجهاً لوجه، ثم ارمِ الزجاجة. شخصٌ لا تعرفه سيجدها، ويكتب رسالة لشخصٍ آخر.",
  ritual: "تكتب · ترمي في البحر · غريب يكتب لمن يليه",
  write: "اكتب رسالة",
  draw: "التقط زجاجة",
  journal: "دفتر الشاطئ",
  journalLabel: "دفترك",
  langLabel: "English",
  back: "رجوع",
  letter: "الرسالة",
  placeholder: "اكتب كما لو أن أحداً سيقرأ هذا على شاطئ بعيد…",
  penLabel: "اسم على الزجاجة",
  penPlaceholder: "اختياري، أو اتركه فارغاً",
  caution: "البحر عام. لا تكتب اسماً حقيقياً، ولا بريداً، ولا رقماً.",
  seal: "أختم وأرمي",
  sealing: "تُختم الرسالة…",
  leaving: "الزجاجة تغادر الشاطئ",
  sentTitle: "صارت في الماء",
  sentBody: "ستصل إلى شخصٍ لا يعرفك. وإن شئت، كن أنت ذلك الشخص لزجاجة غيرك.",
  another: "اكتب أخرى",
  drawing: "موجة تحمل زجاجة نحو الشاطئ",
  arrived: "زجاجة وصلت إليك",
  from: "من",
  unsigned: "بلا اسم",
  passOn: "اكتب رسالتك لشخصٍ آخر",
  shore: "عُد إلى الشاطئ",
  quietTitle: "البحر هادئ من جهتك",
  quietBody: "كل الزجاجات التي تستطيع قراءتها وجدتها، أو أنها ما زالت رسائلك أنت. ارمِ واحدة، أو عُد لاحقاً.",
  sentHeading: "ما أرسلت",
  foundHeading: "ما وجدت",
  emptySent: "لم ترمِ زجاجة بعد.",
  emptyFound: "لم تجد زجاجة بعد.",
  openLetter: "افتح الرسالة",
  fromJournal: "من دفترك",
  track: "تتبع الرحلة",
  voyageTitle: "رحلة الزجاجة",
  voyageLede: "لا يظهر من فتحها. يظهر فقط من كتب الرسالة التالية.",
  firstHand: "أُلقيت",
  nextHand: "الإيد التالية",
  yourHand: "إيدك",
  pulled: "رُفعت من البحر",
  report: "أبلغ عن الرسالة",
  reported: "أُبلغت. لو حد تاني أبلغ، تخرج من البحر.",
  reportLimit: "أبلغت بما يكفي اليوم.",
  ownReport: "لا يبلغ المرء عن زجاجته.",
  continueNote: "هذه الرسالة تكمل الرحلة، وليست رداً على ما قبلها.",
  stillAdrift: "لسه في الماء",
  reasons: {
    empty: "اكتب سطراً واحداً على الأقل.",
    long: "الرسالة أطول من ورقة واحدة. قصّها قليلاً.",
    slow: "الزجاجة السابقة لم تبتعد بعد. انتظر لحظة.",
    private: "لا تضع بريداً أو رقماً. البحر ليس للعناوين.",
    full: "ألقيت ما يكفي في هذه الرحلة. التقط زجاجة غيرك.",
    sea: "تعذّر الوصول إلى البحر. حاول مرة أخرى.",
  },
  tide: (n) => {
    const num = n.toLocaleString("ar-EG");
    if (n === 0) return "البحر فارغ. كن أول من يرمي.";
    if (n === 1) return "رسالة واحدة تمشي على الماء";
    if (n === 2) return "رسالتان تمشيان على الماء";
    if (n <= 10) return `${num} رسائل تمشي على الماء`;
    return `${num} رسالة تمشي على الماء`;
  },
  unread: (n) => {
    const num = n.toLocaleString("ar-EG");
    if (n === 1) return "زجاجة لم تُفتح بعد";
    if (n === 2) return "زجاجتان لم تُفتحا";
    return `${num} بانتظارك`;
  },
  opensLine: (n) => {
    if (n <= 0) return "لسه في الماء";
    if (n === 1) return "وصلت لحد";
    if (n === 2) return "وصلت لشخصين";
    return `وصلت ${n.toLocaleString("ar-EG")} مرات`;
  },
  handsLine: (n) => {
    if (n <= 1) return "إيد واحدة في الرحلة";
    if (n === 2) return "إيدان في الرحلة";
    return `${n.toLocaleString("ar-EG")} إيد في الرحلة`;
  },
};

const en: Dict = {
  name: "Digital Bottle",
  kicker: "A sea of letters",
  lede: "Write what is hard to say in person, then throw it. A stranger finds the bottle, and writes one onward for someone else.",
  ritual: "You write · you throw · a stranger writes the next",
  write: "Write a letter",
  draw: "Pick up a bottle",
  journal: "Shore journal",
  journalLabel: "Journal",
  langLabel: "عربي",
  back: "Back",
  letter: "The letter",
  placeholder: "Write as if someone will read this on a far shore…",
  penLabel: "Name on the bottle",
  penPlaceholder: "Optional, or leave it blank",
  caution: "The sea is public. No real names, emails, or phone numbers.",
  seal: "Seal and throw",
  sealing: "Sealing the letter…",
  leaving: "The bottle is leaving the shore",
  sentTitle: "It is in the water",
  sentBody: "It will reach someone who does not know you. If you like, be that someone for a bottle that is not yours.",
  another: "Write another",
  drawing: "A wave is carrying a bottle in",
  arrived: "A bottle reached you",
  from: "From",
  unsigned: "Unsigned",
  passOn: "Write yours for someone else",
  shore: "Back to the shore",
  quietTitle: "The sea is quiet for you",
  quietBody: "You have already found every letter you can read, or the rest are still your own. Throw one, or come back later.",
  sentHeading: "Thrown",
  foundHeading: "Found",
  emptySent: "You have not thrown a bottle yet.",
  emptyFound: "You have not found a bottle yet.",
  openLetter: "Open letter",
  fromJournal: "From your journal",
  track: "Follow the voyage",
  voyageTitle: "The voyage",
  voyageLede: "Who opened it stays hidden. What you see is the hand that wrote next.",
  firstHand: "Cast",
  nextHand: "Next hand",
  yourHand: "Your hand",
  pulled: "Lifted out of the sea",
  report: "Report this letter",
  reported: "Reported. One more report and it leaves the sea.",
  reportLimit: "That is enough reports for today.",
  ownReport: "You cannot report your own bottle.",
  continueNote: "This letter continues the voyage. It is not a reply.",
  stillAdrift: "Still in the water",
  reasons: {
    empty: "Write at least one line.",
    long: "That is longer than one sheet. Shorten it a little.",
    slow: "The last bottle has not drifted off yet. Wait a moment.",
    private: "Leave out emails and phone numbers. The sea is not for addresses.",
    full: "You have thrown enough for this voyage. Pick up someone else’s.",
    sea: "The sea could not be reached. Try again.",
  },
  tide: (n) => {
    if (n === 0) return "The sea is empty. Throw the first letter.";
    if (n === 1) return "1 letter adrift";
    return `${n.toLocaleString("en")} letters adrift`;
  },
  unread: (n) => {
    if (n === 1) return "1 bottle still corked";
    return `${n.toLocaleString("en")} waiting for you`;
  },
  opensLine: (n) => {
    if (n <= 0) return "Still in the water";
    if (n === 1) return "Someone found it";
    return `Found ${n.toLocaleString("en")} times`;
  },
  handsLine: (n) => {
    if (n <= 1) return "One hand on this voyage";
    return `${n.toLocaleString("en")} hands on this voyage`;
  },
};

export function dict(lang: Lang): Dict {
  return lang === "ar" ? ar : en;
}

export function localeOf(lang: Lang) {
  return lang === "ar" ? "ar-EG" : "en";
}
