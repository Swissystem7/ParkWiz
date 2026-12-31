# ParkWiz — שחרור ל־Play: חמשת הצעדים של אבירן

האפליקציה היא PWA ‏(‏`manifest.json` + ‏`sw.js`) על GitHub Pages ב־`swissystem7.github.io/ParkWiz/`. לא הייתה בריפו שום אריזת Android; האריזה ל־Play היא TWA, והמניפסט שלה מוכן ב־`twa-manifest.json` בשורש הריפו.

**שם החבילה במניפסט — `com.swissystem.parkwiz`** — לפי המוסכמה `com.swissystem.*` של שאר האפליקציות, כפי שהוצע בהנחיית הגל השני (2026-12-31). ל־ParkWiz עוד אין רשומה ב־Play, ושם החבילה קבוע מרגע יצירת האפליקציה — לא משנים אותו אחר כך.

הערת אייקונים: במניפסט הרשת היה רק `icon.svg`. ‏Play/Bubblewrap דורשים PNG: ‏`icon-512.png` ו־`icon-maskable-512.png` רונדרו מה־SVG של האפליקציה עצמה (המסכה — אותה גרפיקה ב־80% על רקע האייקון), ונוספו גם ל־`manifest.json`.

בנייה (מחוץ לריפו, על המחשב של אבירן, כמו ב־TrainerHub): מעתיקים את `twa-manifest.json` לתיקיית עבודה ומריצים `bubblewrap build` — הפלט `app-release-bundle.aab`. **לא** מריצים `bubblewrap init --manifest=./twa-manifest.json`: בגרסה הנוכחית של ה־CLI הוא מקבל רק URL של web manifest ונכשל על קובץ מקומי (נבדק בחזרת בנייה, 2026-12-31; ההסבר המלא ב־TrainerHub). ה־keystore נוצר מקומית (`keytool -genkeypair`) ולא נכנס לריפו. ההוראות המלאות לפקודות נמצאות ב־TrainerHub, ‏`scripts/build-twa.md` — אותו נוהל בדיוק.

## חמשת הצעדים (כל אחד עושה אבירן בעצמו ב־Play Console)

1. **אימות זהות** — ב־Play Console, עם מסמך מזהה אישי. אין מה להעתיק מהקוד. **שאלה:** האם כבר בוצע לחשבון הזה? (אותו חשבון מפתח כמו שאר האפליקציות — אם בוצע שם, זה מכסה גם את האפליקציה הזו.)
2. **אימות מכשיר** — אימות טלפון/Android לפי מה שה־Console מבקש. אין מה להעתיק מהקוד. **שאלה:** האם כבר בוצע?
3. **הפעלת Play App Signing** — בהעלאת ה־AAB הראשונה; אחרי ההפעלה מעתיקים את טביעת ה־SHA-256 מ־Release ← Setup ← App integrity ← Play app signing, ומדביקים אותה **בריפו השורש** (Swissystem7.github.io), ב־`apps/assetlinks.config.json`, ברשומה של parkwiz, בשדה `sha256Fingerprint` — או פשוט שולחים אותה ל־Muse ומריצים `npm run set-fingerprint -- --app parkwiz --sha <value>` שם. עד אז הרשומה pending ובדיקת ה־GATE שם אדומה — בכוונה.
4. **12 בודקים ל־Closed test** — ‏Testing ← Closed testing: רשימת בודקים עם כתובות האימייל שאבירן מספק. **שאלה:** מהי רשימת האימיילים? (לא קיימת בקוד; צריך 12 לפחות.)
5. **העלאת ה־AAB** — ‏Release ← Production (או Closed testing קודם): מעלים את `app-release-bundle.aab` מהבנייה. תנאי מקדים: שם החבילה כמוסכם למעלה והמניפסט תואם אותו.

## למה צריך את רשומת השורש

ה־TWA נפתח במסך מלא רק אם `https://swissystem7.github.io/.well-known/assetlinks.json` מכיל רשומה עם שם החבילה של ParkWiz והטביעה מצעד 3. הקובץ נבנה בריפו השורש מהקונפיג `apps/assetlinks.config.json` — הרשומה של ParkWiz היא החמישית שם, עם טביעה ריקה עד שתהיה אמיתית.
