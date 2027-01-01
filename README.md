# The Ananya Subramanian Show

An independent sports interview and presenter website at [theananyashow.com](https://theananyashow.com/). The site uses plain HTML, CSS and JavaScript. Cloudflare Pages Functions serve the feed, interview pages, redirects and sitemap. There are no package dependencies or frontend build steps.

## Pages

| URL | Source |
| --- | --- |
| `/` | `index.html` |
| `/interviews` | `functions/interviews/index.js`, the Voices tab: the collections by profession and the combined filters, in the Journeys layout |
| `/interviews/all` | `functions/interviews/all.js`, All Interviews: the searchable archive of every published interview |
| `/interviews/<guest-slug>` | `functions/interviews/[slug].js` |
| `/interviews/<category-slug>` | Same route dispatcher, rendered with the shared `functions/_lib/interview-archive.js` template |
| `/journeys` | `functions/journeys/index.js`, All Journeys and its combined filters |
| `/journeys/<theme>` | `functions/journeys/[slug].js`, one page for each story collection |
| `/journeys/for-you`, `ask`, `career-pathways`, `watchlist` | Same route file, the pages in the For You menu. `/journeys/surprise` redirects to a random interview, the retired `/journeys/story-vault` to `/journeys/ask` with its search, and the retired `/journeys/sporting-world` to `/journeys` |
| `/suggest-a-guest` | `functions/suggest-a-guest.js` |
| `/about` | `about.html`, the Meet Ananya portfolio |
| `/the-show` | `the-show.html` |
| `/the-journey` | `functions/the-journey.js` |
| `/media-kit` | `functions/media-kit.js` |
| `/work-with-me` | `work-with-me.html` |
| `/be-a-guest` | `be-a-guest.html` |
| `/the-studio` | `functions/the-studio.js`, an unlisted, noindex page until enabled |
| `/privacy` | `functions/privacy.js` |
| `/feed`, `/sitemap.xml` | `functions/feed.js`, `functions/sitemap.xml.js` |

`/guests` and `/episodes` redirect to `/interviews`. Numbered episode links redirect to the matching interview. `functions/_lib/legacy-slugs.js` ties the old URLs to RSS GUIDs so episode renumbering cannot misdirect those links. Existing filter links such as `/guests#cricket&q=karachi` continue through the directory redirect.

## Update interviews

New interviews need no deployment. Every page reads the same RSS feed through `parseFeed` and `interviewsOnly` in `assets/episodes.js` when it is requested: the homepage's latest interviews and categories, All Interviews and its search, the profession pages, the media kit's interview count, the interview pages and the sitemap.

1. Publish an interview on the podcast platform. The importer reads the title, show notes, release date, artwork and audio from RSS. The website caches the feed for 15 minutes and browsers keep interview pages for up to 15 more.
2. Classification runs on every import. A saved RSS GUID profile takes precedence, followed by an explicit `Guest roles:` line and a confirmed returning-guest match. Full names and verified aliases link appearances. A one-word name needs an alias, and `sameAs` can link an interview to a known guest by GUID. Inferred roles never serve as confirmation for another episode.
3. For a new guest, describe the guest’s work in the title or notes, for example, “Jaimin Pandya, a sports physiotherapist who has worked with USA Cricket.” The importer recognizes role terms in guest credits and can assign several collections. A `Guest roles:` line is optional and can confirm a correction directly through RSS.
4. Episodes with insufficient evidence or conflicting returning-guest records appear in All Interviews and search without a profession tag. Run `node scripts/review-guest-classifications.mjs` to list the flagged episodes in the current feed, or pass a local RSS file as an argument. Confirm the role through the RSS notes or add a GUID-keyed override in `assets/guest-profiles.js` and deploy. Use an empty roles array to explicitly opt out. The interview selection rules in `assets/site.js` still apply. A recognized `Guest roles:` declaration can admit a short interview that would otherwise be filtered out.

Apple Podcasts and YouTube buttons are discovered when an interview page loads. Apple is matched by RSS GUID in Apple's catalog, with a title and release-date check against the public show listing as a backup. YouTube is matched on the show's official channel using the title, guest and runtime. Keep the same guest name and a recognizable episode title when posting the full video. The existing D1 binding retains verified matches so they remain available if a catalog is temporarily down or drops older entries. Public metadata and page caches may take time to update. No website edit, platform API key or paid service is needed.

`assets/episodes.js` handles RSS parsing, shared card markup, sport detection and slugs. The first interview with a guest normally uses their short name slug. Returning guests receive an additional suffix. Only sports with published interviews appear as public filters. For a sport the keyword rules miss, use the existing sport override with the display name, including `Other Sports` if appropriate.

## Journeys

Interviews are organized by who the guest is. Journeys is organized by the story, and the two systems are independent. Both link to the same interview pages.

| File | Purpose |
| --- | --- |
| `assets/story-profiles.js` | Story themes, career milestones, shared teams and optional chapters for each RSS GUID |
| `assets/story-themes.js` | The ten themes, in menu order, and their automatic rules |
| `assets/story-discovery.js` | Theme matching, filters, career pathways and Story of the Day |
| `functions/_lib/story-search.js` | Search over titles, notes, topics, milestones, quotes, chapters and transcripts |
| `assets/saved-data.js` | Watchlist, choices and viewing history, kept only in the visitor's browser, or until the tab closes if storage is blocked |
| `assets/saved-labels.js` | “Saved to Watchlist” on cards without a Save button, such as the homepage's |

The Voices, Journeys and For You menus are defined together in `DROPDOWNS` in `assets/site.js`. A theme appears in the Journeys menu once it has a published interview.

New interviews appear in Journeys without a deployment. Themes are chosen in this order:

1. An entry in `assets/story-profiles.js`. Each theme needs an excerpt copied word for word from the published title or notes. `themes: {}` keeps an interview out of every collection.
2. A line in the RSS show notes, such as `Story themes: Overcoming Setbacks, Career Transitions`.
3. Automatic rules, which need a clear sentence in the notes. They miss some themes and can misjudge others, so review new interviews.

Run `node scripts/review-story-themes.mjs` after publishing. It lists automatic matches, interviews without a theme and excerpts that no longer match the published notes.

Add `quotes`, `transcript` and `countries` in `assets/editorial.js`, and `chapters` in `assets/story-profiles.js`, only after checking them against the recording. They then appear on the interview page and in Ask the Show, with links to the exact moment. The notes can also hold chapters, one `12:30 Title` line each. No transcripts, chapters or quotes have been added yet, so results currently come from the show notes and are labelled that way.

After editing `assets/story-discovery.css`, raise the `?v=` number in `STORY_STYLES` in `functions/_lib/journeys.js`. After editing a Journeys script, raise its number wherever it is loaded.

### Ask the Show

Ask the Show is the one search for keywords, guests, professions, sports, themes and questions. It opens with only a text box and up to four example questions. Interviews appear after a search, and **Clear** returns to that opening screen. A shared link with `?theme=` still lists or narrows to one story collection. It is a normal search until AI answers are enabled. With them on, a visitor can press **Write an Answer**. The server sends the matching passages and the question to the Claude API and shows only cited statements. If the interviews don't support an answer, the page says so.

The search also covers professions, sports and documented countries, corrects a one-letter slip in a guest's name, and names any word the results don't mention. The examples are the first four entries of `askQuestions` in `functions/journeys/[slug].js` that match the archive.

This is a paid external service. To enable it:

1. Apply the migration: `npx wrangler d1 execute ananya-show-newsletter --remote --file migrations/0004_ask_usage.sql`
2. Create a Claude API key in the [Claude Console](https://platform.claude.com/) and set a monthly spend limit there.
3. In the Pages project, add `ANTHROPIC_API_KEY` as a secret and set `ASK_ENABLED` to `true`. The existing `NEWSLETTER_DB` binding and `NEWSLETTER_RATE_SECRET` are also required.
4. Deploy, then try several questions, including one the archive can't answer.

| Optional variable | Default | Meaning |
| --- | --- | --- |
| `ASK_MODEL` | `claude-opus-5-6` | `claude-haiku-5-5` costs much less but should be checked for accuracy first |
| `ASK_IP_HOURLY_LIMIT` | 6 | Answers per visitor network in a rolling hour |
| `ASK_DAILY_LIMIT` | 40 | Answers per UTC day |
| `ASK_MONTHLY_LIMIT` | 300 | Answers per UTC month. 0 pauses answers |

An answer with the default model is estimated at $0.02 to $0.03, and at most about $0.10. The monthly cap therefore limits the cost to about $30. These are estimates from December 2026 prices, so check [current pricing](https://platform.claude.com/docs/en/about-claude/pricing). The default model requires 30-day data retention at Anthropic. This site doesn't store or log questions.

## Update the brand and contact details

- `assets/editorial.js` holds the presenter biography and optional showreel, media kit, privacy policy and studio content.
- Set `showreelUrl` to the official YouTube URL to show it on Home and Meet Ananya. Set `mediaKitUrl` to a public PDF URL to enable its download on the media kit.
- Add a genuine studio photo and alt text, recording setup details, and optional equipment, workflow, philosophy and behind-the-scenes video before setting `studio.public` to `true`. That setting enables navigation and sitemap inclusion. The studio URL is accessible by direct link while unlisted.
- `assets/site.js` holds the email address, channel links, RSS URL, shared navigation, footer, and audio player. If the public email changes, also update the static fallback addresses in `about.html`, `be-a-guest.html` and `work-with-me.html`.
- Guest and partnership forms send directly to `EMAIL` in `assets/site.js` through Resend. See [Contact forms](#contact-forms). When a form field changes, update both the page and `functions/_lib/inquiry.js`. Each form also provides the direct address.
- `assets/site.css` holds the palette, typography, responsive layouts and component styles.
- `assets/audience.css` styles the audience figures. They are written directly in `the-show.html` (`#audience`) and `work-with-me.html`, and the media kit's are in `audienceFigures` in `assets/editorial.js`. Update all three together, and keep each platform and reporting period in its own entry.

## Preview and verify

Run `npx wrangler pages dev .` for local preview with dynamic routes. Set `FEED_URL` in the Pages environment only if it differs from the default in `assets/site.js`. A plain static server cannot serve the server-rendered interview routes. There is no frontend build step. Run `node tests/newsletter.mjs` with Node 24 or newer for the subscription and broadcast regression tests. Wrangler compiles the Pages Functions in preview. Run `git diff --check` and `node --check` on the JavaScript files for basic verification.

Cloudflare Pages currently serves this repository with framework preset **None**, an empty build command and the repository root as the output directory. Pushing to the connected production branch can redeploy the site.


## Editorial data and privacy

RSS supplies the source GUID, publication date, duration, episode title, notes, podcast link, audio and artwork. `interviewId` retains the RSS GUID while `id` remains the existing player identifier. Keep feed GUIDs stable. Entries without a feed GUID inherit the legacy positional fallback and should not be used as durable editorial identifiers.

The public overlay in `assets/editorial.js` accepts these optional fields. Omit them or set them to null when the information is missing.

| Fields | Content |
| --- | --- |
| `role`, `roles`, `organization`, `sports` | Display title, verified profession array, team or organization, optional array of documented sports |
| `bio`, `summary`, `photo`, `photoAlt`, `cover` | Approved biography, short summary and image assets |
| `videoUrl`, `podcastUrl`, `recordingDate` | Official HTTPS episode links and public ISO recording date |
| `countries` | List of ISO two-letter `{ code, type }` pairs, with types such as sporting representation, nationality, upbringing or birthplace |
| `topics`, `highlights`, `quotes` | Lists of editorial topics, approved highlights and verified quotations |
| `clips`, `transcript` | Official YouTube clip URLs and ordered `{ text, seconds? }` transcript rows |
| `collections` | Verified collection keys |
| `publicationStatus`, `seo` | Visibility override and optional `{ title, description, image }` metadata |

The All Interviews archive renders every published interview newest first, including interviews with incomplete metadata. The Voices tab opens the profession collections at `/interviews`, and its submenu links to that page (All Voices) and the eight profession pages. The archive is linked from the landing page. The archive and profession pages share one server-rendered template. The landing page shares its masthead and collection list with Journeys (`mastheadPage` and `collectionContents` in `functions/_lib/journeys.js`). The combined filters on both landing pages come from `functions/_lib/interview-finder.js`, so they return the same interviews. Interview cards on both sections and in Related Interviews come from `storyCard` in the same file, with Save to Watchlist at the bottom. Each profession page ends with More Voices, which lists the other professions. Interview counts are calculated from the feed. `categoryCovers` in `assets/guest-profiles.js` picks the cover for each profession, and the newest interview is used without one.

The search bar on All Interviews (`assets/interview-search.js` and `assets/interview-search.css`) filters the cards already on the page by guest, title, notes, role and category. New interviews become searchable automatically, and the category links on search results come from the same rules as the profession pages. After editing either file, raise its `?v=` number in `functions/_lib/interview-archive.js`. Run `node tests/interviews.mjs` for the archive, search and category checks.

Set `sports` to the verified sports covered by an interview. The archive cards display each sport in the array when available. When the array is omitted, the archive uses the single-sport override or matches the episode title and notes. Homepage previews use the existing editorial metadata and link to the profession pages.

Related Interviews on each interview page picks up to three interviews that share a profession page with the guest: most shared categories first, then newest, one per guest. It needs no upkeep and is hidden when nothing matches.

Category routes use the same feed and route dispatcher as interview articles. Existing episode slugs take precedence, and a conflicting category is omitted from homepage links and the sitemap. Empty categories return 404. Recognized legacy `collection` links and profession queries redirect to the best matching category, and retired filters without a match redirect to All Interviews.

Add verified professions as a `roles` array when updating a profile in `assets/guest-profiles.js`. The profile key is the RSS GUID, and optional display-name corrections leave existing episode URLs intact. The eight public collections derive from these professions and verified editorial tags. Use `collectionTags` for documented leadership such as team captaincy. Sports Industry Professionals uses the same role matching as the other collections and includes physiotherapists, physical therapists and other sport specialists. Its homepage card, navigation link and sitemap entry appear only when it has a published interview. The previous category URL redirects to its replacement when populated and to All Interviews otherwise. See the [guest classification audit](GUEST-CLASSIFICATION-AUDIT.md) for the evidence and open reviews for each interview. Documented country and sporting affiliations appear within the relevant interview's guest profile.

All files under `assets/` are public, and `/feed` continues to pass through the public upstream feed unchanged. A visibility override only controls display inside the site's archive. Keep drafts, private contacts, precise residences, unpublished notes and unapproved guests out of both public sources. Add upcoming dates only after public approval. Add audience metrics with a source and an as-of date. The site hides empty display sections.

## Optional analytics

The site requests no analytics script until the Pages environment has a `SHOW_ANALYTICS` Analytics Engine binding. A binding writes aggregate event names and permitted route, inquiry-type or platform values. It uses no cookies or visitor identifiers. The endpoint honors GPC and DNT. It drops cross-origin browser requests and excludes URL queries, search text and inquiry content from the dataset. Audio and video signals represent observed interaction. `inquiry_sent` records that Resend accepted an inquiry. YouTube playback completion and final email delivery are outside these measurements. The aggregate counts are directional and may include repeat visits or automated traffic.

Check the current [Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/) and [Pages binding setup](https://developers.cloudflare.com/pages/functions/bindings/#analytics-engine) before enabling it. This change provisions no services. To report aggregate interview views from a dataset named `show_events`, for example:

```sql
SELECT blob1 AS interview, SUM(_sample_interval) AS views
FROM show_events
WHERE index1 = 'view' AND blob1 LIKE '/interviews/%'
GROUP BY blob1
ORDER BY views DESC
```

## Private dashboard and inquiry architecture

The current Pages project has server-side functions for public rendering. The repository has no verified admin identity configuration. Guest and partnership inquiries are emailed through Resend (see [Contact forms](#contact-forms)). The web app stores no inquiry content.

Keep the public Pages project and RSS publishing workflow. The newsletter uses its own optional database. Choose an account and retention policy before adding private dashboard storage. Cloudflare D1 is a candidate for relational storage. Consider R2 for binary covers with separate private staging and public copies. A verified identity provider such as Cloudflare Access should protect both `/admin/*` and `/api/admin/*` on every hostname, including preview and the default Pages domain. Validate issuer, audience, signature and expiry at the application boundary and check editor privileges on every read and write. Fail closed when any binding or authentication setting is missing. Use `Cache-Control: private, no-store` for previews and admin responses and protect state-changing requests against CSRF.

| Private data | Suggested record and access boundary |
| --- | --- |
| Interviews and covers | Stable ID, optional RSS GUID, reserved slug, status, revision, editorial fields and an asset reference. Validate files, stage uploads privately, and copy approved assets to public storage at publish time. |
| Guests and reference data | Guest profile, roles, teams, sports and typed country associations with supporting references. Keep contact details in an admin-only record. |
| Editorial settings | Homepage section switches, approved dates, media kit figures and brand configuration. Publish a validated allowlist of fields. |
| Relationships | Guest and partnership records with contact, owner, status history, next action and internal notes. Store recording dates and scheduling details privately. |
| Inquiries and notifications | Submission, idempotency key, retention timestamp, status and an outbox record. Commit both records together and retry notifications independently. |

Guest status flow is **Potential guest → Contacted → Awaiting response → Interested → Scheduled → Recorded → Editing → Published → Follow-up completed**. Partnership status flow is **Potential partner → Contacted → Awaiting response → Interested → Proposal sent → Confirmed → Active → Completed → Follow-up completed**. Store transition timestamps and the responsible editor. Use revision checks to prevent overwrites across simultaneous edits. Preview the draft with the same editorial template behind authorization. Publication should project only approved public fields, invalidate affected cached routes as needed and preserve existing slug redirects.

A submission endpoint needs request-size limits, strictly validated field types and lengths, accessible field errors, and rate limiting plus a server-verified anti-spam mechanism. Show a receipt only once storage succeeds. Treat email as a notification and keep the stored inquiry reviewable if email fails. Verify sender domain, configure delivery retry and alert on a stalled outbox. Set and communicate a retention period, enforce deletion with a scheduled cleanup, and redact personal data from logs. Document a data-export and deletion process for inquiries before enabling collection.

Infrastructure decisions remain open for database, file storage, identity, spam protection and mail delivery. Confirm quotas, retention and any recurring cost against the chosen accounts before provisioning. Nothing in this repository grants private access or requires a paid plan. Validate unauthorized routes, preview hosts, draft isolation, upload validation, retries and concurrent edits before opening the dashboard or accepting stored inquiries.


## Phase 2 implementation record

The repository audit found a buildless HTML/CSS/JavaScript site, Cloudflare Pages Functions, an RSS-backed archive, four enriched interviews, a shared audio player, existing SEO routes and email-draft forms. The redesign extends that stack and uses the current photography, fonts, URLs and podcast integrations. It adds no package dependencies or build step.

| Phase | Delivered and changed files | Verification and remaining work |
| --- | --- | --- |
| A | RSS GUID identity, optional metadata, public visibility and curated data in `assets/editorial.js`, `assets/episodes.js` and `assets/discovery.js`. | The fetched public feed contained 50 eligible interviews with unique identifiers and slugs. Public visibility filtering passed fixture checks. Continue adding verified metadata as interviews publish. |
| B | Conditional homepage previews in `index.html` and `assets/home.js`. Chronological archives and dedicated profession routes in `functions/interviews/` and `functions/_lib/interview-archive.js`. Article enhancements in `functions/interviews/[slug].js` and `assets/episode.js`. | All 50 article routes rendered with canonical URLs in the public-feed snapshot test. All eight profession-led collections have members in the public-feed snapshot. Chrome verified category navigation and archive rendering. Transcript markup and timestamp wiring accept supplied rows. The archive still needs approved transcripts and guest assets where missing. |
| C | Editorial discovery cards in `assets/collections.js`, presenter profile and timeline in `about.html`, `the-show.html`, `assets/print.js` and `functions/the-journey.js`. Studio support in `functions/the-studio.js`. | The profile can receive a verified showreel. The studio can receive genuine production photos and details. |
| D | Print-ready media kit in `functions/media-kit.js`, partnership page in `work-with-me.html`, and expanded guest categories in `be-a-guest.html` and `assets/inquiry.js`. | Chrome generated a PDF and confirmed print controls and chrome were suppressed in print. Inquiries are now emailed through Resend. Audience statistics, a downloadable PDF and delivery infrastructure require approved inputs. |
| E | Private administration, inquiry and relationship management design in this README. | Dashboard implementation, role verification, storage and end-to-end notification delivery remain pending. No admin route is exposed. Next phase is to select and configure the private bindings in a preview environment, then implement and verify the protected workflow. |
| F | Responsive styles, focus and print presentation in `assets/site.css`, navigation in `assets/site.js`, optional analytics in `assets/analytics.js`, `functions/analytics.js`, `functions/_lib/analytics.js` and `functions/_middleware.js`, and new sitemap entries in `functions/sitemap.xml.js`. | Wrangler compiled locally. Route smoke tests, syntax checks and `git diff --check` passed. Chrome checked six routes at 320, 390, 768, 1120 and 1440 pixels, with no horizontal overflow. Also checked Escape navigation, accessible filter names and video activation. Analytics remained inactive without a binding. A mocked binding verified event allowlists and privacy signaling. Final warm local fixture runs observed roughly 2–8 ms successful document TTFB and 13–39 ms browser load events. These are loopback smoke timings. A full WCAG audit, production performance measurements and a live analytics test remain open. |


## Contact forms

Be a Guest, Work With Ananya and Suggest a Guest post to `functions/api/inquiry.js`. It validates the fields, verifies Turnstile, applies rate limits and sends one transactional email. The visitor sees the success message only after Resend returns an email ID.

| Setting | Value |
| --- | --- |
| From | `The Ananya Subramanian Show <inquiries@updates.theananyashow.com>` |
| To | `EMAIL` in `assets/site.js` |
| Reply-To | The address the visitor entered |
| Subject | `Guest inquiry from <name>`, `Partnership inquiry from <name>`, `Suggestion inquiry from <name>` or `Question inquiry from <name>` |

The endpoint uses settings that already exist in production: `RESEND_API_KEY`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `NEWSLETTER_RATE_SECRET` (at least 32 characters) and the `NEWSLETTER_DB` D1 binding. It works with both newsletter flags set to `false` and never adds a contact, segment member or broadcast.

**Checks, in order.** Only a request that passes all of them reaches Resend's send endpoint:

1. The request comes from a page on `https://theananyashow.com`. The other domains redirect there, and `pages.dev` addresses are refused.
2. The hidden honeypot field is present and empty.
3. Every field passes server validation.
4. Turnstile confirms an unused token with the expected hostname and the `inquiry` action.
5. One D1 transaction checks every limit and claims a place, so simultaneous requests cannot exceed a cap.

| Optional Pages variable | Default | Limit |
| --- | --- | --- |
| `INQUIRY_IP_HOURLY_LIMIT` | 5 | Submissions per IP address (per /64 network for IPv6) in a rolling hour |
| `INQUIRY_EMAIL_HOURLY_LIMIT` | 3 | Submissions per visitor email in a rolling hour |
| `INQUIRY_DUPLICATE_MINUTES` | 10 | Period in which an identical inquiry is refused |
| `INQUIRY_DAILY_LIMIT` | 80 | Emails per UTC day |
| `INQUIRY_MONTHLY_LIMIT` | 2500 | Emails per UTC calendar month |

The daily and monthly limits also apply to the whole Resend account. Before each send the endpoint reads Resend's usage, and the forms pause once all email on the account, sent or received, reaches the limit. This needs a full-access API key. With a sending-only key, or if the usage check fails, the forms count only their own email and Resend enforces its own quota. Setting a limit to `0` pauses the forms. Visitors see the direct email address whenever a form is unavailable. Nothing here sends alerts or changes the Resend plan.

`inquiry_submissions` stores keyed hashes, a status and a time. It holds no names, addresses or messages. Hashes are cleared after an hour, or after the duplicate period if that is longer. Rows are deleted after the month ends. Cleanup runs when someone opens or submits a form. A refused email gives its place back. An uncertain one keeps it. To see this month's counts:

```sh
npx wrangler d1 execute ananya-show-newsletter --remote --command "SELECT date(created_at,'unixepoch') AS day, status, COUNT(*) AS total FROM inquiry_submissions GROUP BY day, status"
```

**Before the first deployment**, create the table. The forms show an error with the direct email address until it exists.

```sh
npx wrangler d1 execute ananya-show-newsletter --remote --file migrations/0003_inquiries.sql
```

After editing `assets/inquiry.js`, update its `?v=` version in both pages and in `functions/suggest-a-guest.js`. `node tests/inquiry.mjs` fails and prints the new value until you do. The live domain lets browsers keep scripts for four hours, so without a new version returning visitors run the old script against the new form.

`functions/_middleware.js` adds the HTTPS (HSTS), anti-framing and content-type headers. It also returns 404 for repository files that are not part of the site: dotfiles, Markdown, `functions`, `migrations`, `tests` and `workers`. If the form's fields, providers or retention change, update `functions/privacy.js`.

Run `node tests/inquiry.mjs` for the automated checks, which send no email. To send a real email from your computer:

1. Create an ignored `.dev.vars` containing a Resend key and Cloudflare's public Turnstile test keys. The endpoint accepts test keys only on localhost.

   ```ini
   RESEND_API_KEY=re_your_key
   TURNSTILE_SITE_KEY=1x00000000000000000000AA
   TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
   NEWSLETTER_RATE_SECRET=any_random_text_of_at_least_32_characters
   ```

2. Follow the local D1 steps [below](#2-test-locally-then-deploy-with-sending-disabled), also applying `migrations/0003_inquiries.sql`, and start the local site.
3. Submit a form using an address other than the recipient inbox. In Gmail, open the message and click **Reply**. The To field should show the address you entered.

Suggestions and questions are only emailed. The website never displays them. The question form on Suggest a Guest appears when an upcoming guest is confirmed in `assets/editorial.js`.

## New interview email subscriptions

Cloudflare Pages already redirects `ananyasubramanian.com`, `theananyasubramanianshow.com`, and their `www` aliases to `theananyashow.com`. Keep all custom domains attached to the same Pages project. Use the canonical origin and the existing Resend segment in the production environment so every visitor subscribes to one list.

The homepage form stays hidden until its backend and live sender pass the launch check. Publishing remains RSS-driven. An authenticated poll uses the existing Pages `FEED_URL` binding and the same interview selection and publication rules as the website. The optional Cloudflare Cron Worker checks every 15 minutes, or the GitHub Actions alternative checks hourly. Neither pushing nor redeploying constitutes a new episode. Two separate switches control signup and automatic marketing broadcasts. When both `NEWSLETTER_ENABLED` and `NEWSLETTER_BROADCASTS_ENABLED` are false or unset, every newsletter endpoint returns 404, including administrator tests, confirmation links, webhooks, and scheduled quota checks. Pages keeps the existing variables and database bindings, and the homepage offers platform follow links while email signup is hidden. Use an isolated preview environment with `NEWSLETTER_ENABLED=true`, `NEWSLETTER_TEST_MODE=true`, and broadcasts false for future operator-only testing. Test mode still prevents public signup and polling.

### 1. Configure Cloudflare Pages and the verified sender

1. In **Workers & Pages → D1**, create a database on the appropriate free plan. For a new database, run both migrations in order. For an existing newsletter database, apply only unapplied migrations. Use Wrangler with the real database name.

   ```sh
   npx wrangler d1 execute YOUR_NEWSLETTER_DATABASE --remote --file migrations/0001_newsletter.sql
   npx wrangler d1 execute YOUR_NEWSLETTER_DATABASE --remote --file migrations/0002_newsletter_quota_alerts.sql
   ```

2. In the Pages project's **Settings → Bindings**, add the database as `NEWSLETTER_DB` in the intended environment. Create a Turnstile widget for `theananyashow.com`. Preview and production should use separate storage, credentials and widgets. The production binding uses the existing Resend segment ID.
3. In **Settings → Variables and Secrets**, add the following values. Choose **Encrypt** for the API key, webhook and Turnstile secrets, rate-limit secret, and both authentication tokens. The designated private inboxes and mailing address can also be encrypted.

   | Name | Production value or purpose |
   | --- | --- |
   | `FEED_URL` | Keep the RSS URL already configured in Pages |
   | `RESEND_API_KEY` | Your existing Resend key. It needs full access for contacts, account usage and Broadcasts. |
   | `RESEND_SEGMENT_ID` | Your existing newsletter segment ID |
   | `RESEND_FROM_EMAIL` | `episodes@updates.theananyashow.com` |
   | `RESEND_FROM_NAME` | `The Ananya Subramanian Show` |
   | `NEWSLETTER_ORIGIN` | `https://theananyashow.com` without a trailing slash |
   | `NEWSLETTER_ADDRESS` | Your valid mailing address, displayed in broadcasts |
   | `NEWSLETTER_TEST_EMAIL` | Administrator's test inbox |
   | `NEWSLETTER_ALERT_EMAIL` | Private recipient for usage alerts. This can be the same inbox. |
   | `NEWSLETTER_WEBHOOK_SECRET` | Signing secret from Resend |
   | `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | The widget's site key and server-side secret |
   | `NEWSLETTER_RATE_SECRET` | Random server secret of at least 32 characters |
   | `NEWSLETTER_ADMIN_TOKEN`, `NEWSLETTER_SCHEDULER_TOKEN` | Two different random server secrets of at least 32 characters. Use hex for the scheduler token. |
   | `NEWSLETTER_TEST_MODE` | `true` for local or isolated validation; `false` for production signup |
   | `NEWSLETTER_ENABLED` | Start with `false`. Enable only after the launch check. |
   | `NEWSLETTER_BROADCASTS_ENABLED` | Start with `false`. Change to `true` only when you want automatic sends. |

4. Keep the existing verified Resend domain `updates.theananyashow.com`. Confirm its SPF/DKIM records and align DMARC with your DNS policy. Leave transactional overages and any paid upgrades disabled. Register `https://theananyashow.com/api/newsletter/webhook` for contact updates/deletions and available email delivery, failed, bounced and complained events. The handler validates the signature, records delivery outcomes, and applies unsubscribe and suppression changes. Disable click tracking on confirmation emails so confirmation tokens go directly to the site.

Sources: [Cloudflare Pages bindings and encrypted secrets](https://developers.cloudflare.com/pages/functions/bindings/), [D1 local development](https://developers.cloudflare.com/d1/best-practices/local-development/), [Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction), [Resend webhooks](https://resend.com/features/webhooks), and [Resend pricing](https://resend.com/pricing).

### 2. Test locally, then deploy with sending disabled

1. In Cursor's terminal, run `node tests/newsletter.mjs` with Node 24 or newer. It uses a local SQLite database and mock Resend and Turnstile responses. It tests domain redirects, opt-in and unsubscribe, duplicate submissions and sends, the historical baseline, quota pauses, and one-time threshold alerts.
2. Copy `.dev.vars.example` to `.dev.vars`. Both Pages secret file families are ignored by Git. Use `NEWSLETTER_ORIGIN=http://localhost:8788`, `NEWSLETTER_ENABLED=true`, and `NEWSLETTER_TEST_MODE=true` for local admin testing. The public form and scheduler stay disabled in that mode. If you make real API calls from local development, use only a test-only segment and inbox. An external webhook cannot reach localhost.
3. For local D1, use a temporary `wrangler.local.jsonc` (keep it outside the production configuration). Its minimum shape is:

   ```jsonc
   {
     "name": "show-newsletter-local",
     "pages_build_output_dir": ".",
     "compatibility_date": "2026-12-02",
     "d1_databases": [{
       "binding": "NEWSLETTER_DB",
       "database_name": "show-newsletter-local",
       "database_id": "00000000-0000-0000-0000-000000000001"
     }]
   }
   ```

   Apply the migrations to the local SQLite-backed D1 instance and open Pages:

   ```sh
   npx wrangler d1 execute show-newsletter-local --local --config wrangler.local.jsonc --file migrations/0001_newsletter.sql
   npx wrangler d1 execute show-newsletter-local --local --config wrangler.local.jsonc --file migrations/0002_newsletter_quota_alerts.sql
   npx wrangler pages dev . --d1 NEWSLETTER_DB=00000000-0000-0000-0000-000000000001 --port 8788
   ```

4. When you choose to deploy, use the existing Cloudflare Pages Git deployment from a clean checkout. Keep both production enable flags false and leave local secrets uncommitted. Deploy the preview with its own HTTPS origin, D1, widget and test segment to exercise live provider callbacks. See [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/).

### 3. Verify the sender and enable signup

- On the deployed environment, open `/api/newsletter/admin`. The administrator username is `newsletter` and the password is `NEWSLETTER_ADMIN_TOKEN`. The same secret can be sent to the API as a Bearer token. The dashboard exposes counts and status only after authentication and does not list subscriber addresses.
- Open an email preview using `?preview=uzma-iftikhar` on the admin endpoint. Request `{"action":"test","slug":"uzma-iftikhar"}` via authenticated JSON POST or the dashboard. The branded test email uses the transactional API and can only go to `NEWSLETTER_TEST_EMAIL`. It cannot send a marketing broadcast.
- Request `{"action":"pilot"}` to test a real confirmation for that same inbox before public signup opens. Click the link and confirm. Use a test-only segment to verify an actual Resend Broadcast unsubscribe link. For the production launch check, opt the confirmed production pilot out in Resend and wait for the signed webhook to record the change. Never use a shared production audience for a test Broadcast. Submit `{"action":"verify","optInAndUnsubscribeTested":true}` against the target environment. This requires a delivered test email and a confirmed, then unsubscribed pilot.
- Submit `{"action":"baseline"}` to the production admin endpoint. It records all currently published interview IDs without sending email. Do this before public signup and before enabling production broadcasts. Repeating it does not reset the cutoff or ledger. Set `NEWSLETTER_TEST_MODE=false` and `NEWSLETTER_ENABLED=true` when ready to show the form. Leave `NEWSLETTER_BROADCASTS_ENABLED=false` if you are only collecting confirmed signups.

### 4. Enable automatic broadcasts and monitor quotas

1. Before enabling production broadcasts, ensure the existing segment has no active contacts outside the site's confirmed consent records. If it already has contacts, reconcile consent from verified double-opt-in records before sending. The poller checks that the active Resend segment and confirmed D1 records match and pauses when they differ. Unsubscribed pilot records are fine.
2. Choose one scheduler. The Cloudflare Cron Worker below keeps scheduling in Cloudflare. Alternatively, set the matching `NEWSLETTER_SCHEDULER_TOKEN` in GitHub Actions secrets and set the GitHub Actions variable `NEWSLETTER_SCHEDULER_ENABLED=true` for the existing default-branch workflow. An existing publish automation can also make the same authenticated POST once the RSS item appears.
3. After the live sender, opt-in and unsubscribe checks succeed and you approve sending, explicitly set `NEWSLETTER_BROADCASTS_ENABLED=true`. Run an authenticated poll once before publishing another interview. The first enabled poll records a permanent broadcast cutoff and sends nothing. Then publish in the existing podcast workflow. Only published entries with a stable RSS GUID and a date after the first enabled poll are eligible. The existing episode artwork and metadata populate a Resend marketing broadcast. Keep GUIDs stable. Edits, artwork changes, redeploys and repeated polls preserve the existing notification record. If there are no active recipients when an episode is first processed, the record is skipped. No episodes already in the baseline are sent.
4. The authenticated poll also reads Resend's account limits and counts the existing segment's unique contacts, including opted-out contacts that remain in the segment. It records each crossing of **500, 800, 900, 950 and 1,000** and emails the designated private inbox once per threshold. The private dashboard shows account usage, active segment contacts and alert status. Alerts can run while broadcasts are paused and wait for quota capacity if delivery is throttled. Signup temporarily pauses when the relevant quota is exhausted. The integration never changes the plan or billing settings.

RSS and cron are both periodic. The shared RSS response is cached for up to 15 minutes. Delays on the podcast platform, cache expiry, and scheduler timing affect when an interview is picked up.

#### Optional Cloudflare Cron Worker

Cloudflare Pages Functions handle the public site and subscriber database. For Cloudflare-native scheduling, the separate Worker in `workers/newsletter-scheduler/` calls `POST https://theananyashow.com/api/newsletter/poll` every 15 minutes. It uses one Cron Trigger and one outbound request per run, within the documented Workers Free limits. It has no public route, no D1 binding and no Resend credentials. Pages retains all subscriber state and email keys. See [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/), [Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/), and [Worker secrets](https://developers.cloudflare.com/workers/configuration/secrets/).

1. Keep the Pages broadcasts flag false. Set `NEWSLETTER_SCHEDULER_TOKEN` in Pages as an encrypted secret using a random hex value of at least 32 characters. Use that same value for the Worker. Review the supplied Wrangler config and choose a different Worker name if that name is already in use.
2. When you are ready to provision the scheduler, set its secret and deploy **only the scheduler** using Wrangler. This step is manual. Put only `NEWSLETTER_SCHEDULER_TOKEN` in an ignored `.dev.vars.scheduler` file and upload it as an encrypted Worker secret alongside the Worker code.

   ```sh
   npx wrangler deploy --config workers/newsletter-scheduler/wrangler.jsonc --secrets-file .dev.vars.scheduler
   ```

3. Confirm a successful scheduled run in the Worker dashboard. With signup enabled and broadcasts paused, the poll can refresh usage and send private threshold alerts. When both Pages flags are false, it is blocked. Leave the GitHub Actions scheduler token unset if you use the Worker. For a local check that never contacts the live site, run `node tests/newsletter.mjs`.

See [Resend account usage](https://resend.com/changelog/account-usage-api), [segment contacts](https://resend.com/docs/api-reference/segments/list-segment-contacts), [usage limits](https://resend.com/docs/api-reference/rate-limit), and [Broadcast creation](https://resend.com/docs/api-reference/broadcasts/create-broadcast).

The service records the provider draft ID before sending. An ambiguous send or alert is flagged for review and is never resent automatically. For broadcast recovery, use **Check provider status** and the Resend dashboard. A safely failed draft can be queued again. Keep the D1 database and GUID ledger across deployments. Rate-limit keys are short-lived hashes. Subscriber records are limited to the address, status, consent timestamps and temporary confirmation state. Use the public privacy contact for data requests, and keep private email addresses out of shared logs and issue reports.
