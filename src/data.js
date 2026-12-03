/** Public Lexmas copy only. Mod schedule and surprise prompts stay out of this file. */

export const COMPS = [
  {
    id: "tree",
    emoji: "🎄",
    name: "Anything But a Christmas Tree",
    start: "2026-12-01",
    end: "2026-12-05",
    winnerDay: "2026-12-06",
    when: "December 1–5",
    blurb: "Make something festive. A tree is the one thing it cannot be. Instructions live in Discord.",
  },
  {
    id: "goji",
    emoji: "🐕",
    name: "Christmas Goji Makeover",
    start: "2026-12-08",
    end: "2026-12-12",
    winnerDay: "2026-12-13",
    when: "December 8–12",
    blurb: "Give Goji a Christmas makeover. Your entry, your idea. Details are in Discord.",
  },
  {
    id: "gingerbread",
    emoji: "🍪",
    name: "The Great Gingerbread Battle",
    start: "2026-12-15",
    end: "2026-12-19",
    winnerDay: "2026-12-20",
    when: "December 15–19",
    blurb: "Bake, build, or battle it out in gingerbread. One original entry. Details are in Discord.",
  },
  {
    id: "card",
    emoji: "💌",
    name: "The Official Lexmas Christmas Card",
    start: "2026-12-20",
    end: "2026-12-26",
    winnerDay: "2026-12-27",
    when: "December 20–26",
    blurb: "Make the official Lexmas card. It stays open through Christmas. Details are in Discord.",
  },
];

export const BEATS = [
  { date: "2026-12-05", hour: 23, minute: 59, second: 59, label: "Week 1 entries close" },
  { date: "2026-12-06", hour: 23, minute: 59, second: 59, label: "First Nice List update" },
  { date: "2026-12-12", hour: 23, minute: 59, second: 59, label: "Goji entries close" },
  { date: "2026-12-13", hour: 23, minute: 59, second: 59, label: "Nice List update" },
  { date: "2026-12-19", hour: 23, minute: 59, second: 59, label: "Gingerbread entries close" },
  { date: "2026-12-20", hour: 23, minute: 59, second: 59, label: "Nice List update" },
  { date: "2026-12-26", hour: 23, minute: 59, second: 59, label: "Christmas card entries close" },
  { date: "2026-12-27", hour: 23, minute: 59, second: 59, label: "Final competition winners" },
  { date: "2026-12-31", hour: 23, minute: 59, second: 59, label: "Lexmas closes" },
  { date: "2027-01-01", hour: 18, minute: 0, second: 0, label: "Grand prize announcement" },
];

export const DOORS = [
  { day: 1, title: "Lexmas is open", body: "Registration is open in Discord. Anything But a Christmas Tree starts today. Register once for 5 LP, then get in a stream." },
  { day: 2, title: "Tree week", body: "The first competition is open through Saturday. Hop in chat. Keep Discord notifications on so a surprise mission does not pass you by." },
  { day: 3, title: "Show up in chat", body: "Still week one. Active chat is 3 LP today. Competition entries have to be your own work." },
  { day: 4, title: "Get on the list", body: "If you have not registered, do that before you grind. A mod confirms it, then the Lexmas role shows up." },
  { day: 5, title: "Tree entries close tonight", body: "Anything But a Christmas Tree closes at 11:59 PM EST. Late entries do not count." },
  { day: 6, title: "First Nice List", body: "Winner day. The official Nice List gets its first Sunday update. Check back here after the mods post it.", list: true },
  { day: 7, title: "Between competitions", body: "Streams, chat, and subs still pay LP. Christmas Goji Makeover opens tomorrow." },
  { day: 8, title: "Goji makeover opens", body: "Christmas Goji Makeover is open through Friday the 12th. Instructions are in Discord." },
  { day: 9, title: "Goji week", body: "Enter if you have not. Daily chat and stream points still stack on top of the competition." },
  { day: 10, title: "Midweek", body: "Goji makeover is still open. One entry per competition. Be in chat if you want today’s 3 LP." },
  { day: 11, title: "Last full Goji day", body: "Friday is the last full day before the makeover closes. Get the entry ready." },
  { day: 12, title: "Goji entries close tonight", body: "Christmas Goji Makeover closes at 11:59 PM EST." },
  { day: 13, title: "Goji winner day", body: "Sunday. The Goji winner goes up, and the Nice List updates.", list: true },
  { day: 14, title: "Batter rest day", body: "Gingerbread starts tomorrow. Today is for streams, chat, and anything you still owe a mod." },
  { day: 15, title: "Gingerbread opens", body: "The Great Gingerbread Battle is open through Friday. Details are in Discord." },
  { day: 16, title: "Gingerbread week", body: "Original work only. One entry. Chat points are per day, so today still counts on its own." },
  { day: 17, title: "Keep baking", body: "The battle is still open. Subs and gifted subs add LP on top of the entry." },
  { day: 18, title: "Last full bake day", body: "Get the gingerbread entry in before Saturday night." },
  { day: 19, title: "Gingerbread closes tonight", body: "The Great Gingerbread Battle closes at 11:59 PM EST." },
  { day: 20, title: "Cards open, gingerbread winner", body: "Gingerbread winner and a new Nice List. The Official Lexmas Christmas Card also opens today and runs through the 26th.", list: true },
  { day: 21, title: "Card week", body: "Make a Lexmas card. The brief is in Discord. This one stays open through Christmas." },
  { day: 22, title: "Do not wait", body: "Cards are open all week, including Christmas Day. Saturday night is the real deadline." },
  { day: 23, title: "Eve is tomorrow", body: "The card competition is still open. Be in chat if you want today’s 3 LP." },
  { day: 24, title: "Christmas Eve", body: "The card competition does not pause. Be nice in chat. That part is the assignment." },
  { day: 25, title: "Christmas Day", body: "Eat something. The card competition is still open. Stream points still count if Lex is live." },
  { day: 26, title: "Cards close tonight", body: "The Official Lexmas Christmas Card closes at 11:59 PM EST. This is the last weekly competition." },
  { day: 27, title: "Final winner day", body: "Sunday. Last competition winner, and another Nice List update. All four entries is a 20 LP bonus once mods confirm it.", list: true },
  { day: 28, title: "Final week of LP", body: "No new weekly competition. Streams, chat, subs, and surprise missions still count until the 31st." },
  { day: 29, title: "Check your points", body: "Points lock on the 31st. If your tally looks wrong, message a mod in private." },
  { day: 30, title: "Last full day", body: "Tomorrow night the board freezes at 11:59 PM EST." },
  { day: 31, title: "Lexmas closes tonight", body: "Points lock at 11:59 PM EST. Grand prizes are announced January 1. Thank you for playing." },
];

export const MILESTONES = [
  {
    subs: 25,
    title: "Carry or Sabotage",
    body: "Gift 5 subs and you can join Lex for two games. Sweat for the win, or cause a little chaos.",
  },
  {
    subs: 50,
    title: "Limited Edition Christmas Goji Badge",
    body: "An exclusive festive Goji badge for Lexmas 2026.",
  },
  {
    subs: 75,
    title: "Secret Subscriber Wheel",
    body: "Subs secretly submit challenges. A mod builds the wheel. Lex does not see the challenges first.",
  },
  {
    subs: 100,
    title: "Protect the President",
    body: "Viewer games. The squad protects Lex. She has heals, no guns.",
  },
  {
    subs: 150,
    title: "Extra-long Sub Sunday",
    body: "Hit the community goal and Sub Sunday games run long.",
  },
];

export const TALLY_GROUPS = [
  {
    id: "daily",
    title: "Daily",
    items: [
      { id: "register", kind: "check", points: 5, short: "Register", label: "Register for Lexmas", hint: "One time, after a mod confirms you." },
      { id: "first", kind: "count", max: 31, points: 5, short: "First in", label: "Redeem First in on a Twitch stream", hint: "Each stream you redeem it." },
      { id: "attend", kind: "count", max: 31, points: 2, short: "Attend", label: "Attend a Twitch stream", hint: "Each stream." },
      { id: "chat", kind: "count", max: 31, points: 3, short: "Chat", label: "Active in Twitch chat", hint: "Once per day." },
      { id: "socials", kind: "check", points: 10, short: "Clip post", label: "Like, comment, and repost the official Lexmas post", hint: "One time, across Lex’s clip socials." },
    ],
  },
  {
    id: "events",
    title: "Events",
    items: [
      { id: "movie", kind: "count", max: 6, points: 10, short: "Movie night", label: "Attend movie night", hint: "Each one you actually attend." },
      { id: "special", kind: "count", max: 8, points: 10, short: "Special event", label: "Participate in a special event", hint: "Each event." },
      { id: "comp1", kind: "check", comp: true, points: 10, short: "Tree comp", label: "Enter Anything But a Christmas Tree", hint: "Week 1." },
      { id: "comp2", kind: "check", comp: true, points: 10, short: "Goji comp", label: "Enter Christmas Goji Makeover", hint: "Week 2." },
      { id: "comp3", kind: "check", comp: true, points: 10, short: "Gingerbread comp", label: "Enter The Great Gingerbread Battle", hint: "Week 3." },
      { id: "comp4", kind: "check", comp: true, points: 10, short: "Card comp", label: "Enter the Lexmas Christmas Card", hint: "Week 4. All four entries adds 20 LP on its own." },
      { id: "santa", kind: "count", max: 4, points: 5, short: "Surprise missions", label: "Complete a surprise mission", hint: "Up to 4. One entry each. 24 hours when it appears." },
      { id: "place1", kind: "count", max: 6, points: 15, short: "1st place", label: "First place in an event", hint: "Each verified win." },
      { id: "place2", kind: "count", max: 6, points: 10, short: "2nd place", label: "Second place in an event", hint: "Each verified podium." },
      { id: "place3", kind: "count", max: 6, points: 5, short: "3rd place", label: "Third place in an event", hint: "Each verified podium." },
    ],
  },
  {
    id: "subs",
    title: "Subs",
    items: [
      { id: "t1", kind: "count", max: 3, points: 5, short: "Tier 1", label: "Tier 1 subscription", hint: "Your sub." },
      { id: "prime", kind: "count", max: 3, points: 3, short: "Prime", label: "Prime subscription", hint: "Your Prime sub." },
      { id: "t2", kind: "count", max: 3, points: 10, short: "Tier 2", label: "Tier 2 subscription", hint: "Your sub." },
      { id: "t3", kind: "count", max: 3, points: 15, short: "Tier 3", label: "Tier 3 subscription", hint: "Your sub." },
      { id: "gifts", kind: "count", max: 100, points: 5, short: "Gifted subs", label: "Gifted subs", hint: "5 gifted subs → +25 LP" },
    ],
  },
  {
    id: "bonus",
    title: "Streaks",
    items: [
      { id: "streak", kind: "count", max: 4, points: 10, short: "7-day streak", label: "Seven-day participation streak", hint: "Each full week you show up." },
    ],
  },
];

export const PRIZES = [
  {
    place: "1st",
    name: "Lexmas Champion",
    lines: [
      "Doginal Dogs trading card pack, valued at $275 CAD",
      "6 months of Twitch VIP",
      "Exclusive Lexmas Champion Discord role",
      "Permanent Lexmas Hall of Fame",
    ],
  },
  {
    place: "2nd",
    name: "The Golden Elf",
    lines: [
      "3 months of Twitch VIP",
      "Fortnite duo with Lex for a whole stream",
      "Exclusive Golden Elf Discord role",
    ],
  },
  {
    place: "3rd",
    name: "The Festive Favourite",
    lines: [
      "1 month of Twitch VIP",
      "One approved challenge added to a Fortnite game",
      "Exclusive Festive Favourite Discord role",
    ],
  },
];

export const RULES = [
  "Register in the Discord registration channel.",
  "Be a member of UnfilteredHQ.",
  "Be respectful to participants and mods.",
  "Competition entries are your own original work.",
  "Late submissions do not count.",
  "Every point is checked by a mod.",
  "Point questions go to a mod in private.",
  "No spam. No alternate accounts.",
  "The Nice List updates when the mods post it.",
  "Points close December 31 at 11:59 PM EST.",
  "Grand prize winners are announced January 1, 2027.",
];

export const WHISPERS = [
  "You made the nice list. Maybe.",
  "Chat is 3 LP. Being cute is free.",
  "First in is a lifestyle.",
  "Week one. Do not build a normal tree.",
  "LP does not grow on trees. Except this month.",
  "Notifications on. Santa is chaotic.",
  "Goji is watching the leaderboard.",
  "Five points for showing up. The rest is chaos.",
  "Tell a mod if the math looks weird. Privately.",
  "December is long. Your streak can be longer.",
];

export const LINKS = {
  discord: "https://discord.gg/H2jEBWBVUg",
  twitch: "https://www.twitch.tv/unfilteredalexis",
  kick: "https://kick.com/unfilteredalexis",
  tip: "https://streamelements.com/unfilteredalexis/tip",
  throne: "https://throne.com/unfilteredalexis",
  streamSocials: "https://beacons.ai/unfilteredalexis",
  personal: "https://beacons.ai/unfiltered.lex",
};
