# Hospital Management System (React + Express + MySQL)

## Run locally
1. Start MySQL (XAMPP) and import `hospital.sql` in phpMyAdmin.
2. Copy `.env.example` to `.env` and fill in your DB details (local: user `root`, empty password).
3. `npm install` then `npm run dev` -> open http://localhost:5173

## Deploy on Vercel
Vercel cannot reach your local XAMPP, so you need a cloud MySQL (free: Aiven, TiDB Cloud, Railway).
1. Create the cloud DB, then import `hospital.sql` (delete the first two lines `CREATE DATABASE` / `USE` if your host gives you a fixed database name).
2. Push this folder to GitHub.
3. On vercel.com: Add New > Project > import the repo (Framework: Vite).
4. Settings > Environment Variables: add DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL=true.
5. Deploy. Check /api/health returns {"ok":true}.
