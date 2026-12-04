// The method in depth, used by /how-it-works (visible steps and HowTo JSON-LD read the same array).
// Rules: no lookback window or month range, CRM connect is coming soon, CSV or Excel works today.

export type MethodStep = {
  id: string;
  name: string; // h3 and HowToStep name
  text: string; // one-paragraph summary, also the HowToStep text
  detail: string[]; // extra visible paragraphs
  sample: { label: string; value: string }[]; // fictional fragment from the Meridian Pay sample review
};

export const METHOD: MethodStep[] = [
  {
    id: "clean",
    name: "We clean the data first",
    text: "Duplicates, test records, internal accounts and anyone you have told us to leave out come off the list before any research starts.",
    detail: [
      "An export from any CRM carries noise: the same company entered three times, a test account from the sales team, a deal reopened under a new name. If that noise stays in, the research is spent on the wrong rows.",
      "We also take out every account you name before we start: live customers, open deals, opt-outs and anyone you chose to stop working with.",
    ],
    sample: [
      { label: "Rows received", value: "Lost deals and churned accounts, one export" },
      { label: "Taken out", value: "Duplicates, test records, two open deals, one opt-out" },
    ],
  },
  {
    id: "identity",
    name: "We confirm who each company is today",
    text: "Renames, mergers, acquisitions and closures are checked, so every account is matched to the right company and not a namesake.",
    detail: [
      "A company that left you may have been bought, renamed or folded into a group. Two firms in the region may share a name, or be spelt differently in Arabic and English.",
      "If we cannot confirm who a company is, we hold it for review rather than guess. Research on the wrong company is worse than none.",
    ],
    sample: [
      { label: "In your CRM", value: "Tamrah Logistics LLC" },
      { label: "Today", value: "Same company, same website, new head of sales" },
    ],
  },
  {
    id: "reason",
    name: "We find the real reason, from two witnesses",
    text: "What the notes say, and how the deal or account actually behaved. When both agree, the reason is confirmed. When they do not, we say so.",
    detail: [
      "The loss reason in a CRM is usually one line from a dropdown, picked on the day. It is one witness. The second is behaviour: for a customer, usage, tenure, support history and how it cancelled; for a deal, the stage it reached, how it moved and when it went quiet.",
      "Each reason is marked confirmed, likely, probable or unknown, with how we know. That is how sure we are about our reading. It is not the chance of winning the account back.",
    ],
    sample: [
      { label: "The notes say", value: "Price. Went with a cheaper rival." },
      { label: "The deal shows", value: "Asked twice for a revised quote, then went quiet the week the rival signed" },
      { label: "Reason", value: "Price, confirmed" },
    ],
  },
  {
    id: "changed",
    name: "We check what has changed since",
    text: "A signal counts only if it is dated after the loss, is about the right company and answers the reason they left.",
    detail: [
      "We look for changes such as funding, hiring, a new leader, expansion, a launch, news about the rival they chose, and what you have shipped since. Each one is dated and sourced.",
      "A funding round is interesting. A funding round that answers the reason they said no is a reason to call. Signals that fail any of the three tests are left out.",
    ],
    sample: [
      { label: "18 Nov 2026", value: "Their chosen rival raised its fee for logistics merchants" },
      { label: "2 Sep 2026", value: "You shipped multi-currency settlement, which they asked for" },
    ],
  },
  {
    id: "piles",
    name: "Every account goes in one pile, with an owner and a next check date",
    text: "Each account lands in exactly one pile, such as Winnable now, Find out first or Watch, with an owner on your team and a date for the next check.",
    detail: [
      "One list, every account accounted for. Nothing sits in a spreadsheet tab that nobody opens again.",
      "Accounts that are not ready are parked with a reason and a date, so the moment a buyer said to come back is not missed.",
    ],
    sample: [
      { label: "Pile", value: "Winnable now" },
      { label: "Owner", value: "Layla Mansour" },
      { label: "Next check", value: "16 Dec 2026" },
    ],
  },
  {
    id: "rehearse",
    name: "We rehearse the first call",
    text: "For the accounts worth calling, we run the opening past a simulated buying committee and list the likely objections, each with a starting answer.",
    detail: [
      "The first call after a loss is the one that decides whether there is a second. We test the opening line against the people likely to be in the room, such as the finance lead and the head of the team that would use you.",
      "You get the opening line, who to call, what to ask and the objections to expect, so your team does not start cold.",
    ],
    sample: [
      { label: "Objection", value: "\"We are locked in with the rival.\"" },
      { label: "Starting answer", value: "Ask when their term ends, and offer a side by side comparison before then" },
    ],
  },
  {
    id: "bonus",
    name: "Bonus insights for customer success, product and marketing",
    text: "Patterns across the whole list for your other teams: why accounts leave, what was missing and where deals stall.",
    detail: [
      "Read one by one, lost accounts tell you who to call. Read together, they tell customer success where accounts start to slip, product what was missing, and marketing which promises did not hold.",
    ],
    sample: [
      { label: "For product", value: "Multi-currency settlement came up in several lost deals" },
      { label: "For marketing", value: "Price was the stated reason more often than the behaviour supports" },
    ],
  },
];

export const SHARE_STEP = {
  name: "Share your lost list",
  text: "Upload a CSV or Excel export of your churned accounts or closed-lost deals. Connecting your CRM directly is coming soon.",
};
