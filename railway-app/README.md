# BTO model: shared saves on Railway

## Deploy (about 5 minutes)
1. Put this `railway-app` folder in a GitHub repo (or run `railway up` from inside it with the Railway CLI).
2. Railway > New Project > Deploy from GitHub repo > pick it. It detects Node and runs `npm start`.
3. Service > **Variables**: add `APP_PASSWORD` = a password you both will use, and `DATA_DIR` = `/data`.
4. Service > **Volumes** > add a volume, mount path `/data`. (Without it, saves vanish on every redeploy.)
5. Service > Settings > Networking > **Generate Domain**. Open that URL; the browser asks for a password (any username).

## First time
Open the URL in the browser that has your current layouts, with the layouts from the old file. If the server is empty, it copies that browser's saved layouts up. If it isn't, use Download backup in the old file, then Load backup on the URL.

## How it behaves
- Everything you save (layouts, earlier saves, uploaded .glb models) lives on the server. Anyone with the URL and password sees the same layouts.
- Which layout is open is per person. One of you can be on "Layout 2" while the other is on "Layout 1".
- Saves go up about 1 second after each autosave. A banner appears at the top if the other person saved the layout you have open.
  - If you haven't edited, press **Reload to see them**.
  - If you both edited, it asks: **Load theirs** or **Keep mine**. Best habit: use different layout versions for different people.
- Opening the plain .html file from your computer still works on its own, saving only in that browser.

## Updating the model later
Replace `public/index.html` with the new standalone file and redeploy. Your data on the volume is untouched.

## Backup
Data is `data.json` plus `models/` on the volume. The Download backup button in the page still works too.
