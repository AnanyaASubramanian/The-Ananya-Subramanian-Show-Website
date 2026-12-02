# The Ananya Subramanian Show

An independent sports interview and presenter website at [theananyashow.com](https://theananyashow.com/). The site uses plain HTML, CSS and JavaScript. Cloudflare Pages Functions serve the feed, interview pages, redirects and sitemap. There are no package dependencies or frontend build steps.

## Pages

| URL | Source |
| --- | --- |
| `/` | `index.html` |
| `/interviews` | `functions/interviews/index.js`, a server-rendered archive of all published interviews |
| `/interviews/<guest-slug>` | `functions/interviews/[slug].js` |
| `/interviews/<category-slug>` | Same route dispatcher, rendered with the shared `functions/_lib/interview-archive.js` template |
| `/about` | `about.html`, the Meet Ananya portfolio |
| `/the-show` | `the-show.html` |
| `/the-journey` | `functions/the-journey.js` |
| `/media-kit` | `functions/media-kit.js` |
| `/work-with-me` | `work-with-me.html` |
| `/be-a-guest` | `be-a-guest.html` |
| `/the-studio` | `functions/the-studio.js`, an unlisted, noindex page until enabled |
| `/feed`, `/sitemap.xml` | `functions/feed.js`, `functions/sitemap.xml.js` |

`/guests` and `/episodes` redirect to `/interviews`. Numbered episode links redirect to the matching interview. `functions/_lib/legacy-slugs.js` ties the old URLs to RSS GUIDs so episode renumbering cannot misdirect those links. Existing filter links such as `/guests#cricket&q=karachi` continue through the directory redirect.

## Update interviews

1. Publish an interview in the existing podcast platform. Its title, notes, release date, artwork and audio come from the RSS feed. The live site caches the feed for 15 minutes.
2. Check the new interview in the library. The existing rules in `FILTER` in `assets/site.js` filter out non-interview episodes and support explicit inclusion, exclusion and sport overrides. Guest name overrides are in the same file. Review the displayed episode numbers before editing those number-based settings.
3. To add a professional display title, standalone guest photo, summary, biography or topics, add an entry to `interviewDetails` in `assets/editorial.js`, keyed by RSS GUID (preferred for new entries) or by the slug from the interview URL. Use `photo` and `photoAlt` together. Set `cover` to use a smaller WebP copy of the RSS artwork for display. Supply `quotes` only for verified interview excerpts and `clips` as a list of official YouTube URLs.
4. For a full video embed, put its official YouTube URL in `videoUrl` on that same entry or include it in the RSS show notes. `interviewVideos` contains video IDs already matched to RSS GUIDs. When no episode video is available, the page still offers the original audio and a channel link.
5. Edit `featuredSlugs` in `assets/editorial.js` to change the curated interviews and their order. The same selection is used on Home, Interviews, Meet Ananya, The Show and Be a Guest.

`assets/episodes.js` handles RSS parsing, shared card markup, sport detection and slugs. The first interview with a guest normally uses their short name slug. Returning guests receive an additional suffix. Only sports with published interviews appear as public filters. For a sport the keyword rules miss, use the existing sport override with the display name, including `Other Sports` if appropriate.

## Update the brand and contact details

- `assets/editorial.js` holds the presenter biography and optional showreel, media kit, privacy policy and studio content.
- Set `showreelUrl` to the official YouTube URL to show it on Home and Meet Ananya. Set `mediaKitUrl` to a public PDF URL to enable its download on the media kit. Set `privacyPolicyUrl` if a policy is published.
- Add a genuine studio photo and alt text, recording setup details, and optional equipment, workflow, philosophy and behind-the-scenes video before setting `studio.public` to `true`. That setting enables navigation and sitemap inclusion. The studio URL is accessible by direct link while unlisted.
- `assets/site.js` holds the email address, channel links, RSS URL, shared navigation, footer, audio player and newsletter integration. If the public email changes, also update the static fallback addresses in `about.html`, `be-a-guest.html` and `work-with-me.html`.
- Guest and partnership forms prepare a prefilled email draft using the existing contact address. The visitor sends it in their own email client. The site does not receive or store submissions and cannot confirm delivery. Each form also provides the direct address.
- `assets/site.css` holds the palette, typography, responsive layouts and component styles.

## Preview and verify

Run `npx wrangler pages dev .` for local preview with dynamic routes. Set `FEED_URL` in the Pages environment only if it differs from the default in `assets/site.js`. A plain static server cannot serve the server-rendered interview routes. There are no repository lint, test or build scripts. Wrangler compiles the Pages Functions in preview. Run `git diff --check` and `node --check` on the JavaScript files for basic verification.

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
| `featured`, `collections`, `related` | Optional feature override, verified collection keys, ranked-priority interview slugs |
| `publicationStatus`, `seo` | Visibility override and optional `{ title, description, image }` metadata |

The All Interviews archive renders every published interview newest first, including interviews with incomplete metadata. The Interviews navigation link opens the archive and its submenu links to the eight profession pages. The archive and profession pages share one server-rendered template.

Set `sports` to the verified sports covered by an interview. The archive cards display each sport in the array when available. When the array is omitted, the archive uses the single-sport override or matches the episode title and notes. Homepage previews use the existing editorial metadata and link to the profession pages.

Category routes use the same feed and route dispatcher as interview articles. Existing episode slugs take precedence, and a conflicting category is omitted from homepage links and the sitemap. Empty categories return 404. Recognized legacy `collection` links and profession queries redirect to the best matching category, and retired filters without a match redirect to All Interviews.

Add verified professions as a `roles` array when updating a profile in `assets/guest-profiles.js`. The profile key is the RSS GUID, and optional display-name corrections leave existing episode URLs intact. The eight public collections derive from these professions and verified editorial tags. Use `collectionTags` for documented leadership such as team captaincy or Behind the Game episodes credited to organizations. Empty collections stay hidden. Previews prefer approved portraits and use episode-specific artwork when a standalone portrait is unavailable. See the [guest classification audit](GUEST-CLASSIFICATION-AUDIT.md) for the evidence and open reviews for each interview. Documented country and sporting affiliations appear within the relevant interview's guest profile.

All files under `assets/` are public, and `/feed` continues to pass through the public upstream feed unchanged. A visibility override only controls display inside the site's archive. Keep drafts, private contacts, precise residences, unpublished notes and unapproved guests out of both public sources. Add upcoming dates only after public approval. Add audience metrics with a source and an as-of date. The site hides empty display sections.

## Optional analytics

The site requests no analytics script until the Pages environment has a `SHOW_ANALYTICS` Analytics Engine binding. A binding writes aggregate event names and permitted route, inquiry-type or platform values. It uses no cookies or visitor identifiers. The endpoint honors GPC and DNT. It drops cross-origin browser requests and excludes URL queries, search text and inquiry content from the dataset. Audio and video signals represent observed interaction. YouTube playback completion and email delivery are outside these measurements. The aggregate counts are directional and may include repeat visits or automated traffic.

Check the current [Analytics Engine pricing](https://developers.cloudflare.com/analytics/analytics-engine/pricing/) and [Pages binding setup](https://developers.cloudflare.com/pages/functions/bindings/#analytics-engine) before enabling it. This change provisions no services. To report aggregate interview views from a dataset named `show_events`, for example:

```sql
SELECT blob1 AS interview, SUM(_sample_interval) AS views
FROM show_events
WHERE index1 = 'view' AND blob1 LIKE '/interviews/%'
GROUP BY blob1
ORDER BY views DESC
```

## Private dashboard and inquiry architecture

The current Pages project has server-side functions for public rendering. The repository has no private database binding, verified admin identity configuration or outbound notification transport. Guest and partnership inquiries therefore use the clearly labeled email-draft workflow and display the public contact address. The web app stores no inquiry content and cannot confirm delivery.

Keep the public Pages project and RSS publishing workflow. Add a private database only after choosing the account and retention policy. Cloudflare D1 is a candidate for relational storage. Consider R2 for binary covers with separate private staging and public copies. A verified identity provider such as Cloudflare Access should protect both `/admin/*` and `/api/admin/*` on every hostname, including preview and the default Pages domain. Validate issuer, audience, signature and expiry at the application boundary and check editor privileges on every read and write. Fail closed when any binding or authentication setting is missing. Use `Cache-Control: private, no-store` for previews and admin responses and protect state-changing requests against CSRF.

| Private data | Suggested record and access boundary |
| --- | --- |
| Interviews and covers | Stable ID, optional RSS GUID, reserved slug, status, revision, editorial fields and an asset reference. Validate files, stage uploads privately, and copy approved assets to public storage at publish time. |
| Guests and reference data | Guest profile, roles, teams, sports and typed country associations with supporting references. Keep contact details in an admin-only record. |
| Editorial settings | Featured ordering, homepage section switches, approved dates, media kit figures and brand configuration. Publish a validated allowlist of fields. |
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
| B | Calculated homepage figures and conditional previews in `index.html` and `assets/home.js`. Chronological archives and dedicated profession routes in `functions/interviews/` and `functions/_lib/interview-archive.js`. Article enhancements in `functions/interviews/[slug].js` and `assets/episode.js`. | All 50 article routes rendered with canonical URLs in the public-feed snapshot test. All eight profession-led collections have members in the public-feed snapshot. Chrome verified category navigation and archive rendering. Transcript markup and timestamp wiring accept supplied rows. The archive still needs approved transcripts and guest assets where missing. |
| C | Editorial discovery cards in `assets/collections.js`, presenter profile and timeline in `about.html`, `the-show.html`, `assets/print.js` and `functions/the-journey.js`. Studio support in `functions/the-studio.js`. | The profile can receive a verified showreel. The studio can receive genuine production photos and details. |
| D | Print-ready media kit in `functions/media-kit.js`, partnership page in `work-with-me.html`, and expanded guest categories in `be-a-guest.html` and `assets/inquiry.js`. | Chrome generated a PDF and confirmed print controls and chrome were suppressed in print. Inquiries still go through the visitor's email client. Audience statistics, a downloadable PDF and delivery infrastructure require approved inputs. |
| E | Private administration, inquiry and relationship management design in this README. | Dashboard implementation, role verification, storage and end-to-end notification delivery remain pending. No admin route is exposed. Next phase is to select and configure the private bindings in a preview environment, then implement and verify the protected workflow. |
| F | Responsive styles, focus and print presentation in `assets/site.css`, navigation in `assets/site.js`, optional analytics in `assets/analytics.js`, `functions/analytics.js`, `functions/_lib/analytics.js` and `functions/_middleware.js`, and new sitemap entries in `functions/sitemap.xml.js`. | Wrangler compiled locally. Route smoke tests, syntax checks and `git diff --check` passed. Chrome checked six routes at 320, 390, 768, 1120 and 1440 pixels, with no horizontal overflow. Also checked Escape navigation, accessible filter names and video activation. Analytics remained inactive without a binding. A mocked binding verified event allowlists and privacy signaling. Final warm local fixture runs observed roughly 2–8 ms successful document TTFB and 13–39 ms browser load events. These are loopback smoke timings. A full WCAG audit, production performance measurements and a live analytics test remain open. |
