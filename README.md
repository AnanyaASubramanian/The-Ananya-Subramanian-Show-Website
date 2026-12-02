# The Ananya Subramanian Show

An independent sports interview and presenter website at [theananyashow.com](https://theananyashow.com/). The site uses plain HTML, CSS and JavaScript. Cloudflare Pages Functions serve the feed, interview pages, redirects and sitemap. There are no package dependencies or frontend build steps.

## Pages

| URL | Source |
| --- | --- |
| `/` | `index.html` |
| `/interviews` | `interviews.html`, with search, sport filters, sorting and load more in `assets/guests.js` |
| `/interviews/<guest-slug>` | `functions/interviews/[slug].js` |
| `/about` | `about.html`, the Meet Ananya portfolio |
| `/the-show` | `the-show.html` |
| `/work-with-me` | `work-with-me.html` |
| `/be-a-guest` | `be-a-guest.html` |
| `/the-studio` | `functions/the-studio.js`, an unlisted, noindex page until enabled |
| `/feed`, `/sitemap.xml` | `functions/feed.js`, `functions/sitemap.xml.js` |

`/guests` and `/episodes` redirect to `/interviews`. Numbered episode links redirect to the matching interview. `functions/_lib/legacy-slugs.js` ties the old URLs to RSS GUIDs so episode renumbering cannot misdirect those links. Existing filter links such as `/guests#cricket&q=karachi` continue through the directory redirect.

## Update interviews

1. Publish an interview in the existing podcast platform. Its title, notes, release date, artwork and audio come from the RSS feed. The live site caches the feed for 15 minutes.
2. Check the new interview in the library. The existing rules in `FILTER` in `assets/site.js` filter out non-interview episodes and support explicit inclusion, exclusion and sport overrides. Guest name overrides are in the same file. Review the displayed episode numbers before editing those number-based settings.
3. To add a professional role, standalone guest photo, summary, biography or topics, add an entry to `interviewDetails` in `assets/editorial.js`, keyed by the slug from the interview URL. Use `photo` and `photoAlt` together. Set `cover` to use a smaller WebP copy of the RSS artwork for display. Supply `quotes` only for verified interview excerpts and `clips` as a list of official YouTube URLs.
4. For a full video embed, put its official YouTube URL in `videoUrl` on that same entry or include it in the RSS show notes. `interviewVideos` contains video IDs already matched to RSS GUIDs. When no episode video is available, the page still offers the original audio and a channel link.
5. Edit `featuredSlugs` in `assets/editorial.js` to change the curated interviews and their order. The same selection is used on Home, Interviews, Meet Ananya, The Show and Be a Guest.

`assets/episodes.js` handles RSS parsing, shared card markup, sport detection and slugs. The first interview with a guest normally uses their short name slug. Returning guests receive an additional suffix. Only sports with published interviews appear as public filters. For a sport the keyword rules miss, use the existing sport override with the display name, including `Other Sports` if appropriate.

## Update the brand and contact details

- `assets/editorial.js` holds the homepage statistics, presenter biography and optional showreel, media kit, privacy policy and studio content.
- Set `showreelUrl` to the official YouTube URL to show it on Home and Meet Ananya. Set `mediaKitUrl` to the PDF URL to enable its download. Set `privacyPolicyUrl` if a policy is published.
- Add genuine studio photos and alt text, an optional behind-the-scenes video and recording details before setting `studio.public` to `true`. That setting enables navigation and sitemap inclusion. The studio URL is accessible by direct link while unlisted.
- `assets/site.js` holds the email address, channel links, RSS URL, shared navigation, footer, audio player and newsletter integration. If the public email changes, also update the static fallback addresses in `about.html`, `be-a-guest.html` and `work-with-me.html`.
- Guest and partnership forms prepare a prefilled email draft using the existing contact address. The visitor sends it in their own email client. The site does not receive or store submissions and cannot confirm delivery. Each form also provides the direct address.
- `assets/site.css` holds the palette, typography, responsive layouts and component styles.

## Preview and verify

Run `npx wrangler pages dev .` for local preview with dynamic routes. Set `FEED_URL` in the Pages environment only if it differs from the default in `assets/site.js`. A plain static server cannot serve the server-rendered interview routes. There are no repository lint, test or build scripts. Wrangler compiles the Pages Functions in preview. Run `git diff --check` and `node --check` on the JavaScript files for basic verification.

Cloudflare Pages currently serves this repository with framework preset **None**, an empty build command and the repository root as the output directory. Pushing to the connected production branch can redeploy the site.
