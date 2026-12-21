# NEXORA — All-in-One Digital Portal

NEXORA is a responsive Node.js web app with a dashboard and local productivity tools. It has no subscriptions or payment gateway. The Gemini API key is intentionally not included.

## What works

- Responsive landing page, dashboard, navigation, FAQ and dark mode.
- Finance Manager: add/delete income and expense records, category breakdown, monthly budget and CSV export.
- Notes Manager: create, edit, search and save notes.
- Productivity Manager: add, complete, filter and delete tasks with a progress bar.
- Study Planner: add and delete study sessions.
- Scientific calculator and unit conversions.
- Profile name and browser-local data persistence.
- My Counter, AI Writer and Snap & Solve interfaces with backend routes ready for a Gemini API key.
- Snap & Solve supports image upload and camera capture in browsers that permit camera access.

## 1. Run NEXORA on Windows

1. Install Node.js 18 or newer.
2. Extract `NEXORA-Portal.zip`.
3. Open the extracted `nexora-portal` folder in File Explorer.
4. Click the folder address bar, type `cmd`, and press Enter.
5. Run:

   ```bash
   npm start
   ```

6. Open `http://localhost:3000` in Chrome or Edge.

No `npm install` is needed; the server uses Node's built-in modules only.

## 2. Connect your own Google Gemini API key

1. Open the official Google AI Studio API key page: <https://aistudio.google.com/api-keys>.
2. Sign in and create an API key. Copy it privately.
3. In the `nexora-portal` project folder, make a copy of `.env.example`.
4. Rename the copied file to exactly `.env` (not `.env.txt`). If Windows hides file extensions, enable **View → Show → File name extensions** in File Explorer to check.
5. Open `.env` in Notepad and set the values like this:

   ```env
   GEMINI_API_KEY=PASTE_YOUR_KEY_HERE
   GEMINI_MODEL=gemini-3.8-flash
   PORT=3000
   ```

6. Replace only `PASTE_YOUR_KEY_HERE` with your real key. Do not add angle brackets. Keep the key private.
7. Save `.env`.
8. In the Command Prompt where NEXORA is running, press `Ctrl+C` to stop the server, then run `npm start` again.
9. Visit `http://localhost:3000/api/health`. It should show `"aiConfigured": true`. This health check does not display your key.
10. Return to NEXORA and test My Counter with a simple question. Then try Snap & Solve with a clear image.

The server reads the key from `.env` and sends it to Google from the backend using the `x-goog-api-key` header. The key is not needed in `public/app.js` or `public/index.html`.

**Never** paste your key into this chat, a public website, frontend JavaScript, screenshots, a public code repository, or a prompt sent to an AI website builder. The `.gitignore` file is configured to exclude `.env` from Git. Review API usage limits and any billing settings in your Google account; ask a parent or guardian to help with account or billing settings.

If Google AI Studio does not offer the configured model to your project, check the model list shown in AI Studio and update `GEMINI_MODEL` to an available model ID. The bundled default is `gemini-3.8-flash`.

## 3. Use NEXORA on phones, tablets and computers

The interface includes a mobile viewport setting and responsive CSS layouts for desktop, tablet and phone widths (including breakpoints at 1120px, 820px and 560px). It is designed for modern browsers on common screen sizes; no site can promise identical behaviour on every device or browser.

To preview different screen sizes in Chrome on your computer:

1. Open NEXORA in Chrome.
2. Press `F12` (or `Ctrl+Shift+I`).
3. Click the **Toggle device toolbar** icon, or press `Ctrl+Shift+M`.
4. Choose a phone or tablet preset and check each page. Also test by resizing the browser window.

For use by other people or on multiple devices over the internet, deploy the Node.js app to a hosting service that supports Node.js and HTTPS. Camera capture generally requires a secure context such as HTTPS (or `localhost` during local development). A plain HTTP address on a local Wi-Fi network may not allow camera access; image upload remains available.

## 4. Data and current limitations

- Finance entries, notes, tasks, study plans and profile settings are stored in the browser's `localStorage`. They stay on that browser/device and do not automatically sync to another device.
- For shared accounts and cross-device syncing, a cloud database and real user authentication (for example, Supabase) must be added before public launch.
- AI features require your Gemini API key and an available model. Without a key, NEXORA shows a setup message rather than pretending to answer.
- This is a development starter, not a production multi-user service. It does not include cloud accounts, remote database storage, admin roles, subscriptions or payments.

## Troubleshooting

- **`node` is not recognised:** Install Node.js 18+ and reopen Command Prompt.
- **Port already in use:** Change `PORT=3001` in `.env`, restart the server, and open `http://localhost:3001`.
- **AI key not detected:** Check that the file is exactly `.env`, that the key is on the `GEMINI_API_KEY=` line, then restart `npm start`.
- **AI request fails:** Check the model ID in AI Studio, API availability/limits, and the error shown in NEXORA.
- **Camera does not open:** Allow browser camera permission and use `localhost` or an HTTPS deployment.
- **Image too large:** Select a smaller JPG, PNG or WebP file under 8 MB.

## Project structure

```text
nexora-portal/
  public/
    index.html
    styles.css
    app.js
  server.js
  package.json
  .env.example
  .gitignore
  README.md
```
