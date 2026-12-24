# RTS Link launch kit

The JB–Singapore RTS Link is hoped to open by the **end of February 2027**, or slightly later
(as of 8 December 2026). When LTA or Malaysia announce the opening date, fares or hours,
use this kit to update the site and post within hours. Anything in [brackets] must come
from the official announcement; never guess a fare, date or time.

---

## 1. The day it's announced: update the site (Claude does this)

Tell Claude "RTS Link announced" with the link, or the daily briefing will pick it up.

| Page | What changes |
|---|---|
| `data/posts/rts-link-johor-bahru-singapore.json` | "Updated" note, Key facts table rows (opening date, fares, operating hours, frequency, how to pay), FAQs, description, modified date, new source link |
| `site/blog/singapore-to-malaysia-by-bus-or-train.html` | RTS Link paragraph: opening date and fare; compare with the KTM Shuttle Tebrau and buses |
| `data/posts/singapore-changes-2027-for-indians.json` | Timeline row and RTS section: confirmed date |
| `data/posts/malaysia-visa-for-indians-2027.json` and `malaysia-visa-hindi.json` | One line: the RTS Link still needs a Malaysia visa and the MDAC |
| `data/news-daily/<date>.json` | Lead briefing item |
| `site/feed.xml` | Only if a new news post is published |

Then `node scripts/build-all.cjs`, `node scripts/check-site.cjs`, commit and push.

### Key facts to fill in (from the announcement only)
- Opening date: [ ]
- Fare, one way: S$9 from Singapore (₹630), RM9 from JB (about S$2.80). Announced 22 December 2026
- Operating hours: 6am to midnight, every day
- Frequency at peak: [ ]
- How to pay: card at the gate (accepted cards still to be announced), RTS Link app or website, ticket machine. No booking
- Can foreigners use the automated immigration lanes? [ ]
- Baggage rules: [ ]

---

## 2. Social posts (copy, fill the brackets, post)

### WhatsApp Channel (announcement day)
> 🚆 It's official: the RTS Link to JB opens on [date]!
> ⏱️ 5 minutes from Woodlands North to Bukit Chagar
> 💰 Fare: S$9 from Singapore, RM9 from JB
> 🛂 Indians still need a Malaysia visa + MDAC
> Everything you need to know 👉 https://www.loveandlayover.in/blog/rts-link-johor-bahru-singapore.html

### Instagram post / carousel
- **Slide 1:** "The RTS Link opens [date] 🚆"
- **Slide 2:** "5 minutes, Woodlands North → JB"
- **Slide 3:** "Clear both immigrations before you board"
- **Slide 4:** "S$9 there, RM9 back"
- **Slide 5:** "Indians: Malaysia visa needed from 1 Jan 2027"
- **Caption:**
  > The train we've all been waiting for 🙌 The RTS Link opens on [date]. Here's how it works, what it costs and what Indian passport holders need.
  > 🔗 Full guide: link in bio
  > #RTSLink #JohorBahru #Singapore #indiansinsingapore #singaporelife

### First-ride Reel (film on opening day or the first weekend)
- **Hook (0–3s):** "We took the RTS Link to JB on day one 🚆"
- **Shots:**
  1. TEL to Woodlands North
  2. the walk to the RTS
  3. buying the ticket [how]
  4. both immigration checks
  5. the 5-minute ride, with a timer on screen
  6. walking out into JB
- **On-screen text:** the fare and the total door-to-door time
- **End card:** "Full guide: link in bio"
- **Do not film** at the immigration counters themselves. Check signs for filming rules.

### YouTube (full vlog)
- **Title idea:** "We Took the RTS Link to JB on Day One! Singapore to Johor Bahru in 5 Minutes"
- **First lines of the description:**
  ```
  The new RTS Link from Woodlands North to JB: tickets, immigration, cost and tips.
  📖 Full guide: https://www.loveandlayover.in/blog/rts-link-johor-bahru-singapore.html
  🛂 Malaysia visa for Indians: https://www.loveandlayover.in/blog/malaysia-visa-for-indians-2027.html
  📞 Free call with us: https://www.loveandlayover.in/ask-us.html
  ```
- Send Claude the video link so it can be embedded in the RTS guide.

---

## 3. The week after
- [ ] Embed the first-ride video in the RTS guide and the Singapore to Malaysia guide
- [ ] Add a "what it was really like" section to the guide, from your ride (your own words, real times)
- [ ] Request indexing for the updated RTS guide in Search Console
- [ ] Pin the WhatsApp Channel post for a week
