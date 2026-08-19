# Attendance Tracker — Free Deployment Guide

This app is built as a standalone, zero-backend, privacy-first **Progressive Web App (PWA)**.
Every student who accesses the website gets their own **isolated browser storage (`localStorage`)**, so their attendance data remains 100% private and does not conflict with anyone else.

---

## 🚀 Option 1: Deploy on Vercel (Fastest & Recommended — 30 seconds)

1. Open [vercel.com](https://vercel.com) and log in with GitHub/Google.
2. Click **"Add New"** $\rightarrow$ **"Project"** $\rightarrow$ Import your GitHub repository containing this folder (OR run `npx vercel` in terminal).
3. Leave default settings and click **Deploy**.
4. You get an instant public HTTPS link (e.g. `https://attendance-tracker.vercel.app`) that you can share with your classmates!

---

## ⚡ Option 2: Deploy on Netlify (Drag & Drop — No coding needed)

1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Simply **drag and drop** the `Attendance Tracker` folder from your desktop into the browser window.
3. Netlify will deploy it immediately and give you a free live URL (e.g. `https://attendance-tracker.netlify.app`)!

---

## 🐙 Option 3: Deploy on GitHub Pages (Free forever)

1. Create a new repository on GitHub (e.g. `attendance-tracker`).
2. Push your files to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of Attendance Tracker"
   git branch -M main
   git remote add origin https://github.com/<your-username>/attendance-tracker.git
   git push -u origin main
   ```
3. In your GitHub repo, go to **Settings** $\rightarrow$ **Pages**.
4. Under **Branch**, select `main` and root `/`, then click **Save**.
5. Your app will be live at `https://<your-username>.github.io/attendance-tracker/`!

---

## 📱 How to Install as an App on Phones (Android & iOS)

### On Android (Chrome):
1. Open your deployed website link in Chrome.
2. Tap the **"Install App"** button in the header (or tap the 3-dots menu $\rightarrow$ **"Install app"** / **"Add to Home Screen"**).
3. The app will install with its icon on your phone's home screen and work completely offline!

### On iPhone / iPad (Safari):
1. Open your deployed website link in Safari.
2. Tap the **Share** button (the square with an arrow pointing up).
3. Scroll down and tap **"Add to Home Screen"**.
4. Tap **Add** in the top-right corner. It will now launch full-screen like a native iOS app!

---

## 🔒 Data Isolation & Privacy
- **100% Client-Side**: All data is saved directly inside each user's own browser storage.
- **No Shared Database Needed**: Every student tracks their own courses and attendance independently.
- **Backups**: Students can export and restore their JSON backup files at any time.
