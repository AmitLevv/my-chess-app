# ♟️ השחמט של עמית / Amit's Chess

אפליקציית שחמט בדפדפן – משחק נגד מחשב עם שלוש רמות קושי, מנוע מינימקס, ולוג מנוע לניתוח.

A browser chess app — play against the computer with three difficulty levels, minimax engine, and engine logging.

---

## תכונות / Features

- **משחק נגד מחשב** – אתה בלבן, המחשב בשחור  
- **שלוש רמות קושי** – קל (אקראי), בינוני (עומק 2), קשה (עומק 4)  
- **מנוע מינימקס עם Alpha-Beta** – המחשב לא מבצע מסעים "הפוכים" (ימנה-שמאלה)  
- **הכתרה** – בחירת כלי בעת קידום רגלי  
- **לוג מנוע** – צפייה בציון, עומק ומסעים שנבחנו (בממשק ובקונסול)  
- **ממשק עברי** – הודעות סיום משחק, תור, היסטוריית מסעים  

---

## התקנה והרצה / Setup

```bash
npm install
npm run dev
```

נפתח בכתובת: `http://localhost:5173`

בנייה לפרודקשן:

```bash
npm run build
npm run preview
```

---

## טכנולוגיות / Tech Stack

| | |
|---|---|
| **React** | UI |
| **Vite** | Build & dev server |
| **chess.js** | לוגיקת שחמט, חוקים, FEN |
| **react-chessboard** | לוח גרירה-והנחה |

מנוע השחמט (מינימקס + Alpha-Beta) ממומש ב-`src/chessEngine.js`.

---

## מבנה הפרויקט / Project Structure

```
src/
  App.jsx       # לוח, תור, רמות קושי, לוג, הכתרה
  App.css       # עיצוב
  chessEngine.js # מנוע: הערכה, מינימקס, סינון מסע הפוך
  main.jsx
  index.css
```

---

## העלאה ל-GitHub / Push to GitHub

1. **צור ריפו חדש ב-GitHub**  
   GitHub → New repository → שם (למשל `my-chess-app`) → Create (בלי README / .gitignore).

2. **בתיקיית הפרויקט** (אם עדיין אין git):

   ```bash
   cd my-chess-app
   git init
   git add .
   git commit -m "Initial commit: chess app with engine and levels"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/my-chess-app.git
   git push -u origin main
   ```

   החלף `YOUR_USERNAME` בשם המשתמש שלך ב-GitHub.

3. **אם כבר יש git** (רק להוסיף remote ולדחוף):

   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/my-chess-app.git
   git branch -M main
   git push -u origin main
   ```

---

## רישיון / License

MIT.
