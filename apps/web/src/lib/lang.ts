"use client";

import { useSyncExternalStore } from "react";

export type Lang = "en" | "sw";
const KEY = "tillcredit.lang";
const listeners = new Set<() => void>();

function subscribe(f: () => void): () => void {
  listeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", f);
  };
}

function current(): Lang {
  try {
    return localStorage.getItem(KEY) === "sw" ? "sw" : "en";
  } catch {
    return "en"; // storage is blocked
  }
}

export function setLang(l: Lang): void {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    return;
  }
  listeners.forEach((f) => f());
}

/** The farmer's language and its texts. */
export function useLang(): { lang: Lang; t: Texts } {
  const lang = useSyncExternalStore(subscribe, current, () => "en" as const);
  return { lang, t: texts[lang] };
}

const en = {
  title: "Farmer",
  intro:
    "Spend your season credit at an approved dealer. The pool pays the dealer for you. What you owe is taken from your harvest payment before the rest is sent to you.",
  connect: "Connect Freighter to see your credit line.",
  loading: "Loading…",
  heldBefore: "From your harvest, waiting for you:",
  heldAfter: "It could not be sent before because your wallet was not ready to receive it.",
  collect: "Collect my money",
  noLine: "You do not have a credit line yet. Your cooperative opens it for you. On testnet you can get a demo line here:",
  tryIt: "Try it",
  creditLeft: "Credit left",
  youOwe: "You owe",
  feeHint: (fee: string) => `${fee} fee on each purchase`,
  limit: "Season limit",
  spendBefore: "Spend before",
  repayBy: "Repay by",
  repayByHint: "Usually taken from your harvest before this",
  overdue: "Your debt is past its date. There is no extra fee, but talk to your cooperative: they can give you more time.",
  wallet: "Wallet",
  walletHint: "Harvest payouts arrive here",
  buy: "Buy inputs at a dealer",
  expired: "This season's line has expired. Purchases are closed until a new line is opened.",
  fromLink: "The shop was filled in from a link. Check the shop and the amount before you pay.",
  dealer: "Dealer address",
  amount: "Amount",
  receipt: "Receipt",
  receiptExample: "Receipt 0042 — 2 bags NPK 50kg, 1 bag urea",
  receiptHint: "Only a SHA-256 hash of this text is stored on-chain, as proof of the purchase.",
  notDealer: "This address is not an approved dealer.",
  pay: "Pay dealer from my credit",
  repayEarly: "Repay early",
  repayEarlyText: "Optional. Your debt is taken from your harvest sale anyway, but you can pay some or all of it now.",
  repay: "Repay",
  repayButton: "Repay from my wallet",
  purchases: "Purchases",
  noPurchases: "No purchases yet.",
  payments: "Harvest payments",
  noPayments: "No harvest payments yet.",
  lot: "Lot",
  received: "received",
  sold: "sold",
  levy: "levy",
  repaid: "repaid",
  weightTitle: "Is your weight right?",
  recorded: (kg: string) => `The cooperative recorded ${kg} kg for you.`,
  agreed: "You agreed with this.",
  youSaid: (kg: string) => `You said it should be ${kg} kg.`,
  yes: "Yes, this is right",
  no: "No, I delivered (kg)",
  dispute: "Say it is wrong",
  buyerSees: "The buyer sees your answer before paying.",
  unchecked: "",
};

export type Texts = typeof en;

// Written by the developers, not by a native speaker. Corrections are welcome.
const sw: Texts = {
  title: "Mkulima",
  intro:
    "Tumia mkopo wako wa msimu kwa muuzaji wa pembejeo aliyeidhinishwa. Mfuko unamlipa muuzaji kwa niaba yako. Deni lako hukatwa kwenye malipo ya mavuno kabla ya kiasi kinachobaki kutumwa kwako.",
  connect: "Unganisha Freighter ili kuona mkopo wako.",
  loading: "Inapakia…",
  heldBefore: "Pesa za mavuno yako zinazokusubiri:",
  heldAfter: "Hazikuweza kutumwa awali kwa sababu pochi yako haikuwa tayari kuzipokea.",
  collect: "Chukua pesa zangu",
  noLine: "Bado huna mkopo. Ushirika wako ndio unaokufungulia. Kwenye mtandao wa majaribio unaweza kupata mkopo wa mfano hapa:",
  tryIt: "Jaribu",
  creditLeft: "Mkopo uliobaki",
  youOwe: "Unadaiwa",
  feeHint: (fee) => `Ada ya ${fee} kwa kila ununuzi`,
  limit: "Kikomo cha msimu",
  spendBefore: "Tumia kabla ya",
  repayBy: "Lipa kabla ya",
  repayByHint: "Kwa kawaida hukatwa kwenye mavuno kabla ya tarehe hii",
  overdue: "Tarehe ya kulipa deni lako imepita. Hakuna ada ya ziada, lakini zungumza na ushirika wako: unaweza kukuongezea muda.",
  wallet: "Pochi",
  walletHint: "Malipo ya mavuno huingia hapa",
  buy: "Nunua pembejeo kwa muuzaji",
  expired: "Muda wa mkopo wa msimu huu umeisha. Huwezi kununua hadi mkopo mpya ufunguliwe.",
  fromLink: "Duka limejazwa kutoka kwenye kiungo. Hakiki duka na kiasi kabla ya kulipa.",
  dealer: "Anwani ya muuzaji",
  amount: "Kiasi",
  receipt: "Risiti",
  receiptExample: "Risiti 0042 — mifuko 2 ya NPK 50kg, mfuko 1 wa urea",
  receiptHint: "Maandishi haya hayahifadhiwi hadharani, ni alama yake (SHA-256) tu, kama uthibitisho wa ununuzi.",
  notDealer: "Anwani hii si ya muuzaji aliyeidhinishwa.",
  pay: "Mlipe muuzaji kwa mkopo wangu",
  repayEarly: "Lipa mapema",
  repayEarlyText: "Si lazima. Deni lako hukatwa kwenye mauzo ya mavuno, lakini unaweza kulipa sehemu au lote sasa.",
  repay: "Lipa",
  repayButton: "Lipa kutoka kwenye pochi yangu",
  purchases: "Ununuzi",
  noPurchases: "Bado hujanunua chochote.",
  payments: "Malipo ya mavuno",
  noPayments: "Bado hakuna malipo ya mavuno.",
  lot: "Fungu",
  received: "ulipokea",
  sold: "mauzo",
  levy: "tozo",
  repaid: "deni lililolipwa",
  weightTitle: "Je, uzito wako ni sahihi?",
  recorded: (kg) => `Ushirika umeandika kilo ${kg} kwa ajili yako.`,
  agreed: "Ulikubali uzito huu.",
  youSaid: (kg) => `Ulisema ni kilo ${kg}.`,
  yes: "Ndiyo, ni sahihi",
  no: "Hapana, nilileta (kilo)",
  dispute: "Sema si sahihi",
  buyerSees: "Mnunuzi huona jibu lako kabla ya kulipa.",
  unchecked: "Tafsiri hii bado haijakaguliwa na mzungumzaji wa Kiswahili. / This translation has not been checked by a native speaker yet.",
};

const texts: Record<Lang, Texts> = { en, sw };
