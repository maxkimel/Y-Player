# Deliberate Learning

The current app is in [`edu-player`](edu-player/README.md). Netlify uses the root `netlify.toml` to publish `edu-player/public` at `/` and deploy the `/api/videos` function. Keep the folder layout intact.

## Legacy starter notes

The instructions below describe an older version, not the current deployment.

A private, deliberately finite educational video discovery app. This replaces the simple HTML player with a standalone site and a Netlify Function. It does not contain API keys and is not deployed yet.

## 1. Set up a YouTube Data API key

1. Sign in to https://console.cloud.google.com/ and create a project.
2. Enable **YouTube Data API v3**: https://console.cloud.google.com/apis/library/youtube.googleapis.com
3. Under APIs & Services → Credentials, choose Create credentials → API key.
4. Restrict that key to the YouTube Data API v3 under API restrictions. This server-side app does not use a browser-referrer restriction. Keep the key private.
5. You do not need OAuth, a YouTube login, a paid AI service, or an AI API key for this version.

## 2. Deploy to Netlify

**Recommended: GitHub + Netlify.** Keep your original player working until the new version is tested.

1. Unzip the download. Create a new (preferably private) repository at https://github.com/new. Upload the CONTENTS of the `edu-player` folder so `netlify.toml`, `package.json`, `public/`, `lib/`, and `netlify/` are at the repository root. GitHub's upload page accepts folders; if necessary use GitHub Desktop. Do not upload any secrets.
2. In Netlify, create a new project from that GitHub repository, or link the repository to your existing project via Project configuration → Developer settings → Continuous deployment → Repository. Linking the existing project may replace the old deployment; use a separate project first if unsure.
3. Netlify reads `netlify.toml`: no build command is necessary, publish directory is `public`, functions directory is `netlify/functions`. Leave base directory at the repository root.
4. In **Project configuration → Environment variables**, create both variables below, in the Functions scope (or all scopes if your plan does not offer individual scopes):

| Name | Value |
| --- | --- |
| `YOUTUBE_API_KEY` | Your private Google Cloud API key |
| `PLAYER_PASSWORD` | A long, unique password you choose (not your Google/Netlify password) |

5. Trigger a new deploy after setting the variables. Open the published site and enter your password. Complete the questionnaire. The first daily selection is then fetched from the live API.

**Alternative: Netlify CLI** (requires Node.js installed on your Mac): open Terminal, `cd` into the extracted `edu-player` directory, run `npx netlify-cli login`, then `npx netlify-cli link` to select the existing site (or create a new project in the UI first), set the two variables in the Netlify dashboard, and run `npx netlify-cli deploy --build --prod`. The CLI builds/bundles the function; plain drag-and-drop of `index.html` will not deploy it.

Official documentation:
- https://developers.google.com/youtube/data/getting-started
- https://docs.netlify.com/start/quickstarts/deploy-from-repository/
- https://docs.netlify.com/build/functions/environment-variables/
- https://docs.netlify.com/deploy/create-deploys/

## 3. What it does

- Eleven questionnaire sections: interest ratings for eleven fields, depth, learning format, ideal duration, maximum duration, daily time budget, breadth, institution-only mode, exclusions, regional availability, and a user-selected 60-second focus ritual.
- Daily selection: reads the latest uploads from approved channels and, every third day, includes one additional older page. Picks up to five eligible videos with at most one per channel, no repeats for 30 days, and (in balanced mode) at most two per subject and an exploration slot when eligible. The total offered duration never exceeds the selected daily budget.
- Subject requests: two per day per browser; search up to eight approved channels, check returned video metadata, and reject weak keyword matches. Subject requests may override an off-interest rating but not source approval, excluded title words, or safety rules. No fallback to unrestricted YouTube.
- Paste a link: checked through the same approved-channel and education filter. Links to unknown channels and /shorts/ URLs are refused. Manual links are still subject to your off-interest list, but not the daily duration budget.
- Explicit feedback only: More like this (+0.30 to topic, +0.15 to channel), I learned something (+0.20/+0.10), Less like this (-0.30/-0.15). The updates are bounded, and original questionnaire priorities continue to dominate. Block channel is a hard exclusion. One rating per video within the 30-day feedback window. No click/view/watch-time data is collected by this app.
- No popularity, trending, infinite scroll, autoplay, thumbnails, or Shorts browsing. The video embed is YouTube's official player; the timer is a personal opt-in focus ritual before the player opens. Once loaded, native play controls remain intact. If the iframe API loads, the app closes the embed when playback finishes.

## 4. Strictness and important limitations

- The approved channel IDs are in `lib/core.mjs`, in `SOURCES`. The matching `public/core.mjs` is the browser copy for displaying the list and applying local feedback. If changing approved sources or tags, update both files together (`cp lib/core.mjs public/core.mjs`). Review sources yourself before adding them. No automated approval, no verification of claims or full video transcripts. Institutional/independent labels are editorial starting points, not certification of accuracy. Categories 27 (Education) and 28 (Science & Technology) are required; some excellent educational videos in other categories will be missed. Keyword rules can still miss promotional content or reject worthwhile material.
- Videos shorter than five minutes, explicit Shorts metadata, unapproved sources, live/upcoming videos, non-public/non-embeddable videos, age-restricted videos, explicitly non-English audio, and known region restrictions are rejected. YouTube currently classifies eligible square/vertical uploads up to three minutes as Shorts. This conservative rule intentionally rejects some genuine short educational lessons. Unknown language metadata may pass. Source type, topic, level and format are approximate local editorial tags. The source catalogue is English-first.
- The app's strict filtering applies to the catalogue and pasted links, not links inside YouTube's own player. `rel=0` limits related videos to the same channel; it does not disable them. If your blocker prevents the official iframe API from loading, close the player manually. Your existing block may also prevent playback or require adjustments. The app does not defeat a device-level blocker.
- This is a personal-use prototype, not a public streaming service or strong lock. Daily/subject limits and preferences are browser-local and can be reset. The password is checked server-side but is not a full authentication or distributed rate-limiting system. Use a long unique password and keep the URL private; Google API quotas and Netlify usage limits still apply. There is no cross-device sync and no scheduled job; the selection refreshes when you open/return to the app on a new local day. No key is ever sent to the browser.
- This starter uses no external AI classifier. It is intentionally conservative, rule-based and auditable. It cannot determine whether every approved video is accurate, and may return no matches. The daily feed samples recent uploads and a limited archive, not the entire catalogue. The subject request searches a larger archive through YouTube's search API.
- The YouTube developer policies and terms apply: https://developers.google.com/youtube/terms/developer-policies. Review them before sharing or publishing for other users; the focus ritual is user-selected. Data controls and privacy notices are built into the app. API video metadata is replaced daily, and history identifiers are pruned on opening/using the app after 30 days. Preferences persist until reset. The app does not control YouTube's own playback data collection.
- The existing Netlify site's current HTML was not provided; this is a new replacement, not a verified patch to the old site. Live YouTube calls and actual Netlify deployment have not been tested because no credentials were supplied. The unit tests use mock responses.

## 5. Development and tests

Requires Node.js 20 or newer. `npm test` runs the rule engine and mock function tests. `npx netlify-cli dev` starts the full site locally (add the two variables to a local `.env` file for testing; do not commit it). The API endpoint is `/.netlify/functions/videos`.

A static preview of the questionnaire can be viewed using `python3 -m http.server 8000 --directory public` then http://localhost:8000 (no live videos without the Netlify function). The browser must allow local storage.
