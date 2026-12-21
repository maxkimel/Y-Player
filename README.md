# MindKind V6 — Netlify educational video browser

**Feed your curiosity, not the algorithm.**

A comprehensive rebranding of the existing Deliberate Learning V5 Netlify/GitHub site, retaining its functionality. No account or shared password is required. MindKind adds rotating recommendations on refresh, tighter game-content classification, a saved-video Library and a visual identity inspired by libraries and independent bookstores. Existing preferences remain on the same browser and website address (the local storage key has intentionally not changed).

## Brand assets

- `public/brand/mindkind-logo.svg`: full hand-traced vector logo on limestone, with the mountain, parchment M, copper open book and outlined serif wordmark.
- `public/brand/mindkind-logo-transparent.svg`: transparent full lockup for other uses.
- `public/brand/mindkind-nav.svg`: compact horizontal transparent lockup used in navigation.
- `public/brand/mindkind-emblem.svg`: mountain/book emblem only, used as an SVG favicon.
- `public/brand/icon-192.png` and `icon-512.png`: application icons; a web manifest references them (no offline service worker is installed).
- Palette: Slate teal #293D40, limestone #DAD8CE, copper #AA7050, parchment #F0E3CD. Self-hosted Lora and Inter, including their SIL Open Font Licenses, are in `public/fonts`. Hebrew letters use system font fallback. The SVG traces the supplied reference graphic using clean geometric paths and outlines generated from Lora for the wordmark; it does not reproduce the original raster texture or exact original letterforms.


## Mission statement: What counts as educational?

I consider YouTube content educational when it contributes meaningfully to my knowledge, understanding, skills or intellectual development. This extends beyond traditional academic subjects to include thoughtful video essays, cultural commentary, documentaries, critical analysis and well-researched explorations of virtually any subject. I value content that encourages curiosity, challenges my assumptions, introduces new perspectives or deepens my appreciation of how and why things work. Entertainment can absolutely be educational when it offers genuine substance and insight. However, I exclude superficial content, passive entertainment, celebrity voyeurism and videos primarily designed to capture attention without providing meaningful or lasting intellectual value.

This exact statement is displayed in the website’s dedicated About page. The default meaningful-learning mode is intended to operationalize it with metadata heuristics rather than a whitelist or a YouTube category restriction. No transcript inspection or AI judging is performed.

## Upgrade the existing Netlify site

1. Keep your current Netlify project and its existing YouTube Data API v3 key.
2. Unzip this archive. Copy the **extracted files and folders** (those beside `netlify.toml`) to the root of your existing GitHub repository, replacing the previous version's files while preserving folders. Do not upload the ZIP itself to GitHub. If you previously added extra files, check for conflicts before replacing.
3. Commit the changes to the branch connected to Netlify. Netlify should redeploy automatically. The provided `netlify.toml` sets publish directory `public` and functions directory `netlify/functions`; leave build command and base directory empty.
4. In Netlify, check Project configuration → Environment variables. `YOUTUBE_API_KEY` must remain available to Functions in Production. Do not put the key in GitHub, HTML or client JavaScript. The old `PLAYER_PASSWORD` is no longer read and can be removed, but leaving it in Netlify will not prevent visitors from using V6.
5. If your Netlify project uses platform-level password protection, select Project configuration → General → Visitor access → Project visibility → Public. This is independent of the old app password.
6. After a successful deploy, open the normal production URL in an incognito window: the Discover and Deliberate learning pages should be accessible without a password. Select Meaningful learning for the mission-based default, then test a video essay or documentary. Check Netlify's function logs if results fail.

If you don't use GitHub, use the CLI instead: from the extracted project folder run `npx netlify-cli login`, `npx netlify-cli link` (select the correct existing project), then `npx netlify-cli deploy --build --prod`. Uploading only the HTML or a static folder does not reliably bundle the backend. Node 20 or newer is required for local tests. No third-party npm packages are required by the application.

## Connect your own domain

In your existing Netlify project open Domain management → Add a domain. You can register a new domain in Netlify (check price and renewal terms) or add a domain you already own and follow its DNS prompts. Netlify automatically provisions HTTPS once DNS is verified. Keep the current repository and server-side YouTube API key. Domain fees are separate from hosting. Because browser local storage is tied to the hostname, changing the website address does not automatically transfer users' preferences, ratings, recent searches or subscriptions. Keep using the original URL until the domain is configured if you want to retain access to the old local data.

Official documentation: https://docs.netlify.com/manage/domains/manage-domains/assign-a-domain-to-your-site-app/

## Refresh recommendations automatically

Opening or reloading Discover or Kodesh, or clicking Refresh videos, advances a browser-local discovery edition. Four bounded query pools are rotated independently for Discover and Kodesh. Discover queries four subjects in each edition; Kodesh uses English and Hebrew streams for its current edition. The next edition is different even on the same day, and the client assigns a new ranking seed while deprioritizing the last 96 first-page recommendation IDs for each section. Results are interleaved by language in mixed Kodesh. Explicit subject searches and creator/following views retain their relevance/recency ordering.

This is intentionally not an unlimited upstream cache-bust: shared educational API results may be cached for six hours per edition. A refresh changes the query pool and recommendation order, but overlap and fewer previously unseen results are possible. The bounded pools help preserve YouTube search quota and Netlify usage. Pagination stays on the chosen edition; cursors are signed with the edition in scope.

## Features

- **Discover:** real YouTube thumbnails, title, creator, original public publication date, duration, learning category, feedback and Follow and Save buttons. Up to 24 cards at a time with more through pagination; no five-video recommendation cap.
- **Kodesh / קודש:** separate educational Torah browsing. Default combines distinct Hebrew and English YouTube searches, rotates the query theme on refresh, and interleaves qualifying results. Separate language preference; bilingual categories for Gemara, Parasha, Halacha, Jewish thought, Daf Yomi, Tanakh, Mussar and Chassidut. Typed searches use the entered words (not automatic translation), with Torah context in both query streams. Results depend on available metadata; either language may occasionally return few qualifying results. External links to TorahAnytime, YUTorah, Aleph Beta, Chabad and Sefaria remain links, not scraped video libraries.
- **Following:** follow or unfollow from cards or creator pages. Followed creators are saved locally (up to 200). Their latest eligible uploads are shown in groups of six creators for quota control, with group navigation and video pagination. Creator names are clickable and open an exact-channel educational upload page, not an approximate search by name. The feed uses official channel upload playlists and the same strict filters; following does not subscribe your YouTube account or allow entertainment clips through. Newest matching uploads within each loaded batch are first.
- **Library:** save up to 200 educational video IDs locally. Opening the Library fetches up to 50 video details at a time, revalidates availability and educational eligibility, and supports removal of saved or unavailable items. No account or shared database; saved items are not synced between devices.
- **Search:** live educational subject search from YouTube's official API when submitted. Typeahead suggestions use built-in learning subjects, local recent searches, followed creators, known educational creators and already-loaded results, with keyboard and mouse selection; no unofficial YouTube autocomplete service and no API call per keystroke. Suggestions are not a live index of every YouTube query.
- **Content filter:** user mission statement is unchanged. Meaningful learning mode admits substantive lessons, documentation, essays, commentary and analysis. The source and title guard rejects The Tonight Show / Jimmy Fallon and similar late-night promotional channels, SHOTV, Podcast Cringe, viral celebrity promotion, gossip and sensational sports stories even if descriptions contain learning keywords. Short promotional interviews, clips, reactions and highlights do not qualify merely because they discuss a subject. Clearly identified full-length stand-up comedy specials (at least 35 minutes, not excerpts) may qualify as a narrow exception in Meaningful learning mode. Actual educational sports breakdowns, long analytical interviews and thoughtful film/media analysis are still eligible. Gaming walkthroughs, quests, loot or treasure locations, loadouts, cheat/glitch/progression tips and how-to-win tutorials are rejected even when the category is mislabeled. Genuine critique of game design, history, narrative, cultural influence and game-industry analysis remain eligible. The classifier cannot reliably infer all gameplay instruction from titles and descriptions. Optional Education category only mode retains its category restriction. Filters are based on metadata, not transcript or human review: false positives and exclusions remain possible.
- **No Shorts in educational results:** server excludes sub-four-minute videos and explicit Shorts metadata, private/unlisted/unembeddable videos, live/upcoming videos and known age restrictions. This is deliberately conservative; legitimate short lessons may be excluded.
- **Deliberate learning / Open any video:** separate page for pasted YouTube links, including non-educational, live, shorter and unlisted videos when YouTube permits embedding. Direct URL lookup only; the app does not offer unrestricted entertainment search. This does not influence educational discovery.
- **Settings:** independent delays (0, 10, 20, 30, 60, 90, 120, 180 or 300 seconds) configured in Settings only. Manual defaults to 60 seconds; educational defaults to 10 seconds. Player never autoplays. The separate manual page shows the current delay read-only.
- **About:** original logo and dedicated mission/privacy page. Existing learning feedback, subscriptions and compatible settings are preserved on the same browser and address. No visitor accounts, tracking, watch-time optimization or cross-device synchronization.

## Public API and quotas

All calls go through the server-side Netlify Function at `/api/videos`. The existing `YOUTUBE_API_KEY` stays in the function environment, never in frontend JavaScript. Search uses one `search.list` call per page (two for mixed Kodesh) and then batches video details. General discovery rotates among four bounded sets of four topic streams. The per-edition request count is four searches, followed by batched detail lookups. Mixed Kodesh uses two streams. Creator and Following pages use `channels.list` to resolve exact upload playlists, `playlistItems.list` to get video IDs and `videos.list` for validation, avoiding a costly search per creator. A versioned query (`v=6`) separates new requests from previously cached V5 responses; edition is included in the Netlify cache variation and signed cursor scope. Public discovery and single-creator results may be shared via Netlify's durable CDN cache for up to six hours. Manual links, saved-video Library requests, and multi-creator following responses are not publicly cached. Pagination cursors are signed and expire after 23 hours; restart a search if it expires. The API receives the selected public creator IDs needed to retrieve uploads and saved IDs when loading Library, but no account identity.

The Netlify function declares rate limiting of 10 requests per IP/domain each minute, including manual availability checks. This is a first-line abuse defense, not a guaranteed global budget or an account system. If your Netlify or Google quota is exhausted, the app may not fetch new results until it resets. The public site can have more traffic than a personal site, and unlimited users/searches on a free plan are not guaranteed. Monitor Google Cloud quotas and Netlify usage before promoting the site. Avoid enabling paid automatic top-ups unless intended. Consider a persistent shared catalogue and a global quota/rate limit for larger public usage.

YouTube's current quota reference: https://developers.google.com/youtube/data/determine_quota_cost
Netlify rate limiting: https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/
Netlify caching: https://docs.netlify.com/build/caching/caching-overview/
Netlify project visibility: https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/

## Known limitations

The filter implements the mission using title/description cues and a limited known-source/category fallback. It admits evidence of intellectual substance across categories, including entertainment, and requires stronger signals for ambiguous passive formats. This is not AI content review, transcript analysis, professional verification, or a correctness rating. Misclassifications are possible; a result count is not guaranteed. The category-only setting may miss excellent educational videos including some Torah classes; use broad Meaningful learning for those. Creator follow is browser-local, so changing computers, clearing site data or moving to a custom domain can reset the stored preferences. The English/Hebrew language filters use metadata and search relevance, so videos with unknown language metadata can still appear. Shorts are excluded conservatively from educational search and browsing; deliberately pasted links remain unrestricted in duration/type as in V2. YouTube's native links, end-screen suggestions, player policies and embedding restrictions still apply. No third-party video content is downloaded or rehosted.

This is an independent educational browsing app, not an official YouTube product. Public users should see the privacy notice and link to YouTube's terms. The backend uses the official API, privacy-enhanced embeds with autoplay disabled, and no watch-time analytics. The app checks availability/ made-for-kids status before manual playback, so pasted links require the video's metadata API endpoint to be available as well. Cache metadata expires after six hours; local feedback is kept for up to 30 days (pruned on startup). Saved video IDs and bounded recent recommendation IDs remain browser-local until removed or local site data is cleared. Saved-video metadata is re-fetched when Library opens. Users can delete local data. Review YouTube API developer policies and applicable privacy/legal obligations before expanding to public scale: https://developers.google.com/youtube/terms/developer-policies/

## Files and testing

- `public/index.html`, `public/style.css`, `public/app.mjs`: interface, search, filtering controls, pagination, countdown/player, profiles.
- `public/core.mjs`: educational classification, subjects, settings and feedback.
- `public/manual.mjs`: direct YouTube video URL validation.
- `public/suggestions.mjs`: local, bilingual typeahead query and creator suggestions.
- `public/brand/`: new MindKind vector assets, paper texture and PNG icons. The old unreferenced V5 logo has been removed from this package; it can be deleted from GitHub if desired.
- `public/fonts/`: licensed local typography.
- `lib/core.mjs`: shared server-side import.
- `netlify/functions/videos.mjs`: server-side live searches, metadata validation, pagination, caching, public access and quota errors.
- `lib/*.test.mjs`: tests using mocked API responses; `npm test` runs them without live keys.

All 29 automated tests passed in the development environment, with mocked YouTube responses. These include V5 regressions, game progression rejection and gaming analysis acceptance, rotation and edition-specific cursor tests, library eligibility checks and brand asset validation. SVG artwork was rasterized and visually inspected. Live deployment with your Netlify project/API key has not been performed. A full browser smoke test could not run in this environment because the Chromium executable is unavailable. To preview the complete site locally, install Netlify CLI, set YOUTUBE_API_KEY in your local ignored .env file, and run `npx netlify-cli dev`. Check search, list pagination, Hebrew queries, both separate timer values, mobile layout and manual playback after deploying.
