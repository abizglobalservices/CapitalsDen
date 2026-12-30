# Website Change Rules, har chat ke liye lazmi

Ye file repo ke andar hai. Jo bhi chat is site par kaam kare, pehle ye file parhe. Chat ki yaad par bharosa nahi, ye file hi qanoon hai.

1. Kaam se pehle ~/workspace/global-website-rules-100.md parho, saaray 100 rules lago hain.
2. Seedha main branch par kaam mana hai. Har round ki alag branch: changes/<date>-<round>.
3. Kaam shuru karne se pehle CHANGE-LIST.md banao: C01, C02 numbered items, page, section, exact purani value, exact nayi value, saboot. List na ho to kaam shuru nahi hoga, CI fail kar dega.
4. Scope lock: CHANGE-LIST mein likho kin files aur sections ko haath lagega. Is se bahar ki file badli to CI fail.
5. Baseline screenshots kaam se pehle lo: 320, 393, 768, 1024, 1280.
6. Sirf list walay items karo. Nayi cheez nazar aaye to note karo, khud mat badlo.
7. Har item ke baad teen sawal: change lag gaya, baqi sab waisa hi hai, kuch toota to nahi.
8. Purani value ki poori site search karo, gintee zero aani chahiye, gintee report mein likho.
9. Jo banaye wohi check na kare. Alag reviewer agent list utha kar preview par har item verify kare.
10. Report gintee ke saath: kul, Done, Partly, Not done. Partly ko Done kabhi mat likho.
11. Deploy sirf test pass aur Sardar ke phone check ke baad. ?v=N stamp lazmi.
12. Kuch kharab ho to pehle restore, phir chotay qadam mein dobara.
13. Jab tak saaray changes mukammal na hon, reh gaye aur Partly items ko Sardar ki dobara approval ke baghair bar bar mukhtalif tareeqon se try karte raho. Rukna sirf asal client tafseel, asal link, qeemat ya faislay par hai jo invent nahi ho sakta. Client ko bhejna, paisa, delete is mein shaamil nahi. (Sardar, 2026-12-30)
