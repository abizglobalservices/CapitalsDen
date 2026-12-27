# CHANGE-LIST, Capital's Den round ?v=8, 2026-12-28

Sardar ka hukm 2026-12-28 04:45 PKT exact: "do it and do partly ones"
Source: Modifications.mp4 dobara check reports
docs/modifications-audit-v7-2026-12-28.md (Done 12, Partly 6) aur
docs/modifications-video-recheck-frames-2026-12-28.md (4 Antigravity
terminal groups miss, 1 heading ghalti).

## Scope lock
Sirf ye files/sections chhooyenge:
- book/index.html (C01 heading)
- index.html (C02 stats bar, C05 follow section, footer social line)
- traders-hub/index.html (C03 workspace tabs/table, C04 onboarding,
  footer social line)
- assets/theme/style.css (naye sections ki styling, maujooda rules
  nahi badlenge, footer opacity 20% aur text rang original barkarar)
- assets/form-guard.js (C05 social links ki ek jagah changeable
  jagah, WhatsApp wali tarah, aur C03/C04 tabs ka chhota handler)
- saaray 195 HTML footer social line (C05 LinkedIn naam) aur
  stamp ?v=7 se ?v=8
- jaali files: AGENTS.md, CHANGE-LIST.md, CHANGE-LIST-TEMPLATE.md,
  INTAKE-TEMPLATE.md, SITE-CONTEXT.md, .github/, scripts/, tests/
Is se bahar kuch nahi badlega: menu tarteeb, 4 services, footer
opacity 20% text rang original safed, info@capitalsden.com,
Platforms sirf naam, booking options 5, contact Newport address,
animations pinned.

## Items
- C01 Book heading: purani "Try it with a plan, not a guess."
  nayi asal "Trade with a plan, not a guess." book/index.html
  h1 aur aria-label. Saboot: purani value poori site search 0,
  nayi heading live book page par.
- C02 Home stats bar: "4 Events / Interactive Demo Game",
  "Live PKT / Market Sessions Bar", "SECP Route / PMEX & PSX
  Accounts" home brief ke baad. Saboot: teeno live home par,
  responsive overflow 0.
- C03 Traders Hub workspace: kicker "For Traders Workspace",
  heading "Sessions, Fundamentals, Technicals & PSX Desk", tabs
  Market Sessions, Fundamentals & News, Technicals, PSX Top
  Stocks. Technicals tab mein Technical Summary Matrix table
  exact rows XAU/USD 2,642.50 STRONG BUY, EUR/USD 1.0428
  NEUTRAL, GBP/USD 1.2564 SELL, PMEX WTI Crude 70.18 SELL,
  PSX KSE-100 114,280 BUY, saath saaf demo/sample note, live
  prices ka dawa nahi. Baqi tabs maujooda maloomat se, kuch
  invent nahi. Saboot: tabs click par panel badle, table live.
- C04 Regulated Onboarding hub par: "Begin trading in 3 simple
  steps", Register & Verify KYC, Fund Securely in PKR, Trade &
  Learn With Support, PMEX/PSX tabs, "SECP & PMEX Licensed
  Route", REQUIRED CHECKLIST Valid CNIC/NICOP, Personal bank
  IBAN/cheque copy, Proof of income, Nominee CNIC copy, button
  Open PMEX Account book/?for=pmex par, PSX tab button Open PSX
  Account book/?for=psx par. Saboot: tabs kaam karein, button
  book page par sahi option chuna hua.
- C05 Follow Capital's Den Daily Breakdowns home par:
  Instagram Reels, YouTube, Facebook Page sirf naam, jhoota
  link nahi. Footer mein company LinkedIn naam 195/195 pages.
  Asal links ke liye form-guard.js mein ek jagah changeable
  CD_SOCIAL_LINKS. Saboot: naam live, social domain links 0.

## Partly, client tafseel par rukay, invent nahi hoga
- P01 Asal WhatsApp community link baaki.
- P02 Asal LinkedIn/Instagram/YouTube/Facebook links baaki.
- P03 Asal Trading Game tafseel baaki, demo barkarar.
- P04 Mentor likhi tafseel baaki.
- P05 Client ke asal FAQs baaki.

## Verify
Baseline screenshots 320/393/768/1024/1280 pehle. Har item:
change maujood, baqi unchanged, kuch toota nahi. Local test,
responsive headless 320/360/393/768/1024 home hub book overflow
0, menu, pinned slow scroll pause reverse, game 80/80, sweep
purani branding 0. Merge main, stamp ?v=8, Pages live verify.
Sardar phone check final gate.
