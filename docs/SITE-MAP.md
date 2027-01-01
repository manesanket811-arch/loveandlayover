# Map of our site

Your guide to what is where on [www.loveandlayover.in](https://www.loveandlayover.in/). It's for you, not for visitors: this page is never published on the website.

**It writes itself** every time the site is rebuilt, so don't edit it here. Only the short descriptions are written by hand, in [owner-map.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/owner-map.json).

> This repository is public, so anyone on GitHub could read this page. It has no passwords, visitor numbers or other private information.

## Jump to
- [The site in numbers](#the-site-in-numbers)
- [I want to change something](#i-want-to-change-something)
- [Main pages](#main-pages)
- [Tools and calculators](#tools-and-calculators)
- [Guides](#guides)
- [Country guides](#country-guides)
- [Videos and events](#videos-and-events)
- [Pages with a year in the title](#pages-with-a-year-in-the-title)
- [What runs by itself](#what-runs-by-itself)
- [Services we use](#services-we-use)
- [Pages Google doesn't list](#pages-google-doesnt-list)
- [Documents and records](#documents-and-records)

## The site in numbers

| What | How many |
|---|---|
| Guides | 111 (88 English, 23 Hindi) |
| Country guides | 53 |
| Tools and calculators | 13, plus 6 inside guides |
| Main pages and pages for brands | 16 |
| Video pages | 38 videos, 73 Shorts, 5 series |
| Monthly event pages | 2 |
| Automatic jobs | 15 |

## I want to change something

The easiest way is to ask Claude. If you want to look yourself:

| To change | Look in |
|---|---|
| A guide's text, title or questions | `data/posts/<name>.json`. Never edit `site/blog/`, it gets overwritten |
| A country guide | `data/guides/<country>.json`. Flights and rupee rates: `data/guide-extras.json` and `scripts/guide-data.cjs` |
| The order of guides on the Blog page, card text and photos | `data/blog.json` |
| The homepage | `data/home-head.html` and `scripts/build-home.cjs` |
| The departure board on the Travel page | `scripts/departure-board.cjs` |
| The notice strip at the top of the homepage | `data/alerts.json` |
| The festival look and ribbon on the homepage | `data/festivals.json` |
| The "Checked" date on country guides | `data/guide-dates.json` |
| The Hindi links on English pages and tools | `data/hindi-links.json` |
| The budget globe on the homepage | Prices: `data/trip-finder.json`. Drawing: `src/js/globe.js`. Earth pictures (NASA): `site/assets/globe/` |
| The menu and footer on every page | `scripts/site-chrome.cjs` |
| Move, Live, Travel and Hindi pages | `scripts/build-hubs.cjs` |
| Events of a month | `data/singapore-months/<year-month>.json` |
| Klook links and boxes | `data/klook.json` |
| Brand partners shown on the site | `data/partners.json` |
| Free call details | `data/shop.json` |
| Video series and which guide a video belongs to | `data/video-series.json` and `data/video-guides.json` |
| Colours, fonts and layout | `src/css/` (never `site/css/`) |

## Main pages

| Page | What it is for |
|---|---|
| [Homepage](https://www.loveandlayover.in/) | The homepage |
| [Move](https://www.loveandlayover.in/move.html) | Everything about moving: jobs, passes, salary, homes |
| [Live](https://www.loveandlayover.in/live.html) | Everything about living here: money, family, festivals |
| [Travel](https://www.loveandlayover.in/travel.html) | Everything for visitors, and trips from Singapore |
| [हिंदी (Hindi)](https://www.loveandlayover.in/hindi.html) | All Hindi guides in one place |
| [Tools](https://www.loveandlayover.in/tools.html) | All free tools in one place |
| [Blog](https://www.loveandlayover.in/blog.html) | Every guide, by topic |
| [Videos](https://www.loveandlayover.in/videos.html) | Every YouTube video and Short, and the series |
| [News](https://www.loveandlayover.in/singapore-news.html) | Daily briefing and news stories. Updated every morning |
| [About us](https://www.loveandlayover.in/about.html) | Who you are |
| [Free call](https://www.loveandlayover.in/ask-us.html) | Book a free call |
| [Events this month](https://www.loveandlayover.in/singapore-this-month.html) | Events this month. Changes by itself on the 1st |
| [Indian places](https://www.loveandlayover.in/singapore-indian-places.html) | Temples, markets and shops in Little India and Chinatown |

**For brands**

| Page | What it is for |
|---|---|
| [For brands](https://www.loveandlayover.in/work-with-us.html) | The main page for brands |
| [Media kit](https://www.loveandlayover.in/media-kit.html) | Numbers and formats for brands. Numbers update daily |
| [Indian creators in Singapore](https://www.loveandlayover.in/indian-creators-singapore.html) | For brands searching for Indian creators in Singapore |

## Tools and calculators

| Tool | What it does | When it needs an update | Where it is made |
|---|---|---|---|
| [Salary calculator](https://www.loveandlayover.in/singapore-salary-calculator.html) | Take-home pay, savings and Employment Pass check | New pass rules each January | [build-salary-calc.cjs](https://github.com/manesanket811-arch/loveandlayover/blob/main/scripts/build-salary-calc.cjs) |
| [Salary by job](https://www.loveandlayover.in/singapore-salary-by-job.html) | Official salaries for 523 jobs in S$ and rupees | Once a year, when the ministry publishes | [salary-by-job.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/salary-by-job.json) |
| [COMPASS calculator](https://www.loveandlayover.in/compass-score-calculator.html) | Points test for the Employment Pass | When the pass rules change | [compass-score-calculator.html](https://github.com/manesanket811-arch/loveandlayover/blob/main/site/compass-score-calculator.html) |
| [Move planner](https://www.loveandlayover.in/singapore-move-planner.html) | Personal moving checklist with dates | When the rules change | [build-move-planner.cjs](https://github.com/manesanket811-arch/loveandlayover/blob/main/scripts/build-move-planner.cjs) |
| [Area finder](https://www.loveandlayover.in/singapore-area-finder.html) | Which area suits you, by rent and travel time | Rents update by themselves every month | [areas.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/areas.json) |
| [SGD to INR transfer calculator](https://www.loveandlayover.in/sgd-to-inr-transfer-calculator.html) | Today's rate and the real cost of a transfer | Rate updates by itself every day | [fx.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/fx.json) |
| [Leave planner](https://www.loveandlayover.in/singapore-leave-planner.html) | Best days to take leave | Every year, when the new holidays are announced | [build-leave-planner.cjs](https://github.com/manesanket811-arch/loveandlayover/blob/main/scripts/build-leave-planner.cjs) |
| [Trip cost calculator](https://www.loveandlayover.in/singapore-trip-cost-calculator.html) | Trip budget in rupees | Check prices twice a year | [singapore-trip-cost-calculator.html](https://github.com/manesanket811-arch/loveandlayover/blob/main/site/singapore-trip-cost-calculator.html) |
| [Changi layover planner](https://www.loveandlayover.in/changi-layover-planner.html) | Timed plan for a layover | When the visa or tour rules change | [changi-layover-planner.html](https://github.com/manesanket811-arch/loveandlayover/blob/main/site/changi-layover-planner.html) |
| [What to do today](https://www.loveandlayover.in/singapore-today.html) | What to do today, with the weather | Check opening hours and prices twice a year | [today-places.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/today-places.json) |
| [Trip finder quiz](https://www.loveandlayover.in/trip-finder.html) | Quiz: where should I travel? | When a country guide is added | [trip-finder.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/trip-finder.json) |
| [Visa checker](https://www.loveandlayover.in/visa-checker.html) | Visa rules for Indians, country by country | Checked every month | [data/guides/](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/guides/) |
| [Malaysia trip checker](https://www.loveandlayover.in/malaysia-trip-checker.html) | Do I need a Malaysia visa, and by when to apply | When Malaysia changes its rules | [malaysia-trip.cjs](https://github.com/manesanket811-arch/loveandlayover/blob/main/scripts/malaysia-trip.cjs) |

**Small tools inside guides**

| Tool | Guide | Where it is made |
|---|---|---|
| MRT map and route planner | [Singapore MRT Map 2027: All Lines, Stations and Fares](https://www.loveandlayover.in/blog/singapore-mrt-map-and-guide.html) | [build-mrt-map.cjs](https://github.com/manesanket811-arch/loveandlayover/blob/main/scripts/build-mrt-map.cjs) |
| Income tax calculator | [Singapore Income Tax for Indians: Rates and Calculator](https://www.loveandlayover.in/blog/singapore-income-tax-for-indians.html) | [sg-tax.js](https://github.com/manesanket811-arch/loveandlayover/blob/main/src/js/sg-tax.js) |
| Income tax calculator in Hindi | [सिंगापुर में टैक्स कितना लगता है? कैलकुलेटर और नियम](https://www.loveandlayover.in/blog/singapore-tax-hindi.html) | [sg-tax.js](https://github.com/manesanket811-arch/loveandlayover/blob/main/src/js/sg-tax.js) |
| SGD to rupee converter | [SGD to INR: S$1,000, S$8,000 and S$15,000 in Rupees](https://www.loveandlayover.in/blog/sgd-to-inr-singapore-dollar-to-rupee.html) | [fx.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/fx.json) |
| Nearest Indian grocery shop finder | [Indian Grocery Stores Near Me in Singapore: 34 Shops by Area](https://www.loveandlayover.in/blog/indian-groceries-in-singapore.html) | [grocery-shops.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/grocery-shops.json) |
| Holiday file for phone calendars | [Singapore Public Holidays 2027: List and Phone Calendar](https://www.loveandlayover.in/blog/singapore-public-holidays-2027.html) | [singapore-public-holidays-2027.ics](https://github.com/manesanket811-arch/loveandlayover/blob/main/site/files/singapore-public-holidays-2027.ics) |

## Guides

"Last updated" is the day the text was last changed or checked.

### Moving to Singapore from India (19)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [Moving to Singapore from India 2027: Steps, Costs, Worth It?](https://www.loveandlayover.in/blog/moving-to-singapore-from-india.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/moving-to-singapore-hindi.html) | [moving-to-singapore-from-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/moving-to-singapore-from-india.json) |
| [How to Get a Job in Singapore from India: 2027 Guide](https://www.loveandlayover.in/blog/how-to-get-a-job-in-singapore.html) | 2026-12-29 | [Yes](https://www.loveandlayover.in/blog/singapore-job-hindi.html) | [how-to-get-a-job-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/how-to-get-a-job-in-singapore.json) |
| [IT Jobs in Singapore for Indians: Salary and EP 2027](https://www.loveandlayover.in/blog/it-jobs-in-singapore-for-indians.html) | 2026-12-24 |  | [it-jobs-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/it-jobs-in-singapore-for-indians.json) |
| [Nurse Jobs in Singapore for Indians: Salary, Exam, Pass](https://www.loveandlayover.in/blog/nurse-jobs-in-singapore-for-indians.html) | 2026-12-24 |  | [nurse-jobs-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/nurse-jobs-in-singapore-for-indians.json) |
| [Accountant and Finance Jobs in Singapore for Indians](https://www.loveandlayover.in/blog/accountant-finance-jobs-in-singapore-for-indians.html) | 2026-12-24 |  | [accountant-finance-jobs-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/accountant-finance-jobs-in-singapore-for-indians.json) |
| [Engineer Jobs in Singapore for Indians: Salary and Pass](https://www.loveandlayover.in/blog/engineer-jobs-in-singapore-for-indians.html) | 2026-12-24 |  | [engineer-jobs-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/engineer-jobs-in-singapore-for-indians.json) |
| [Singapore Work Permit & S Pass for Indians (2027 Guide)](https://www.loveandlayover.in/blog/work-permit-and-s-pass-singapore.html) | 2026-12-24 | [Yes](https://www.loveandlayover.in/blog/work-permit-s-pass-hindi.html) | [work-permit-and-s-pass-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/work-permit-and-s-pass-singapore.json) |
| [Singapore Work Culture for Indians: Leave, Hours, Interviews](https://www.loveandlayover.in/blog/singapore-work-culture-and-interview-tips.html) | 2026-12-29 |  | [singapore-work-culture-and-interview-tips.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-work-culture-and-interview-tips.json) |
| [Is 5,000, 6,000 or 10,000 SGD a Good Salary in Singapore?](https://www.loveandlayover.in/blog/good-salary-in-singapore.html) | 2026-12-24 | [Yes](https://www.loveandlayover.in/blog/singapore-salary-hindi.html) | [good-salary-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/good-salary-in-singapore.json) |
| [Cost of Living in Singapore 2027: Monthly Budget in S$ & ₹](https://www.loveandlayover.in/blog/cost-of-living-in-singapore.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/singapore-cost-of-living-hindi.html) | [cost-of-living-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/cost-of-living-in-singapore.json) |
| [Renting in Singapore: HDB vs Condo Guide for Indians](https://www.loveandlayover.in/blog/renting-a-flat-in-singapore.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/renting-in-singapore-hindi.html) | [renting-a-flat-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/renting-a-flat-in-singapore.json) |
| [Where to Live in Singapore for Indians: Areas and Rents](https://www.loveandlayover.in/blog/where-to-live-in-singapore-for-indians.html) | 2026-12-23 |  | [where-to-live-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/where-to-live-in-singapore-for-indians.json) |
| [First 30 Days in Singapore: Checklist for New Movers](https://www.loveandlayover.in/blog/first-30-days-in-singapore.html) | 2026-12-30 |  | [first-30-days-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/first-30-days-in-singapore.json) |
| [Open a Bank Account in Singapore: Indians' Guide (2027)](https://www.loveandlayover.in/blog/bank-account-singapore-for-indians.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/bank-account-singapore-hindi.html) | [bank-account-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/bank-account-singapore-for-indians.json) |
| [Dependant's Pass Singapore: Salary, Fees, Work Rules 2027](https://www.loveandlayover.in/blog/dependants-pass-singapore.html) | 2026-12-29 |  | [dependants-pass-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/dependants-pass-singapore.json) |
| [Losing or Changing Your Job in Singapore on an EP](https://www.loveandlayover.in/blog/losing-or-changing-your-job-in-singapore.html) | 2026-12-30 |  | [losing-or-changing-your-job-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/losing-or-changing-your-job-in-singapore.json) |
| [Singapore PR and Citizenship for Indians: How to Apply](https://www.loveandlayover.in/blog/singapore-pr-for-indians.html) | 2026-12-29 | [Yes](https://www.loveandlayover.in/blog/singapore-pr-hindi.html) | [singapore-pr-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-pr-for-indians.json) |
| [Study in Singapore From India: Fees, Marks, Work (2027)](https://www.loveandlayover.in/blog/study-in-singapore-from-india.html) | 2026-12-23 |  | [study-in-singapore-from-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/study-in-singapore-from-india.json) |
| [SGD to INR: S$1,000, S$8,000 and S$15,000 in Rupees](https://www.loveandlayover.in/blog/sgd-to-inr-singapore-dollar-to-rupee.html) | 2026-12-30 |  | [sgd-to-inr-singapore-dollar-to-rupee.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/sgd-to-inr-singapore-dollar-to-rupee.json) |

### Guides in Hindi (23)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [सिंगापुर 5 दिन का टूर प्लान: जगहें, टिकट और खर्च](https://www.loveandlayover.in/blog/singapore-5-day-itinerary-hindi.html) | 2026-12-30 |  | [singapore-5-day-itinerary-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-5-day-itinerary-hindi.json) |
| [सिंगापुर से भारत सोना कितना ला सकते हैं? नियम 2027](https://www.loveandlayover.in/blog/gold-limit-hindi.html) | 2026-12-30 |  | [gold-limit-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/gold-limit-hindi.json) |
| [भारत से सिंगापुर फ़्लाइट: समय, किराया और 14 शहर](https://www.loveandlayover.in/blog/singapore-flights-hindi.html) | 2026-12-30 |  | [singapore-flights-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-flights-hindi.json) |
| [सिंगापुर से मलेशिया कैसे जाएँ? बस, ट्रेन और फ़्लाइट](https://www.loveandlayover.in/blog/singapore-to-malaysia-hindi.html) | 2026-12-31 |  | [singapore-to-malaysia-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-to-malaysia-hindi.json) |
| [सिंगापुर से क्या ख़रीदें? शॉपिंग, दाम और GST रिफ़ंड](https://www.loveandlayover.in/blog/singapore-shopping-hindi.html) | 2026-12-30 |  | [singapore-shopping-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-shopping-hindi.json) |
| [भारत से सिंगापुर क्या नहीं ले जा सकते? पूरी लिस्ट 2027](https://www.loveandlayover.in/blog/what-not-to-bring-singapore-hindi.html) | 2026-12-30 |  | [what-not-to-bring-singapore-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/what-not-to-bring-singapore-hindi.json) |
| [सिंगापुर कहाँ है? भारत से दूरी, समय, करेंसी और भाषा](https://www.loveandlayover.in/blog/singapore-jankari-hindi.html) | 2026-12-30 |  | [singapore-jankari-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-jankari-hindi.json) |
| [सिंगापुर में रहने का खर्च: महीने का पूरा बजट (₹ में)](https://www.loveandlayover.in/blog/singapore-cost-of-living-hindi.html) | 2026-12-27 |  | [singapore-cost-of-living-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-cost-of-living-hindi.json) |
| [सिंगापुर में घूमने की जगह: 20 बेस्ट जगहें और टिकट के दाम](https://www.loveandlayover.in/blog/places-to-visit-in-singapore-hindi.html) | 2026-12-27 |  | [places-to-visit-in-singapore-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/places-to-visit-in-singapore-hindi.json) |
| [सिंगापुर से बाटम ट्रिप: वीज़ा, फ़ेरी और खर्च (₹ में)](https://www.loveandlayover.in/blog/batam-trip-hindi.html) | 2026-12-27 |  | [batam-trip-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/batam-trip-hindi.json) |
| [सिंगापुर में नौकरी कैसे पाएँ? भारतीयों के लिए गाइड 2027](https://www.loveandlayover.in/blog/singapore-job-hindi.html) | 2026-12-24 |  | [singapore-job-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-job-hindi.json) |
| [सिंगापुर Work Permit और S Pass: सैलरी, फ़ीस, नियम 2027](https://www.loveandlayover.in/blog/work-permit-s-pass-hindi.html) | 2026-12-24 |  | [work-permit-s-pass-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/work-permit-s-pass-hindi.json) |
| [सिंगापुर PR हिंदी में: कौन ले सकता है, फ़ीस, समय, नियम](https://www.loveandlayover.in/blog/singapore-pr-hindi.html) | 2026-12-29 |  | [singapore-pr-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-pr-hindi.json) |
| [भारतीय लाइसेंस पर सिंगापुर में ड्राइविंग: नियम 2027](https://www.loveandlayover.in/blog/driving-in-singapore-hindi.html) | 2026-12-30 |  | [driving-in-singapore-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/driving-in-singapore-hindi.json) |
| [सिंगापुर में बैंक खाता कैसे खोलें: भारतीयों के लिए गाइड](https://www.loveandlayover.in/blog/bank-account-singapore-hindi.html) | 2026-12-30 |  | [bank-account-singapore-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/bank-account-singapore-hindi.json) |
| [सिंगापुर से भारत पैसे कैसे भेजें: सस्ता और सुरक्षित तरीक़ा](https://www.loveandlayover.in/blog/send-money-to-india-hindi.html) | 2026-12-30 |  | [send-money-to-india-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/send-money-to-india-hindi.json) |
| [सिंगापुर में किराए का घर: रेंट, HDB, कॉन्डो और नियम](https://www.loveandlayover.in/blog/renting-in-singapore-hindi.html) | 2026-12-30 |  | [renting-in-singapore-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/renting-in-singapore-hindi.json) |
| [भारत से सिंगापुर कैसे शिफ़्ट हों? पूरी गाइड 2027 (हिंदी)](https://www.loveandlayover.in/blog/moving-to-singapore-hindi.html) | 2026-12-30 |  | [moving-to-singapore-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/moving-to-singapore-hindi.json) |
| [Singapore Jane Ka Kharcha 2027: सिंगापुर ट्रिप कितने में?](https://www.loveandlayover.in/blog/singapore-trip-cost-hindi.html) | 2026-12-30 |  | [singapore-trip-cost-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-trip-cost-hindi.json) |
| [Singapore Visa for Indians हिंदी में: फ़ीस, नियम 2027](https://www.loveandlayover.in/blog/singapore-visa-hindi.html) | 2026-12-31 |  | [singapore-visa-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-visa-hindi.json) |
| [Singapore Me Salary Kitni Hai? सैलरी, खर्च और बचत ₹ में](https://www.loveandlayover.in/blog/singapore-salary-hindi.html) | 2026-12-30 |  | [singapore-salary-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-salary-hindi.json) |
| [सिंगापुर में टैक्स कितना लगता है? कैलकुलेटर और नियम](https://www.loveandlayover.in/blog/singapore-tax-hindi.html) | 2026-12-23 |  | [singapore-tax-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-tax-hindi.json) |
| [Malaysia Visa 2027 हिंदी में: फ़ीस, डॉक्यूमेंट और आवेदन](https://www.loveandlayover.in/blog/malaysia-visa-hindi.html) | 2027-01-01 |  | [malaysia-visa-hindi.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/malaysia-visa-hindi.json) |

### Life in Singapore as an Indian (22)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [Singapore Public Holidays 2027: List and Phone Calendar](https://www.loveandlayover.in/blog/singapore-public-holidays-2027.html) | 2026-12-31 |  | [singapore-public-holidays-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-public-holidays-2027.json) |
| [MOE School Holidays 2027: Singapore Term & Holiday Dates](https://www.loveandlayover.in/blog/singapore-school-holidays-2027.html) | 2026-12-23 |  | [singapore-school-holidays-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-school-holidays-2027.json) |
| [Living in Singapore as an Indian: Costs, Pros & Reality](https://www.loveandlayover.in/blog/living-in-singapore-as-an-indian.html) | 2026-12-23 |  | [living-in-singapore-as-an-indian.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/living-in-singapore-as-an-indian.json) |
| [Singapore MRT Map 2027: All Lines, Stations and Fares](https://www.loveandlayover.in/blog/singapore-mrt-map-and-guide.html) | 2026-12-28 |  | [singapore-mrt-map-and-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-mrt-map-and-guide.json) |
| [Transfer Money from Singapore to India 2027: Cheapest Ways](https://www.loveandlayover.in/blog/send-money-from-singapore-to-india.html) | 2026-12-24 | [Yes](https://www.loveandlayover.in/blog/send-money-to-india-hindi.html) | [send-money-from-singapore-to-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/send-money-from-singapore-to-india.json) |
| [Singapore Income Tax for Indians: Rates and Calculator](https://www.loveandlayover.in/blog/singapore-income-tax-for-indians.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/singapore-tax-hindi.html) | [singapore-income-tax-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-income-tax-for-indians.json) |
| [Indian Passport Renewal in Singapore: Fees, Time and OCI](https://www.loveandlayover.in/blog/indian-passport-renewal-singapore.html) | 2026-12-24 |  | [indian-passport-renewal-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/indian-passport-renewal-singapore.json) |
| [NRI Guide for Indians in Singapore: Tax, Bank & KYC](https://www.loveandlayover.in/blog/nri-guide-for-indians-in-singapore.html) | 2026-12-30 |  | [nri-guide-for-indians-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/nri-guide-for-indians-in-singapore.json) |
| [How Much Gold Can You Bring From Singapore to India?](https://www.loveandlayover.in/blog/gold-limit-singapore-to-india.html) | 2026-12-23 | [Yes](https://www.loveandlayover.in/blog/gold-limit-hindi.html) | [gold-limit-singapore-to-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/gold-limit-singapore-to-india.json) |
| [Healthcare in Singapore for Indians: Real Costs (2027)](https://www.loveandlayover.in/blog/healthcare-in-singapore-for-expats.html) | 2026-12-29 |  | [healthcare-in-singapore-for-expats.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/healthcare-in-singapore-for-expats.json) |
| [Health Insurance in Singapore for Foreigners (2027)](https://www.loveandlayover.in/blog/health-insurance-singapore-for-foreigners.html) | 2026-12-29 |  | [health-insurance-singapore-for-foreigners.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/health-insurance-singapore-for-foreigners.json) |
| [Having a Baby in Singapore: Costs, Leave and Passport](https://www.loveandlayover.in/blog/having-a-baby-in-singapore-for-indians.html) | 2026-12-30 |  | [having-a-baby-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/having-a-baby-in-singapore-for-indians.json) |
| [Indian Schools in Singapore: CBSE, IB, Fees & Admission](https://www.loveandlayover.in/blog/schools-for-indian-kids-in-singapore.html) | 2026-12-30 |  | [schools-for-indian-kids-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/schools-for-indian-kids-in-singapore.json) |
| [Preschool and Childcare Fees in Singapore for Foreigners](https://www.loveandlayover.in/blog/preschool-fees-in-singapore.html) | 2026-12-22 |  | [preschool-fees-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/preschool-fees-in-singapore.json) |
| [Hiring a Helper in Singapore: Cost, Levy and Rules](https://www.loveandlayover.in/blog/hiring-a-helper-in-singapore.html) | 2026-12-30 |  | [hiring-a-helper-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/hiring-a-helper-in-singapore.json) |
| [Bringing Parents to Singapore: Visit Visa and LTVP Steps](https://www.loveandlayover.in/blog/bringing-parents-to-singapore.html) | 2026-12-30 |  | [bringing-parents-to-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/bringing-parents-to-singapore.json) |
| [Singapore Grocery Prices in Rupees, Updated Monthly](https://www.loveandlayover.in/blog/singapore-grocery-prices-in-rupees.html) | 2026-12-24 |  | [singapore-grocery-prices-in-rupees.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-grocery-prices-in-rupees.json) |
| [Singapore Bills: Electricity, Water & Internet (2027)](https://www.loveandlayover.in/blog/electricity-water-internet-bills-singapore.html) | 2027-01-01 |  | [electricity-water-internet-bills-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/electricity-water-internet-bills-singapore.json) |
| [Indian Grocery Stores Near Me in Singapore: 34 Shops by Area](https://www.loveandlayover.in/blog/indian-groceries-in-singapore.html) | 2026-12-30 |  | [indian-groceries-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/indian-groceries-in-singapore.json) |
| [Singapore Rules and Fines Every Indian Should Know](https://www.loveandlayover.in/blog/singapore-rules-and-fines.html) | 2026-12-30 |  | [singapore-rules-and-fines.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-rules-and-fines.json) |
| [Singapore Emergency Numbers: Police, Ambulance, Embassy](https://www.loveandlayover.in/blog/singapore-emergency-numbers.html) | 2026-12-24 |  | [singapore-emergency-numbers.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-emergency-numbers.json) |
| [Can I Drive in Singapore with an Indian Licence? (2027)](https://www.loveandlayover.in/blog/driving-in-singapore.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/driving-in-singapore-hindi.html) | [driving-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/driving-in-singapore.json) |

### Singapore travel guides (27)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [Best Time to Visit Singapore from India: Month by Month](https://www.loveandlayover.in/blog/best-time-to-visit-singapore-from-india.html) | 2026-12-22 |  | [best-time-to-visit-singapore-from-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/best-time-to-visit-singapore-from-india.json) |
| [Pongal 2027 in Singapore: Date, Little India & Open House](https://www.loveandlayover.in/blog/pongal-singapore-2027.html) | 2027-01-01 |  | [pongal-singapore-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/pongal-singapore-2027.json) |
| [Thaipusam 2027: Date, Singapore Route Map & Road Closures](https://www.loveandlayover.in/blog/thaipusam-singapore-2027.html) | 2027-01-01 |  | [thaipusam-singapore-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/thaipusam-singapore-2027.json) |
| [Chinese New Year 2027 Singapore: Dates, Events, What's Open](https://www.loveandlayover.in/blog/chinese-new-year-singapore-2027.html) | 2027-01-01 |  | [chinese-new-year-singapore-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/chinese-new-year-singapore-2027.json) |
| [Hari Raya Puasa 2027 Singapore: Date, Puasa Start, Bazaars](https://www.loveandlayover.in/blog/hari-raya-puasa-singapore-2027.html) | 2026-12-31 |  | [hari-raya-puasa-singapore-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/hari-raya-puasa-singapore-2027.json) |
| [May 2027 Long Weekends in Singapore: 9 Days Off, 3 Leave](https://www.loveandlayover.in/blog/may-2027-long-weekend-singapore.html) | 2026-12-24 |  | [may-2027-long-weekend-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/may-2027-long-weekend-singapore.json) |
| [Singapore First-Timer Guide 2027: What to See, Do & Eat](https://www.loveandlayover.in/blog/singapore-first-timer-guide.html) | 2026-12-23 |  | [singapore-first-timer-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-first-timer-guide.json) |
| [Best Places to Visit in Singapore: 20 Top Sights (2027)](https://www.loveandlayover.in/blog/places-to-visit-in-singapore.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/places-to-visit-in-singapore-hindi.html) | [places-to-visit-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/places-to-visit-in-singapore.json) |
| [Singapore 5-Day Itinerary for Indians: Plan and Cost](https://www.loveandlayover.in/blog/singapore-5-day-itinerary.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/singapore-5-day-itinerary-hindi.html) | [singapore-5-day-itinerary.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-5-day-itinerary.json) |
| [Singapore Trip Cost from India 2027: 4, 5 & 7 Days in ₹](https://www.loveandlayover.in/blog/singapore-trip-cost-from-india.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/singapore-trip-cost-hindi.html) | [singapore-trip-cost-from-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-trip-cost-from-india.json) |
| [Where to Stay in Singapore for Indians: Areas and Hotels](https://www.loveandlayover.in/blog/where-to-stay-in-singapore-for-indians.html) | 2026-12-24 |  | [where-to-stay-in-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/where-to-stay-in-singapore-for-indians.json) |
| [Singapore Attraction Tickets in Rupees: What Is Worth It?](https://www.loveandlayover.in/blog/singapore-attraction-tickets-worth-it.html) | 2026-12-30 |  | [singapore-attraction-tickets-worth-it.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-attraction-tickets-worth-it.json) |
| [Night Safari, Zoo, River Wonders or Bird Paradise?](https://www.loveandlayover.in/blog/night-safari-or-singapore-zoo.html) | 2026-12-24 |  | [night-safari-or-singapore-zoo.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/night-safari-or-singapore-zoo.json) |
| [Singapore SIM Card, UPI and Money Guide for Indians](https://www.loveandlayover.in/blog/singapore-sim-card-and-money-for-indians.html) | 2026-12-24 |  | [singapore-sim-card-and-money-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-sim-card-and-money-for-indians.json) |
| [What to Buy in Singapore for India: Gifts and Prices](https://www.loveandlayover.in/blog/what-to-buy-in-singapore.html) | 2026-12-24 | [Yes](https://www.loveandlayover.in/blog/singapore-shopping-hindi.html) | [what-to-buy-in-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/what-to-buy-in-singapore.json) |
| [GST Refund in Singapore: How Much You Get, How to Claim](https://www.loveandlayover.in/blog/gst-refund-singapore-tourists.html) | 2026-12-30 |  | [gst-refund-singapore-tourists.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/gst-refund-singapore-tourists.json) |
| [Singapore Honeymoon Itinerary: 5 Days for Couples](https://www.loveandlayover.in/blog/singapore-honeymoon-itinerary.html) | 2026-10-20 |  | [singapore-honeymoon-itinerary.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-honeymoon-itinerary.json) |
| [Singapore with Parents or Kids: Family Trip Guide 2027](https://www.loveandlayover.in/blog/singapore-with-parents-and-kids.html) | 2026-12-23 |  | [singapore-with-parents-and-kids.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-with-parents-and-kids.json) |
| [Singapore Weather in December 2026 & Things to Do](https://www.loveandlayover.in/blog/singapore-in-december.html) | 2026-11-26 |  | [singapore-in-december.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-in-december.json) |
| [Universal Studios Singapore & Sentosa Guide: Tickets & Tips](https://www.loveandlayover.in/blog/universal-studios-sentosa-guide.html) | 2026-12-24 |  | [universal-studios-sentosa-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/universal-studios-sentosa-guide.json) |
| [Singapore Food Guide: Hawker Centres, Dishes & Costs in ₹](https://www.loveandlayover.in/blog/singapore-food-guide.html) | 2026-12-23 |  | [singapore-food-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-food-guide.json) |
| [Best Indian Restaurants in Singapore by Area (2027)](https://www.loveandlayover.in/blog/indian-restaurants-singapore.html) | 2026-12-30 |  | [indian-restaurants-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/indian-restaurants-singapore.json) |
| [Singapore on a Budget From India: 5 Days for ₹50,000](https://www.loveandlayover.in/blog/singapore-budget-travel.html) | 2026-12-24 |  | [singapore-budget-travel.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-budget-travel.json) |
| [Layover in Singapore: Free Tour, Visa & 6–48h Plans](https://www.loveandlayover.in/blog/singapore-layover-guide.html) | 2026-12-30 |  | [singapore-layover-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-layover-guide.json) |
| [Singapore and Malaysia Itinerary: 7 Days (2027)](https://www.loveandlayover.in/blog/singapore-malaysia-7-day-itinerary.html) | 2026-12-22 |  | [singapore-malaysia-7-day-itinerary.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-malaysia-7-day-itinerary.json) |
| [Singapore to Malaysia: Train, Bus & Flight Times and Costs](https://www.loveandlayover.in/blog/singapore-to-malaysia-by-bus-or-train.html) | 2026-12-31 | [Yes](https://www.loveandlayover.in/blog/singapore-to-malaysia-hindi.html) | [singapore-to-malaysia-by-bus-or-train.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-to-malaysia-by-bus-or-train.json) |
| [Cruise From Singapore for Indians: Cost, Visa and Food](https://www.loveandlayover.in/blog/cruise-from-singapore-for-indians.html) | 2026-12-24 |  | [cruise-from-singapore-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/cruise-from-singapore-for-indians.json) |

### More trips from India (12)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [Batam Trip from Singapore for Indians: Visa, Ferry, Cost](https://www.loveandlayover.in/blog/batam-trip-from-singapore.html) | 2026-12-24 | [Yes](https://www.loveandlayover.in/blog/batam-trip-hindi.html) | [batam-trip-from-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/batam-trip-from-singapore.json) |
| [Johor Bahru Day Trip From Singapore for Indians (2027)](https://www.loveandlayover.in/blog/johor-bahru-day-trip-from-singapore.html) | 2026-12-27 |  | [johor-bahru-day-trip-from-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/johor-bahru-day-trip-from-singapore.json) |
| [Bintan Trip from Singapore: Ferry, Visa, Cost & Itinerary](https://www.loveandlayover.in/blog/bintan-trip-from-singapore.html) | 2026-12-24 |  | [bintan-trip-from-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/bintan-trip-from-singapore.json) |
| [10-Day Japan Itinerary: Tokyo, Kyoto, Fuji & Osaka (2027)](https://www.loveandlayover.in/blog/japan-10-day-itinerary.html) | 2026-12-22 |  | [japan-10-day-itinerary.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/japan-10-day-itinerary.json) |
| [Japan 5-Day Itinerary From India: Tokyo and Mt Fuji](https://www.loveandlayover.in/blog/japan-5-day-itinerary.html) | 2026-12-24 |  | [japan-5-day-itinerary.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/japan-5-day-itinerary.json) |
| [Japan Trip Cost from India: 7-Day Budget in Rupees](https://www.loveandlayover.in/blog/japan-trip-cost-from-india.html) | 2026-12-22 |  | [japan-trip-cost-from-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/japan-trip-cost-from-india.json) |
| [Bali vs Thailand for Indians: Which Is Better in 2027?](https://www.loveandlayover.in/blog/bali-vs-thailand.html) | 2026-12-24 |  | [bali-vs-thailand.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/bali-vs-thailand.json) |
| [Thailand Food Guide 2027: Street Food & Must-Try Dishes](https://www.loveandlayover.in/blog/thailand-food-guide.html) | 2026-12-22 |  | [thailand-food-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/thailand-food-guide.json) |
| [Vietnam Trip Cost From India: 7-Day Plan in Rupees (2027)](https://www.loveandlayover.in/blog/vietnam-travel-guide.html) | 2026-12-24 |  | [vietnam-travel-guide.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/vietnam-travel-guide.json) |
| [Dubai with Family: 5-Day Itinerary for Indian Families](https://www.loveandlayover.in/blog/dubai-with-family.html) | 2026-12-24 |  | [dubai-with-family.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/dubai-with-family.json) |
| [Singapore vs Thailand vs Dubai: Best First Trip?](https://www.loveandlayover.in/blog/singapore-vs-thailand-vs-dubai.html) | 2026-12-22 |  | [singapore-vs-thailand-vs-dubai.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-vs-thailand-vs-dubai.json) |
| [Southeast Asia on a Budget From India: Costs in Rupees](https://www.loveandlayover.in/blog/southeast-asia-budget-tips.html) | 2026-12-24 |  | [southeast-asia-budget-tips.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/southeast-asia-budget-tips.json) |

### Visas, flights & planning tools (5)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [Malaysia Visa for Indians 2027: Fee, Documents, How to Apply](https://www.loveandlayover.in/blog/malaysia-visa-for-indians-2027.html) | 2027-01-01 | [Yes](https://www.loveandlayover.in/blog/malaysia-visa-hindi.html) | [malaysia-visa-for-indians-2027.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/malaysia-visa-for-indians-2027.json) |
| [Visa-Free Countries for Indians: Easy Trips in 2027](https://www.loveandlayover.in/blog/visa-free-countries-for-indians.html) | 2027-01-01 |  | [visa-free-countries-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/visa-free-countries-for-indians.json) |
| [Singapore Visa for Indians 2027: Fees, Documents, Process](https://www.loveandlayover.in/blog/singapore-visa-for-indians.html) | 2026-12-31 | [Yes](https://www.loveandlayover.in/blog/singapore-visa-hindi.html) | [singapore-visa-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-visa-for-indians.json) |
| [What You Cannot Bring to Singapore From India (2027)](https://www.loveandlayover.in/blog/what-you-cannot-bring-to-singapore.html) | 2026-12-23 | [Yes](https://www.loveandlayover.in/blog/what-not-to-bring-singapore-hindi.html) | [what-you-cannot-bring-to-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/what-you-cannot-bring-to-singapore.json) |
| [India to Singapore Flights: 14 Direct Cities, Times & Fares](https://www.loveandlayover.in/blog/singapore-flights-from-india.html) | 2026-12-30 | [Yes](https://www.loveandlayover.in/blog/singapore-flights-hindi.html) | [singapore-flights-from-india.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-flights-from-india.json) |

### News stories (3)

| Guide | Last updated | Hindi version | File |
|---|---|---|---|
| [Christmas & New Year in Singapore 2026: What's On](https://www.loveandlayover.in/blog/christmas-new-year-singapore-2026.html) | 2027-01-01 |  | [christmas-new-year-singapore-2026.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/christmas-new-year-singapore-2026.json) |
| [JB–Singapore RTS Link: Opening Date, Fares & What to Know](https://www.loveandlayover.in/blog/rts-link-johor-bahru-singapore.html) | 2026-12-27 |  | [rts-link-johor-bahru-singapore.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/rts-link-johor-bahru-singapore.json) |
| [Singapore 2027: Key Changes for Indians Living & Visiting](https://www.loveandlayover.in/blog/singapore-changes-2027-for-indians.html) | 2026-12-30 |  | [singapore-changes-2027-for-indians.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/posts/singapore-changes-2027-for-indians.json) |

## Country guides

All 53 are on the [Destinations page](https://www.loveandlayover.in/destinations/). Each one has its own file in [guides](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/guides).

[Armenia](https://www.loveandlayover.in/destinations/armenia.html) · [Australia](https://www.loveandlayover.in/destinations/australia.html) · [Austria](https://www.loveandlayover.in/destinations/austria.html) · [Azerbaijan](https://www.loveandlayover.in/destinations/azerbaijan.html) · [Bali](https://www.loveandlayover.in/destinations/bali.html) · [Bhutan](https://www.loveandlayover.in/destinations/bhutan.html) · [Brunei](https://www.loveandlayover.in/destinations/brunei.html) · [Cambodia](https://www.loveandlayover.in/destinations/cambodia.html) · [Canada](https://www.loveandlayover.in/destinations/canada.html) · [Dubai](https://www.loveandlayover.in/destinations/dubai.html) · [Egypt](https://www.loveandlayover.in/destinations/egypt.html) · [Fiji](https://www.loveandlayover.in/destinations/fiji.html) · [France](https://www.loveandlayover.in/destinations/france.html) · [Georgia](https://www.loveandlayover.in/destinations/georgia.html) · [Germany](https://www.loveandlayover.in/destinations/germany.html) · [Greece](https://www.loveandlayover.in/destinations/greece.html) · [Hong Kong](https://www.loveandlayover.in/destinations/hong-kong.html) · [Iceland](https://www.loveandlayover.in/destinations/iceland.html) · [India](https://www.loveandlayover.in/destinations/india.html) · [Indonesia](https://www.loveandlayover.in/destinations/indonesia.html) · [Italy](https://www.loveandlayover.in/destinations/italy.html) · [Japan](https://www.loveandlayover.in/destinations/japan.html) · [Jordan](https://www.loveandlayover.in/destinations/jordan.html) · [Kazakhstan](https://www.loveandlayover.in/destinations/kazakhstan.html) · [Kenya](https://www.loveandlayover.in/destinations/kenya.html) · [Kyrgyzstan](https://www.loveandlayover.in/destinations/kyrgyzstan.html) · [Laos](https://www.loveandlayover.in/destinations/laos.html) · [Macau](https://www.loveandlayover.in/destinations/macau.html) · [Malaysia](https://www.loveandlayover.in/destinations/malaysia.html) · [Maldives](https://www.loveandlayover.in/destinations/maldives.html) · [Mauritius](https://www.loveandlayover.in/destinations/mauritius.html) · [Mexico](https://www.loveandlayover.in/destinations/mexico.html) · [Nepal](https://www.loveandlayover.in/destinations/nepal.html) · [Netherlands](https://www.loveandlayover.in/destinations/netherlands.html) · [New Zealand](https://www.loveandlayover.in/destinations/new-zealand.html) · [Oman](https://www.loveandlayover.in/destinations/oman.html) · [Peru](https://www.loveandlayover.in/destinations/peru.html) · [Philippines](https://www.loveandlayover.in/destinations/philippines.html) · [Portugal](https://www.loveandlayover.in/destinations/portugal.html) · [Qatar](https://www.loveandlayover.in/destinations/qatar.html) · [Seychelles](https://www.loveandlayover.in/destinations/seychelles.html) · [Singapore](https://www.loveandlayover.in/destinations/singapore.html) · [South Africa](https://www.loveandlayover.in/destinations/south-africa.html) · [South Korea](https://www.loveandlayover.in/destinations/south-korea.html) · [Spain](https://www.loveandlayover.in/destinations/spain.html) · [Sri Lanka](https://www.loveandlayover.in/destinations/sri-lanka.html) · [Switzerland](https://www.loveandlayover.in/destinations/switzerland.html) · [Taiwan](https://www.loveandlayover.in/destinations/taiwan.html) · [Thailand](https://www.loveandlayover.in/destinations/thailand.html) · [Turkey](https://www.loveandlayover.in/destinations/turkey.html) · [United Kingdom](https://www.loveandlayover.in/destinations/united-kingdom.html) · [Uzbekistan](https://www.loveandlayover.in/destinations/uzbekistan.html) · [Vietnam](https://www.loveandlayover.in/destinations/vietnam.html)

## Videos and events

| What | Where |
|---|---|
| [Moving to Singapore from India: Video Series](https://www.loveandlayover.in/videos/moving-to-singapore.html) | Video series page |
| [Indian Festivals in Singapore: Our Vlog Series](https://www.loveandlayover.in/videos/festivals-away-from-home.html) | Video series page |
| [Trips from Singapore: Malaysia and Bintan Vlogs](https://www.loveandlayover.in/videos/trips-from-singapore.html) | Video series page |
| [Exploring Singapore: Places, Food and Events on Film](https://www.loveandlayover.in/videos/exploring-singapore.html) | Video series page |
| [Couple Vlogs: Challenges, Roasts and Surprises](https://www.loveandlayover.in/videos/the-two-of-us.html) | Video series page |
| [All videos](https://www.loveandlayover.in/videos.html) | 38 video pages and 73 Shorts pages. The Shorts pages are open to visitors but hidden from Google |
| [Events 2026-12](https://www.loveandlayover.in/singapore-events/2026-12.html) | [2026-12.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/singapore-months/2026-12.json) |
| [Events 2027-01](https://www.loveandlayover.in/singapore-events/2027-01.html) | [2027-01.json](https://github.com/manesanket811-arch/loveandlayover/blob/main/data/singapore-months/2027-01.json) |

## Pages with a year in the title

These get old. Update them for the new year or season, or decide to stop.

| Guide | Last updated |
|---|---|
| [Bali vs Thailand for Indians: Which Is Better in 2027?](https://www.loveandlayover.in/blog/bali-vs-thailand.html) | 2026-12-24 |
| [Open a Bank Account in Singapore: Indians' Guide (2027)](https://www.loveandlayover.in/blog/bank-account-singapore-for-indians.html) | 2026-12-30 |
| [Chinese New Year 2027 Singapore: Dates, Events, What's Open](https://www.loveandlayover.in/blog/chinese-new-year-singapore-2027.html) | 2027-01-01 |
| [Christmas & New Year in Singapore 2026: What's On](https://www.loveandlayover.in/blog/christmas-new-year-singapore-2026.html) | 2027-01-01 |
| [Cost of Living in Singapore 2027: Monthly Budget in S$ & ₹](https://www.loveandlayover.in/blog/cost-of-living-in-singapore.html) | 2026-12-30 |
| [Dependant's Pass Singapore: Salary, Fees, Work Rules 2027](https://www.loveandlayover.in/blog/dependants-pass-singapore.html) | 2026-12-29 |
| [Can I Drive in Singapore with an Indian Licence? (2027)](https://www.loveandlayover.in/blog/driving-in-singapore.html) | 2026-12-30 |
| [भारतीय लाइसेंस पर सिंगापुर में ड्राइविंग: नियम 2027](https://www.loveandlayover.in/blog/driving-in-singapore-hindi.html) | 2026-12-30 |
| [Singapore Bills: Electricity, Water & Internet (2027)](https://www.loveandlayover.in/blog/electricity-water-internet-bills-singapore.html) | 2027-01-01 |
| [सिंगापुर से भारत सोना कितना ला सकते हैं? नियम 2027](https://www.loveandlayover.in/blog/gold-limit-hindi.html) | 2026-12-30 |
| [Hari Raya Puasa 2027 Singapore: Date, Puasa Start, Bazaars](https://www.loveandlayover.in/blog/hari-raya-puasa-singapore-2027.html) | 2026-12-31 |
| [Health Insurance in Singapore for Foreigners (2027)](https://www.loveandlayover.in/blog/health-insurance-singapore-for-foreigners.html) | 2026-12-29 |
| [Healthcare in Singapore for Indians: Real Costs (2027)](https://www.loveandlayover.in/blog/healthcare-in-singapore-for-expats.html) | 2026-12-29 |
| [How to Get a Job in Singapore from India: 2027 Guide](https://www.loveandlayover.in/blog/how-to-get-a-job-in-singapore.html) | 2026-12-29 |
| [Best Indian Restaurants in Singapore by Area (2027)](https://www.loveandlayover.in/blog/indian-restaurants-singapore.html) | 2026-12-30 |
| [IT Jobs in Singapore for Indians: Salary and EP 2027](https://www.loveandlayover.in/blog/it-jobs-in-singapore-for-indians.html) | 2026-12-24 |
| [10-Day Japan Itinerary: Tokyo, Kyoto, Fuji & Osaka (2027)](https://www.loveandlayover.in/blog/japan-10-day-itinerary.html) | 2026-12-22 |
| [Johor Bahru Day Trip From Singapore for Indians (2027)](https://www.loveandlayover.in/blog/johor-bahru-day-trip-from-singapore.html) | 2026-12-27 |
| [Malaysia Visa for Indians 2027: Fee, Documents, How to Apply](https://www.loveandlayover.in/blog/malaysia-visa-for-indians-2027.html) | 2027-01-01 |
| [Malaysia Visa 2027 हिंदी में: फ़ीस, डॉक्यूमेंट और आवेदन](https://www.loveandlayover.in/blog/malaysia-visa-hindi.html) | 2027-01-01 |
| [May 2027 Long Weekends in Singapore: 9 Days Off, 3 Leave](https://www.loveandlayover.in/blog/may-2027-long-weekend-singapore.html) | 2026-12-24 |
| [Moving to Singapore from India 2027: Steps, Costs, Worth It?](https://www.loveandlayover.in/blog/moving-to-singapore-from-india.html) | 2026-12-30 |
| [भारत से सिंगापुर कैसे शिफ़्ट हों? पूरी गाइड 2027 (हिंदी)](https://www.loveandlayover.in/blog/moving-to-singapore-hindi.html) | 2026-12-30 |
| [Best Places to Visit in Singapore: 20 Top Sights (2027)](https://www.loveandlayover.in/blog/places-to-visit-in-singapore.html) | 2026-12-30 |
| [Pongal 2027 in Singapore: Date, Little India & Open House](https://www.loveandlayover.in/blog/pongal-singapore-2027.html) | 2027-01-01 |
| [Transfer Money from Singapore to India 2027: Cheapest Ways](https://www.loveandlayover.in/blog/send-money-from-singapore-to-india.html) | 2026-12-24 |
| [Singapore 2027: Key Changes for Indians Living & Visiting](https://www.loveandlayover.in/blog/singapore-changes-2027-for-indians.html) | 2026-12-30 |
| [Singapore First-Timer Guide 2027: What to See, Do & Eat](https://www.loveandlayover.in/blog/singapore-first-timer-guide.html) | 2026-12-23 |
| [Singapore Weather in December 2026 & Things to Do](https://www.loveandlayover.in/blog/singapore-in-december.html) | 2026-11-26 |
| [सिंगापुर में नौकरी कैसे पाएँ? भारतीयों के लिए गाइड 2027](https://www.loveandlayover.in/blog/singapore-job-hindi.html) | 2026-12-24 |
| [Singapore and Malaysia Itinerary: 7 Days (2027)](https://www.loveandlayover.in/blog/singapore-malaysia-7-day-itinerary.html) | 2026-12-22 |
| [Singapore MRT Map 2027: All Lines, Stations and Fares](https://www.loveandlayover.in/blog/singapore-mrt-map-and-guide.html) | 2026-12-28 |
| [Singapore Public Holidays 2027: List and Phone Calendar](https://www.loveandlayover.in/blog/singapore-public-holidays-2027.html) | 2026-12-31 |
| [MOE School Holidays 2027: Singapore Term & Holiday Dates](https://www.loveandlayover.in/blog/singapore-school-holidays-2027.html) | 2026-12-23 |
| [Singapore Trip Cost from India 2027: 4, 5 & 7 Days in ₹](https://www.loveandlayover.in/blog/singapore-trip-cost-from-india.html) | 2026-12-30 |
| [Singapore Jane Ka Kharcha 2027: सिंगापुर ट्रिप कितने में?](https://www.loveandlayover.in/blog/singapore-trip-cost-hindi.html) | 2026-12-30 |
| [Singapore Visa for Indians 2027: Fees, Documents, Process](https://www.loveandlayover.in/blog/singapore-visa-for-indians.html) | 2026-12-31 |
| [Singapore Visa for Indians हिंदी में: फ़ीस, नियम 2027](https://www.loveandlayover.in/blog/singapore-visa-hindi.html) | 2026-12-31 |
| [Singapore with Parents or Kids: Family Trip Guide 2027](https://www.loveandlayover.in/blog/singapore-with-parents-and-kids.html) | 2026-12-23 |
| [Study in Singapore From India: Fees, Marks, Work (2027)](https://www.loveandlayover.in/blog/study-in-singapore-from-india.html) | 2026-12-23 |
| [Thailand Food Guide 2027: Street Food & Must-Try Dishes](https://www.loveandlayover.in/blog/thailand-food-guide.html) | 2026-12-22 |
| [Thaipusam 2027: Date, Singapore Route Map & Road Closures](https://www.loveandlayover.in/blog/thaipusam-singapore-2027.html) | 2027-01-01 |
| [Vietnam Trip Cost From India: 7-Day Plan in Rupees (2027)](https://www.loveandlayover.in/blog/vietnam-travel-guide.html) | 2026-12-24 |
| [Visa-Free Countries for Indians: Easy Trips in 2027](https://www.loveandlayover.in/blog/visa-free-countries-for-indians.html) | 2027-01-01 |
| [भारत से सिंगापुर क्या नहीं ले जा सकते? पूरी लिस्ट 2027](https://www.loveandlayover.in/blog/what-not-to-bring-singapore-hindi.html) | 2026-12-30 |
| [What You Cannot Bring to Singapore From India (2027)](https://www.loveandlayover.in/blog/what-you-cannot-bring-to-singapore.html) | 2026-12-23 |
| [Singapore Work Permit & S Pass for Indians (2027 Guide)](https://www.loveandlayover.in/blog/work-permit-and-s-pass-singapore.html) | 2026-12-24 |
| [सिंगापुर Work Permit और S Pass: सैलरी, फ़ीस, नियम 2027](https://www.loveandlayover.in/blog/work-permit-s-pass-hindi.html) | 2026-12-24 |

## What runs by itself

**On GitHub** (see the [Actions page](https://github.com/manesanket811-arch/loveandlayover/actions))

| When | Job | What it does |
|---|---|---|
| Every morning | [daily-briefing.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/daily-briefing.yml) | Writes the daily news briefing. Uses the paid Anthropic credit |
| Every day | [update-channel-stats.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/update-channel-stats.yml) | Media kit numbers and the SGD to INR rate |
| Every night | [monthly-events.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/monthly-events.yml) | Switches the events page to the new month on the 1st |
| Fridays | [update-videos.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/update-videos.yml) | Adds your new YouTube videos. You can also run it by hand |
| Mondays and Thursdays | [site-health.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/site-health.yml) | Looks for broken links, pages and partner links. Opens an issue if something is wrong |
| Mondays | [lighthouse-weekly.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/lighthouse-weekly.yml) | Speed check on phones |
| 1st of the month | [stale-content.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/stale-content.yml) | Lists country guides that need a review, and checks every link to other websites. Opens an issue if one is broken or hacked |
| 5th of the month | [update-rents.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/update-rents.yml) | HDB rents, electricity and gas prices |
| 10th of the month | [visa-watch.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/visa-watch.yml) | Looks for changes on official visa pages |
| 27th of the month | [update-prices.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/update-prices.yml) | Grocery prices |
| After every change | [deploy-pages.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/deploy-pages.yml) | Puts the site online and tells Bing about new pages |
| After every content change | [rebuild-site.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/rebuild-site.yml) | Rebuilds all pages, and this map |
| After every design change | [minify.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/minify.yml) | Makes the design files smaller |
| By hand, or when the payment code changes | [deploy-worker.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/deploy-worker.yml) | Payment service for paid calls |
| By hand | [fetch-destination-images.yml](https://github.com/manesanket811-arch/loveandlayover/blob/main/.github/workflows/fetch-destination-images.yml) | Downloads free photos from Wikimedia |

**With Claude.** These repeat. One-time reminders are in your list of scheduled tasks in the Claude app.

| When | What it does |
|---|---|
| Mondays | Checks which pages Google has and updates the indexing list (#122) |
| Sundays | Drafts the WhatsApp and Instagram roundup |
| 3rd of the month | Search Console report and up to three page fixes |
| 24th of the month | Researches next month's events |

## Services we use

| Service | What for |
|---|---|
| GitHub | Holds everything, runs the jobs and publishes the site |
| Hostinger | The domain loveandlayover.in |
| Cloudflare | Small service for payments and timed jobs |
| Google Search Console and Analytics | Search results and visitors |
| YouTube, Instagram, WhatsApp Channel | Where the site links to |
| Klook, Wise, evisas.com | Partner links that can earn money |
| Cal.com | Bookings for the free call |
| Anthropic | Writes the daily briefing |

## Pages Google doesn't list

Visitors can open these, but they stay out of Google on purpose.

| Page | What it is for |
|---|---|
| [Page not found](https://www.loveandlayover.in/404.html) | Shown when a link is wrong |
| [Instagram links page](https://www.loveandlayover.in/links.html) | Link page for your Instagram bio |
| [Contact](https://www.loveandlayover.in/contact.html) | Contact details |
| [Privacy policy](https://www.loveandlayover.in/privacy.html) | Privacy policy |
| [Terms](https://www.loveandlayover.in/terms.html) | Terms |
| [Refund policy](https://www.loveandlayover.in/refund-policy.html) | Refund policy, needed for payments |
| [Photo credits](https://www.loveandlayover.in/credits.html) | Photo credits. Writes itself |
| [Booking thank-you](https://www.loveandlayover.in/ask-us-thanks.html) | Thank-you page after a paid booking |

**Old addresses that forward to another page:** `/faq.html` to `/destinations/`, `/itinerary-builder.html` to `/destinations/`, `/newsletter.html` to `/`, `/resources.html` to `/trip-finder.html`, `/testimonials.html` to `/work-with-us.html`

## Documents and records

| Where | What |
|---|---|
| [docs/brands/](https://github.com/manesanket811-arch/loveandlayover/blob/main/docs/brands) | Brand pitches, target list, link messages and the guest article |
| [docs/social/](https://github.com/manesanket811-arch/loveandlayover/blob/main/docs/social) | Scripts, captions and launch posts for Reels, YouTube and WhatsApp |
| [docs/backup-plan.md](https://github.com/manesanket811-arch/loveandlayover/blob/main/docs/backup-plan.md) | What to do if the site goes down |
| [CLAUDE.md](https://github.com/manesanket811-arch/loveandlayover/blob/main/CLAUDE.md) | Rules Claude follows here: issues and the indexing list |

- [Links waiting for Google](https://github.com/manesanket811-arch/loveandlayover/issues/122)
- [Everything still open](https://github.com/manesanket811-arch/loveandlayover/issues)
- [Everything we've finished](https://github.com/manesanket811-arch/loveandlayover/issues?q=is%3Aissue+is%3Aclosed)
