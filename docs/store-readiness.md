# מוכנות לחנות — ParkWiz

בדיקת מוכנות בלבד, 2.1.2027, על master נקי (`d98b2fe`). שום קוד לא שונה במסמך הזה. כל שורה מגובה בקובץ או בבדיקה שרצה בפועל.

| בדיקה | תוצאה |
|---|---|
| פרויקט TWA | יש — `twa-manifest.json` **בשורש הריפו** (Bubblewrap; אין תיקיית `android/` בריפו הזה). פרויקט האנדרואיד שנוצר ממנו וה־keystore אינם ב־repo; הבנייה נעשית מחוץ לריפו לפי `docs/play-release.md` |
| שם חבילה | `com.swissystem.parkwiz` (מתוך twa-manifest) |
| גרסה / versionCode | appVersion ‏`"1.0.0"` / appVersionCode ‏`1` |
| webManifestUrl | `https://swissystem7.github.io/ParkWiz/manifest.json` — קובץ המאניפסט של האפליקציה נקרא manifest.json (לא .webmanifest), וה־TWA מצביע עליו נכון |
| host / startUrl | `swissystem7.github.io` / `/ParkWiz/pilot-compare.html` |
| מפתח חתימה ב־twa-manifest | `signingKey` מצביע על `./android.keystore` מקומי (alias ‏`android`) — קובץ ה־keystore לא ב־repo |
| עמוד פרטיות | `privacy.html` מאוחד (כולל סעיף הפיילוט, ‏#794) וחי (200) ב־`https://swissystem7.github.io/ParkWiz/privacy.html` |
| מסמכי חנות | הושלמו — `docs/store-listing.md` ו־`docs/play-submission.md` (‏#796) ב־master. מסמך ההגשה פותח בגילוי הגלוי שהאפליקציה היא דמו עם סיכויי בסיס קבועים ושעמוד המצלמה הוא הדגמה מקומית שלא מזינה את המפה. אימייל איש הקשר: aviran2606@gmail.com |
| assetlinks | **חסר — ממתין בכוונה.** בקובץ החי `swissystem7.github.io/.well-known/assetlinks.json` אין רשומה ל־`com.swissystem.parkwiz` (נבדק 2.1.2027; 12 רשומות אחרות קיימות). הרשומה תיווצר רק עם טביעת ה־SHA-256 של Play App Signing, שקיימת רק אחרי העלאת ה־AAB הראשונה והפעלת החתימה — עד אז ה־TWA ייפתח כ־Custom Tab. הנוהל המלא ב־`docs/play-release.md`; שום טביעה לא הומצאה |
| AAB | **לא נבנה** — אין AAB ל־ParkWiz; הבנייה מתוארת ב־`docs/play-release.md` כצעד עתידי על המחשב של הבעלים |
| סוויטת בדיקות | `npm test` (node --test) — **3,413 עוברות / 0 נכשלות** על master נקי (נמדד היום) |

## מה שנשאר לבעלים

1. **בניית ה־AAB** — מחוץ לריפו, על המחשב של הבעלים, לפי `docs/play-release.md` (אותו נוהל כמו TrainerHub, ‏`scripts/build-twa.md` שם).
2. **Play App Signing וטביעת האצבע** — בהעלאה הראשונה מפעילים את Play App Signing, מעתיקים את טביעת ה־SHA-256 מ־App integrity, ומפרסמים את רשומת ה־assetlinks דרך ריפו השורש (`npm run set-fingerprint -- --app parkwiz`). **נדרש מאבירן** — הטביעה לא קיימת לפני כן ואסור להמציא אותה.
3. **ההגשה עצמה** — 12 בודקי הטסט הסגור וההגשה ב־Play Console, לפי `docs/play-submission.md`.
4. העלאת `appVersionCode` בכל עדכון אחרי ההעלאה הראשונה.
