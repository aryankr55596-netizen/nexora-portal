# NEXORA 2.0

Student-focused all-in-one productivity and learning portal.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder, open Command Prompt.
3. Run `npm start`.
4. Open `http://localhost:3000`.

The server uses Node.js built-in modules; no `npm install` is required.

## AI configuration
Copy `.env.example` to `.env`, then add your Gemini API key privately. Never upload `.env` to GitHub or share it. The API key is read by `server.js`, not the browser.

## Included sections
- Dashboard and tool navigation
- Student Finance Manager (starting money and expenses)
- My Counter and Snap & Solve
- AI Writer
- Scientific calculator and Indian-useful unit conversions
- Rich Notes Manager
- Combined Study & Productivity planner
- About NEXORA

## Data
Notes, finance records, tasks, study sessions and profile settings are stored in browser localStorage on the current browser/device. They do not automatically sync between devices. Keep backups before clearing browser data.
