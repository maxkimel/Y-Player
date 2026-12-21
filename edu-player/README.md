# Deliberate Learning V4 — public educational video browser

A complete replacement for the previous Netlify V3 archive. It has a distinct, light-only responsive interface, genuine YouTube thumbnails, a prominent separate manual player, live educational search, large paginated discovery results, English/Hebrew learning and Torah resources. It does not require an AI service, a common player password or a visitor account.

## Mission statement: What counts as educational?

I consider YouTube content educational when it contributes meaningfully to my knowledge, understanding, skills or intellectual development. This extends beyond traditional academic subjects to include thoughtful video essays, cultural commentary, documentaries, critical analysis and well-researched explorations of virtually any subject. I value content that encourages curiosity, challenges my assumptions, introduces new perspectives or deepens my appreciation of how and why things work. Entertainment can absolutely be educational when it offers genuine substance and insight. However, I exclude superficial content, passive entertainment, celebrity voyeurism and videos primarily designed to capture attention without providing meaningful or lasting intellectual value.

This exact statement is displayed in the website’s Mission & privacy dialog. The default meaningful-learning mode is intended to operationalize it with metadata heuristics rather than a whitelist or a YouTube category restriction. No transcript inspection or AI judging is performed.

## Upgrade the existing Netlify site

1. Keep your current Netlify project and its existing YouTube Data API v3 key.
2. Unzip this archive. Copy the **contents** of the enclosed `edu-player` folder to the root of your existing GitHub repository, replacing the previous version's files while preserving folders. Do not upload the ZIP itself to GitHub. If you previously added extra files, check for conflicts before replacing.
3. Commit the changes to the branch connected to Netlify. Netlify should redeploy automatically. The provided `netlify.toml` sets publish directory `public` and functions directory `netlify/functions`; leave build command and base directory empty.
4. In Netlify, check Project configuration → Environment variables. `YOUTUBE_API_KEY` must remain available to Functions in Production. Do not put the key in GitHub, HTML or client JavaScript. The old `PLAYER_PASSWORD` is no longer read and can be removed, but leaving it in Netlify will not prevent visitors from using V3.
5. If your Netlify project uses platform-level password protection, select Project configuration → General → Visitor access → Project visibility → Public. This is independent of the old app password.
6. After a successful deploy, open the normal production URL in an incognito window: the paste box and educational discovery should be accessible without a password. Select Meaningful learning for the mission-based default, then test a video essay or documentary. Check Netlify's function logs if results fail.

If you don't use GitHub, use the CLI instead: from the extracted `edu-player` folder run `npx netlify-cli login`, `npx netlify-cli link` (select the correct existing project), then `npx netlify-cli deploy --build --prod`. Uploading only the HTML or a static folder does not reliably bundle the backend. Node 20 or newer is required for local tests. No third-party npm packages are required by the application.

## Features

- Real thumbnails from the YouTube Data API, not invented images.
- Discover displays up to 24 results initially. Load more reveals already-loaded results first, then retrieves additional real API pages. There is no five-video or daily recommendation cap. The results depend on available matches, YouTube's pagination and quotas.
- Fourteen broad subjects, including culture, media & criticism, Torah / Jewish learning and practical skills. All-subject discovery interleaves six general topic searches; other subjects can be browsed independently.
- A live search bar that sends the entered subject or teacher name to YouTube's Data API. It is not a search over a fixed channel whitelist. Small and established creators are eligible on the same rules.
- Meaningful learning (default): considers substantive content in any category, including essays, cultural commentary, documentaries and analysis of entertainment. The format alone is not an exclusion; passive or attention-driven titles need stronger evidence of substance. Education category only remains optional. There is no unrestricted entertainment search.
- The server rejects under-four-minute videos (including current three-minute Shorts), explicitly tagged Shorts, obvious low-value title patterns, non-public/non-embeddable videos, live/upcoming videos and known age restrictions. The minimum excludes some legitimate short educational lessons. Metadata cannot reliably determine every video's actual contents.
- Torah category includes live YouTube searches, Hebrew and English queries, quick searches for Gemara, Parasha, Halacha, Jewish thought, Daf Yomi and Tanakh, plus links to TorahAnytime, YUTorah, Aleph Beta, Chabad.org and Sefaria. Non-YouTube sites open their own pages. The app does not scrape or rehost their video libraries.
- Paste any YouTube link: clearly separate from discovery, accepts watch, short URL, live, embedded, Music and Shorts links, including non-educational channels and unlisted videos when YouTube permits embedding. It checks availability with the videos API but does not run education filters, record feedback or influence Discover. Private/blocked/embedding-disabled videos can fail.
- Independent countdowns: 0, 10, 20, 30, 60, 90, 120, 180 and 300 seconds. Manual defaults to 60 seconds (or your compatible prior V2 delay); educational defaults to 10 seconds. Set either in the visible controls or Settings. After the countdown, press play in the official YouTube player; no autoplay.
- Optional learning profile and positive / negative feedback. Interest ratings order Discover locally. Explicit subject browsing/search takes precedence over off-topic interests, while blocked creators and excluded words still apply. Preferences and compatible feedback from V2 migrate on the same browser, and the new settings are saved locally. No watch-time optimization, accounts or cross-device sync.

## Public API and quotas

All calls go through the server-side Netlify Function at `/api/videos`. The YouTube key stays in the function environment; no common password is required. Search uses one `search.list` call per page and then batches video details (up to 50 IDs per call). General discovery uses six fixed topic streams per initial request and additional available pages only when requested. The results are shared via Netlify's durable CDN cache for up to six hours. Personal ranking happens in the browser, so a shared cache contains no user profile. Pagination cursors are signed and expire after 23 hours; restart a search if it expires. A manual link availability lookup is not publicly cached, because it may be unlisted.

The Netlify function declares rate limiting of 10 requests per IP/domain each minute, including manual availability checks. This is a first-line abuse defense, not a guaranteed global budget or an account system. If your Netlify or Google quota is exhausted, the app may not fetch new results until it resets. The public site can have more traffic than a personal site, and unlimited users/searches on a free plan are not guaranteed. Monitor Google Cloud quotas and Netlify usage before promoting the site. Avoid enabling paid automatic top-ups unless intended. Consider a persistent shared catalogue and a global quota/rate limit for larger public usage.

YouTube's current quota reference: https://developers.google.com/youtube/data/determine_quota_cost
Netlify rate limiting: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
Netlify caching: https://docs.netlify.com/build/caching/caching-overview/
Netlify project visibility: https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/

## Known limitations

The filter implements the mission using title/description cues and a limited known-source/category fallback. It admits evidence of intellectual substance across categories, including entertainment, and requires stronger signals for ambiguous passive formats. This is not AI content review, transcript analysis, professional verification, or a correctness rating. Misclassifications are possible; a result count is not guaranteed. The category-only setting may miss excellent educational videos including some Torah classes; use the broad setting for those. The English/Hebrew language filters use metadata and search relevance, so videos with unknown language metadata can still appear. Shorts are excluded conservatively from educational search and browsing; deliberately pasted links remain unrestricted in duration/type as in V2. YouTube's native links, end-screen suggestions, player policies and embedding restrictions still apply. No third-party video content is downloaded or rehosted.

This is an independent educational browsing app, not an official YouTube product. Public users should see the privacy notice and link to YouTube's terms. The backend uses the official API, privacy-enhanced embeds with autoplay disabled, and no watch-time analytics. The app checks availability/ made-for-kids status before manual playback, so pasted links require the video's metadata API endpoint to be available as well. Cache metadata is refreshed after six hours; local feedback is kept for up to 30 days (pruned on startup). Users can delete local data. Review YouTube API developer policies and applicable privacy/legal obligations before expanding to public scale: https://developers.google.com/youtube/terms/developer-policies/

## Files and testing

- `public/index.html`, `public/style.css`, `public/app.mjs`: interface, search, filtering controls, pagination, countdown/player, profiles.
- `public/core.mjs`: educational classification, subjects, settings and feedback.
- `public/manual.mjs`: direct YouTube video URL validation.
- `lib/core.mjs`: shared server-side import.
- `netlify/functions/videos.mjs`: server-side live searches, metadata validation, pagination, caching, public access and quota errors.
- `lib/*.test.mjs`: tests using mocked API responses; `npm test` runs them without live keys.

The automated tests were run in the development environment. Live deployment with your Netlify project/API key has not been performed. A full browser smoke test could not run in this environment because the Chromium binary is unavailable. To preview the complete site locally, install Netlify CLI, set YOUTUBE_API_KEY in your local ignored .env file, and run `npx netlify-cli dev`. Check search, list pagination, Hebrew queries, both separate timer values, mobile layout and manual playback after deploying.
