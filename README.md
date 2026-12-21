# MindKind V7 — Netlify educational video browser

**Feed your curiosity, not the algorithm.**

MindKind V7 preserves the existing light editorial branding, logo, educational filter, bilingual Kodesh, Following, Library, Deliberate learning, publication dates, typeahead and separate viewing delays. It adds a shared educational catalogue, personalized discovery and a miniature player.

## Upgrade on your existing Netlify site

1. Unzip this archive. Copy the **extracted files and folders** (including `public/`, `netlify/`, `lib/`, `package.json`, `package-lock.json`, `netlify.toml`, and `README.md`) into the root of your existing GitHub repository. Replace the older versions of those files. Do not upload the ZIP itself or create a nested mindkind-v7 folder.
2. Commit to the branch connected to your existing Netlify project. Netlify normally installs the npm dependencies and automatically builds and deploys the update. No frontend build command is needed; `netlify.toml` publishes `public` and bundles `netlify/functions` using esbuild.
3. Keep the existing `YOUTUBE_API_KEY` in Netlify's environment variables, available to Functions in Production. **Do not put it in GitHub or the frontend.** No new YouTube key or database account is required.
4. Check the production deploy log. Netlify Blobs is enabled through the installed `@netlify/blobs` dependency; the site automatically creates its own site-scoped store. Netlify's scheduled function `refresh-catalogue` runs every 30 minutes in production, not in deploy previews.
5. Open the production URL. The first visitor may wait while up to 12 candidate channels are checked. The catalogue expands over the following hours; it does not arrive preloaded with 325 verified channels. If the first batch is still running, refresh shortly afterwards. Check the scheduled function's logs if it stays empty.
6. No MindKind sign-in or invitation is necessary. If your project itself has password protection, make its Netlify project visibility **Public** (Project configuration → General → Visitor access). The site can use a custom domain in Netlify's Domain management.

Local testing: `npm ci`, then `npm test`. For local function testing with Netlify Blobs, use the Netlify CLI's development tools and your own server-side environment configuration. A static ZIP drag-and-drop deployment does **not** install dependencies or provide the required server functions; Git-connected deployment is recommended.

## What changed with V7

### Shared catalogue
- One catalogue across visitors, stored in Netlify Blobs. There are **325 initial candidate entries**, including independent science, mathematics, history, economics, philosophy, technology, culture, creative and practical learning channels, as well as English and Hebrew Torah sources. Candidate handles are resolved using the official YouTube API. They are not pre-verified or a blanket whitelist; nonexistent handles are skipped, duplicate channel IDs collapse, and every upload is tested individually.
- First visit bootstraps up to 12 candidates if needed. The scheduled function takes another bounded batch (up to 12) every 30 minutes, alternating initial discovery, queued suggestions and refreshes of older channels. It checks up to 24 recent uploads per channel, avoids duplicate bootstrap work through a short shared lease, and never calls YouTube search.list. Catalogue videos older than seven days since their last metadata check are excluded and pruned on refresh.
- The target is to grow toward up to 500 indexed creators. Successful live educational searches can contribute new channel IDs. Visitors may also suggest an exact YouTube handle, channel ID or channel URL from Following. The suggestion queue is bounded and every suggested creator is checked automatically before qualifying uploads can appear. Only channel references are queued, never the visitor's profile, identity, manually pasted link or raw search history.
- The number shown in the catalogue is the count of currently indexed channels with qualifying uploads. The catalogue is not exhaustive and handles may change.

### Personalized discovery and onboarding
- Optional questionnaire for a new browser: interests, preferred format, learning depth, Discover language, Kodesh language and exploration preference. Skip without creating an account. Existing browsers retain their preferences; the questionnaire is also available in Settings.
- The default ordering aims for 60% familiar learning, 25% related topics and 15% unfamiliar intellectual exploration, subject to the available qualified videos. You can adjust the exploration percentage in Settings. Following, saving, explicit educational searches and feedback influence future recommendations. No watch-time or playback-based ranking. Hidden creators and excluded topics remain excluded in Discover.
- On reload or Refresh videos, a bounded shared catalogue edition and a fresh local seed rotate results. Recently shown videos are deprioritized, and the feed interleaves creators. Discover and Kodesh can display 24 at a time, with Load more and pagination. Kodesh alternates English and Hebrew when available.
- Local storage retains the V6 key `deliberate-learning-v3` and compatible V1 preferences. Accounts and cross-device syncing are not implemented.

### Search and quotas
- Discover, Kodesh, educational topic browsing and normal refreshes use the shared catalogue, not YouTube search.list.
- Search checks the catalogue first and shows results immediately. If fewer than 12 results pass the displayed filters, it automatically makes one wider YouTube search attempt. When more catalogue matches exist, the visitor chooses **Search more on YouTube** to perform broader search. Additional live pages are explicit calls. Both sources are filtered and deduplicated. Suggestions while typing make no upstream search calls.
- YouTube's documented default is 100 search.list calls per project per day and 10,000 units in the separate general quota for other endpoints (such as channels, playlistItems and videos). The quota is shared by the site's visitors, not per person. A successful live result is CDN-cached for up to six hours, while shared catalogue responses are cached for up to five minutes. A daily search-quota response is remembered in the shared store until the next reset.
- Search quota exhaustion displays the precise next reset converted to the browser's timezone, with the explanation that it is midnight Pacific time. Ordinary catalogue browsing remains available. A transient rate limit is distinguished from daily quota exhaustion. General data-quota failures can affect manual links, Library, Following and catalogue refreshes, but already indexed videos remain available until stale.
- The public video endpoint has a rate limit of 10 requests per IP/domain per minute. This is a first-line abuse defense, not a guarantee against public traffic or quota exhaustion. Netlify storage, scheduled invocations, bandwidth and compute may count toward your plan's usage credits. Monitor usage in Netlify and YouTube Cloud Console.

### Mini player and deliberate learning
- Open a video as before. Select **Minimize** to keep the existing player in the lower-right corner while browsing or searching. Expand restores the full viewer. The iframe stays mounted, and the same timer continues if minimized during a waiting period. Opening a different video asks whether to replace the current one.
- On narrow screens, the miniature player stays within the viewport. The embedded player is at least 200 pixels high. Native YouTube controls remain unobscured; the app does not autoplay.
- Deliberate learning accepts any valid directly pasted YouTube video that YouTube allows to be embedded, including non-educational and short-form videos. It never changes the educational recommendations. Educational and manual wait times are independently configurable in Settings: 0, 10, 20, 30, 60, 90, 120, 180, or 300 seconds.

## Mission statement: What counts as educational?

I consider YouTube content educational when it contributes meaningfully to my knowledge, understanding, skills or intellectual development. This extends beyond traditional academic subjects to include thoughtful video essays, cultural commentary, documentaries, critical analysis and well-researched explorations of virtually any subject. I value content that encourages curiosity, challenges my assumptions, introduces new perspectives or deepens my appreciation of how and why things work. Entertainment can absolutely be educational when it offers genuine substance and insight. However, I exclude superficial content, passive entertainment, celebrity voyeurism and videos primarily designed to capture attention without providing meaningful or lasting intellectual value.

The exact statement also appears in About. The existing heuristic rejects Shorts, low-duration clips, superficial celebrity interviews and gossip, late-night promotion, game progression/loot guides, gameplay-only videos and attention bait. It allows genuine documentaries, lessons, critical analysis of games and other media, thoughtful cultural commentary and clearly identified full-length comedy specials. It uses titles, descriptions, duration and availability, not transcripts or factual verification. No automatic system can guarantee that every indexed video is substantive or credible. The optional Education-category-only filter is stricter than Meaningful learning.

## Existing features retained

- Original MindKind logo variants, favicon, app icons, palette, paper-inspired light layout, local Lora and Inter fonts.
- Real thumbnails, dates, duration, creator links, following, saved video library and feedback.
- Bilingual Kodesh browsing and external Torah resource links.
- Origin-local search history, preferences, creator following, saved IDs, feedback and excluded channels. Opening Library revalidates saved videos against the unchanged educational filter.
- Separate unrestricted pasted-link page, independent countdowns, copy links, mission and privacy information.
- Privacy-enhanced YouTube embedding using official APIs. Native YouTube links and recommendations cannot be completely removed. No account tracking or watch-time analytics. YouTube and Netlify have their own terms and quotas.

## Project structure

- `public/`: all browser UI, metadata filter and personalization, SVG brand assets, fonts and icons.
- `lib/catalogue.mjs`: shared catalogue, bounded seed/queue refresh, exact channel resolution, shared storage lease and local catalogue matching.
- `lib/seeds.mjs`: candidate creator handles and known channel IDs.
- `lib/youtube.mjs`: server-side YouTube requests, daily vs temporary quota errors and Pacific reset calculation.
- `netlify/functions/videos.mjs`: production HTTP API for catalogue results, search extension, suggestions, existing manual/creator/library operations.
- `netlify/functions/refresh-catalogue.mjs`: scheduled production catalogue refresh.
- `lib/*.test.mjs`: regression and V7 automated tests using mocked YouTube responses and Blobs storage.
- [`edu-player/`](edu-player/README.md): standalone MindKind V6 copy with its own local preview configuration. The root Netlify configuration deploys V7, not this copy.

Testing: 37 automated tests currently pass, including the original filter regressions, catalogue-only browse, live-search quota flag, creator discovery, stale data, bilingual results, reset timing, ranking and static mini-player integration checks. A separate simulated DOM smoke check also passed: optional onboarding, 30 displayed cards, settings, minimizing/restoring the same iframe, preserving search results during quota exhaustion, and closing the player. Live production API results and actual embedded playback need to be verified on your Netlify deployment with your configured key. This package does not contain your API key.

## Documentation

- Netlify Blobs: https://docs.netlify.com/build/data-and-storage/netlify-blobs/
- Scheduled functions: https://docs.netlify.com/build/functions/scheduled-functions/
- YouTube Data API quotas: https://developers.google.com/youtube/data/determine_quota_cost
- YouTube API policies: https://developers.google.com/youtube/terms/developer-policies
- YouTube Terms: https://www.youtube.com/t/terms
- Google Privacy Policy: https://policies.google.com/privacy
