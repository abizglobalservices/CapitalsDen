# Site Context, is site ki pakki maloomat

Ye file har round ke baad update hogi. Nayi chat pehle ye parhegi, taake client ki baat dobara samajhne mein ghalti na ho.

## Site
Naam: Capital's Den
Live link: https://abizglobalservices.github.io/CapitalsDen/?v=16
Repo: github.com/abizglobalservices/CapitalsDen, local ~/workspace/bullionite/site
Platform/hosting: GitHub Pages, branch main, root. Front-end static copy, forms disabled (form-guard.js), backend nahi.
Deploy tareeqa: branch par kaam, merge main, push, unified stamp ?v=N har asset par, live verify.

## Pakki values, ye kabhi guess nahi hongi
Phone/WhatsApp: asal community invite link https://chat.whatsapp.com/LNNUajKDKimLR6Cjjtjvij form-guard.js CD_WHATSAPP_COMMUNITY_URL mein laga hai (?v=11, Sardar ne 2026-12-28 diya). Saaray Join buttons, floating pill aur contact join button isi par nayi tab mein jatay hain.
Email: info@capitalsden.com
Address: contact page par Newport address Sardar ke faislay par barkarar.
Qeematain: store visual catalogue, payment route faisla baaki.
Naam aur titles: Mukarram Mawjood, Founder, Head of Trading and Mentor. Journey September 2023, gold, silver, crude oil, company stocks.
Social footer paanch naam: LinkedIn, Facebook, Instagram, YouTube, Twitter sirf naam, asal links baaki, form-guard.js CD_SOCIAL_LINKS ek jagah.

## Pages aur sections ka naqsha
- Menu tarteeb: About, Our Services, Trading Game, Traders Hub, Blog, Contact, Book a Call. Soon hat chuka, asal game laga hai.
- 4 services: One-on-One Mentorship, PMEX Account, PSX Account, Forex/CFD/Crypto Account. Trading Simulator services mein nahi.
- Book a Call 10 minutes, Pakistan Time (PKT), booking options 6: Inquiry, For Collaboration And Promotion, Open Free Demo Account, Open Pakistan Mercantile Exchange Account, Open Pakistan Stock Exchange Account, Open Forex/CFD/Crypto Account.
- Book heading asal: "Trade with a plan, not a guess."
- Footer: About, Platforms (MetaTrader 5 sirf naam), Quick Links sirf 4, Support info@capitalsden.com, risk disclaimer. Footer background opacity 20%, text rang original safed.
- Traders Hub: sessions, crypto, workspace tabs, Technical Summary Matrix demo snapshot (sample values, live nahi), Regulated Onboarding 3 steps PMEX/PSX checklist.

## Faislay jo ho chuke hain
- 2026-12-28 Sardar: info@capitalsden.com hi rahega, community link later, Platforms sirf naam, booking options 5, trading game later, contact Newport address rehne do.
- 2026-12-28 Sardar: footer section opacity sirf 20%, text ka colour change mana hai.
- 2026-12-28 Sardar: Change Control System har website chat mein, jaali pehle phir kaam.
- 2026-12-28 Sardar: "do it and do partly ones", Antigravity terminal hisay aur heading ghalti ?v=8 mein.

## Ghaltiyon ka record
- Footer opacity round mein text rang khud se gehra hara kar diya tha, Sardar ne mana kiya. Sirf jo kaha jaye wohi badlo.
- Book heading "Try it with a plan" ghalat suna gaya tha, asal "Trade with a plan" hai, screen frame se pakra gaya.
- Antigravity terminal ke 4 hisay pehle round mein miss hue thay, video dobara frame check se mile. Screen par dikhayi cheez bhi change list mein aati hai.

## Round ?v=9, 2026-12-28
- Audio recheck miss lagay: footer socials chaar naam, doosri service
  Forex Trading CFDs, services peeche phool patte hatay, store Coming
  Soon label, booking options exact lambay naam, book fields active
  phone/WhatsApp/main query, submit button Book a Call.
- Responsive fix: home 320 four-facts card overlap, hub 393 matrix
  table side scroll.
- Partly baqi: community/social asal links, Trading Game tafseel,
  Traders Hub APIs/charts tafseel, mentor tafseel, asal FAQs.

## Round ?v=11, 2026-12-28
- Sardar ne asal WhatsApp Community invite link diya, form-guard.js
  slot mein laga. Pill script ke baad aata tha is liye rewrite DOM
  tayyar honay par chalta hai, contact join mailto button bhi isi
  link par jata hai.
- Partly baqi: social asal links, Trading Game tafseel, Traders Hub
  APIs/charts tafseel, mentor tafseel, asal FAQs.

## Round ?v=13, 2026-12-30 without-client
- Pivot Points: TradingView advanced chart Pivot Points Standard study 6 symbols Technicals mein, auto update. Exact table ke liye asal muft CORS data nahi mila (Stooq bot block, Binance 451, Yahoo CORS nahi, Investing widget 403), Partly.
- ForexFactory calendar embed band hai (X-Frame-Options SAMEORIGIN, feed par CORS nahi), TradingView calendar barkarar, FF link add. Partly.
- PSX dps embed band hai (X-Frame-Options SAMEORIGIN, frame-ancestors self), official link barkarar. Partly.
- About hero logo heading ke oopar, purani power-to-create-money lines hatayeen. Done.
- Home showcase panel plant imgs, CSS aur JS reference asal mein hataye, gintee 0. Done.
- Game lead tayyari: LINKS Book a Call page se joray, modal note details yahan save nahi hotin. Asal lead jagah client faisla Q4, Partly.
- Naya global rule repo AGENTS.md mein: Partly items bar bar mukhtalif tareeqon se try, dobara approval nahi.
- Kul 25 mein ab Done 11, Partly 14.

## Round ?v=13, 2026-12-31 check again
- Home showcase panels puranay naam par thay, naye 4 services lagay.
- Academy 30-minute call aur Book Free Session purana tha, 10-minute
  call aur Book a Call hua.
- Our Services aur About se phool patte tasaveer hatayeen, One method
  line hati, book page se individual naam hata company aaya,
  CD_SOCIAL_LINKS mein twitter key add, Visit Store visible link.
- Kul 25 video items sakht gintee: Done 12, Partly 13, Not done 0
  (C19 aur C20 ab Done). Baqi Partly client PDF, social links,
  faislay, pivot table, FF/PSX embed hadd, game lead jagah.

## Round ?v=15, 2026-12-31 hub widget fix
- Technicals 6 TA widgets aur Fundamentals calendar chhupe tab mein load ho kar TradingView Something went wrong dete thay. Ab data-cd-tv-lazy placeholder, tab khulne par form-guard.js asal script inject karta hai, 8 second mein iframe na aaye to ek retry. Config wahi: symbols OANDA:XAUUSD/XAGUSD, BITSTAMP:BTCUSD/ETHUSD, TVC:USOIL, FX:EURUSD, interval 1D, locale en, theme light.
- 404 page gehre ghalat URL par tootta tha: style.css, logo 2 aur contact link relative thay, ab /CapitalsDen/ absolute. Relative gintee 0.
- Local headless mein TradingView network band hai, pivot/live widgets bhi iframe 0, script curl 200 sab. Asal load responsivetesttool aur Sardar phone par confirm hoga.

## Round ?v=15, 2026-12-31 hub TA widget direct iframe
Asal browser saboot v14: Technicals TA 0/12 Something went wrong, pivot 12/12. Symbols durust thay, script embed tareeqa fail. TA 6 aur calendar direct tradingview-widget.com iframe, tab khulne par src. Asal load parent cloud check baqi.

## Round ?v=16, 2027-01-01 hub TA widget numeric height
Asal browser saboot v15: TA gauge 0/12, calendar load, pivot 12/12. Ek symbol par 15 variants test: purani config width/height 100% string aur displayMode single skeleton par rukti thi. Chala hua variant direct iframe, interval 1D, width 425 numeric, height 980 numeric, displayMode multiple, Summary/Oscillators/Moving Averages teeno poore. Wahi 6 symbols par lagaya, card height 980. Local asal page 393/768 par Gold/Silver data load verify, responsive overflow 0. Parent cloud aur Sardar phone final confirm baqi.
