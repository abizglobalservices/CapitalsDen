# Change List, Round without-client v12, Date 2026-12-30

Site: Capital's Den
Branch: changes/2026-12-30-without-client-v12
Scope lock, sirf ye files/sections badlenge: traders-hub/index.html (Technicals, Fundamentals, PSX tab), about/index.html (hero), index.html (showcase panel plant imgs), assets/theme/style.css (showcase plant rule, about hero logo, hub pivot/ff/psx note styles), assets/theme/home.css aur assets/theme/home.js (panel plant CSS/JS reference hatana), trading-game/game/index.html (lead LINKS aur note), AGENTS.md (retry rule), SITE-CONTEXT.md, CHANGE-LIST.md, stamp ?v=11 se ?v=12 saari HTML.
Nahi badlega: footer opacity 20% text safed, WhatsApp community link, booking 6 options, client walay items (PDF text, mentor cards, FAQs, review screenshots, social links, Field Notes faisla, About timeline faisla).

| No | Page/Section | Purani value | Nayi value | Saboot | Haal |
|----|--------------|--------------|------------|--------|------|
| C01 | Traders Hub Technicals | Pivot Points table nahi, sirf TradingView summary/MA | Har 6 symbol par TradingView advanced chart Pivot Points Standard study ke saath, auto update, source saaf likha. Table ke liye asal muft CORS data na mila to Partly | Hub technicals tab mein 6 pivot chart, screenshot | Partly |
| C02 | Traders Hub Fundamentals | TradingView calendar | ForexFactory asal embed try, band ho to TradingView barkarar aur FF link add, wajah saboot | FF headers: calendar X-Frame-Options SAMEORIGIN 403, XML par CORS nahi | Partly |
| C03 | Traders Hub PSX tab | dps.psx.com.pk link | Page ke andar embed try, band ho to link barkarar wajah saboot | dps headers X-Frame-Options SAMEORIGIN, frame-ancestors self | Partly |
| C04 | About hero | Heading About Capital's Den, logo alag nahi, purani lede line baqi | Logo heading ke saath, purani lede/pre line hatao jo the power to create money wali baat se judi hai | About screenshot 393/1280, purani line gintee 0 | Done |
| C05 | Home showcase services panels | panel__plant 4 imgs display none se chhupi | Imgs aur CSS rule asal mein hatao, gintee 0, layout waisa hi | grep panel__plant 0, home screenshot | Done |
| C06 | Trading Game lead form | LEAD_URL khaali, LINKS khaali, details kahin nahi jateen | Tayyari: LINKS Book a Call page se joray, modal mein saaf note details yahan save nahi hotin, Book a Call par bharni hongi. Asal lead jagah client faisla, Partly | Game modal screenshot, LINKS values | Partly |

Unclear, client se poochna hai:
- Game lead asal mein kahan jaye CRM email WhatsApp Q4
- Pivot Points exact table ke liye Investing.com account ya paid data source Q5

Reviewer check:
- Har item preview par verify hua: alag reviewer agent se
- Purani value ki poori site search gintee: report mein
- Baseline se unrelated farq: report mein
- Test pass: local verify script

Gintee: Kul 6, Done 2, Partly 4, Not done 0
Kul 25 video changes mein ab: Done 11, Partly 14, Not done 0
