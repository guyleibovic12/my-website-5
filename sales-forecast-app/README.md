# Sales Forecast – Full Stack (Render-ready)

תיקייה זו כוללת **backend** (FastAPI + Pandas) ו־**frontend** (React + Vite) + קובץ `render.yaml` ל־Render.

## פריסה ב־Render (מומלץ)
1. דחוף את התיקייה הזו ל־GitHub (לא כ־ZIP – אלא קבצים ותיקיות).
2. ב־Render: **New → Blueprint** ובחרו את הריפו וה־branch שלכם.
3. Render תיצור:
   - שירות `sales-backend` (Docker, פורט 8000).
   - אתר סטטי `sales-frontend` (נבנה עם Vite).  
     משתנה `VITE_API_URL` יקושר אוטומטית לכתובת של ה־backend.

## מקומי
### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # ב-Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
### Frontend
```bash
cd frontend
npm i
npm run dev
```
גלשו ל־http://localhost:5173, הקלידו ב־DevTools:
```js
window.__API__ = "http://localhost:8000";
```
או הגדירו `.env` עם:
```
VITE_API_URL=http://localhost:8000
```

## מבנה
- **/backend** – FastAPI עם `/`, `/ingest`, `/train`
- **/frontend** – מסך אחד: בדיקת חיבור, העלאה, אימון, תצוגת תוצאות
- **render.yaml** – מייצר שני שירותים ב־Render ומחבר את ה־frontend ל־backend אוטומטית
