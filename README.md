# The Ananya Subramanian Show — website

The site for **The Ananya Subramanian Show**, hosted on Cloudflare Pages at **theananyashow.com**.

It's built with plain HTML, CSS and JavaScript: no framework, no build step. Episode pages and the sitemap are built from your RSS feed by small Cloudflare Pages Functions. It was designed for phones first and checked at 360, 390, 768 and 1440px wide.

## Pages

| Address | File | What's on it |
| --- | --- | --- |
| `/` | `index.html` | Pixel-logo hero (with "Hosted by" and the listen buttons) → "One guest…" + "N conversations and counting" → Start here → Guest-first (text) → three pillars → "Behind the scoreline" (every interview, one at a time) → "Meet your host" and "Be a guest" cards |
| `/guests` | `guests.html` | Every interview, newest first: search (guest, title and show notes), sport filter, square tiles 12 at a time + "Show more guests". The filter and search live in the address, so `/guests#cricket` or `/guests#cricket&q=karachi` can be shared. |
| `/episodes/<slug>` | `functions/episodes/[slug].js` | One page per episode, built from the feed (see below) |
| `/the-show` | `the-show.html` | The story behind the show, the mission, what's next |
| `/about` | `about.html` | "About Ananya" in the nav: your photo, links, "From the NFL to every sport" (your story), and the Hosting & presenting block |
| `/be-a-guest` | `be-a-guest.html` | The pitch, who you talk to, what to expect, and the email button |
| any other address | `404.html` | A friendly "page not found" |

Cloudflare Pages serves `about.html` at `/about` (and redirects `/about.html` there), so always link to the short addresses.

## Where things live

```text
index.html, guests.html, the-show.html, about.html, be-a-guest.html, 404.html   the static pages
assets/site.js       SETTINGS (top of the file) + header, footer, mini player, newsletter — used by every page
assets/site.css      all styling, for every page (colours and fonts are CSS variables at the top)
assets/episodes.js   RSS parsing, the interviews-only filter, guest names, sports, slugs, show-notes cleaning, tiles
assets/home.js       home page: pixel-logo hero, start here, the episode carousel
assets/guests.js     guests page: search, sport filter, "Show more"
assets/episode.js    episode pages: Play and Share buttons
functions/feed.js            /feed — the RSS feed, cached 15 minutes
functions/episodes/[slug].js /episodes/<slug> — episode pages
functions/episodes/index.js  /episodes on its own → /guests
functions/_middleware.js     sends every other domain to theananyashow.com
functions/sitemap.xml.js     /sitemap.xml — the pages plus every episode
functions/_lib/              shared code for the functions (fetching the feed, the page shell); not pages themselves
_routes.json                 lets images, scripts and styles skip the Functions
robots.txt
```

### Shared settings: the top of `assets/site.js`

Everything you're likely to change is in one block at the top of `assets/site.js`, and the Functions read it too:

- `EMAIL`: your address. The About and Be a guest pages fill in the visible address and every "Work with me" / "Pitch yourself" email link from here.
- `YOUTUBE_URL`, `INSTAGRAM_URL`, `LINKEDIN_URL`, `SPOTIFY_URL`, `APPLE_PODCASTS_URL`
- `FEED_URL`: your RSS feed
- `START_HERE`, `START_HERE_NOTES`, `HOOK_OVERRIDES`: the home page (below)
- `GUEST_NAME_OVERRIDES`, `NOT_GUEST_NAMES`: guest names (below)
- `SITE_URL`, `REDIRECT_DOMAINS`: the site's address, and the ones that redirect to it
- `FILTER`: the interviews-only rules (below)
- `NEWSLETTER`: the "Sign me up" popup (below)

The header, footer and mini player are written once, in `site.js`. Static pages have empty placeholders (`<header id="site-header" data-page="…">` and `<div id="site-footer">`) that it fills in; episode pages get the same markup from the server. The current page is highlighted in the nav. On phones and small tablets (under 1000px) the page links sit in a sideways-scrolling row under the logo bar.

## Home page settings

Episode numbers are the ones shown on the site. If hiding an older episode shifts the numbers, update these too.

| Setting | What it does |
| --- | --- |
| `SPOTIFY_URL`, `APPLE_PODCASTS_URL` | While they say `TODO`, the hero hides those two buttons. |
| `START_HERE`, `START_HERE_NOTES` | The three "New here?" cards, in order, and the line on each. |
| `HOOK_OVERRIDES` | The big line under each card in "Behind the scoreline", by episode number, e.g. `50: 'Your line.'`. Otherwise it's the first sentence of the show notes that's 30–220 characters long, or the title. The line inside the card is the sentence after it. |

**Behind the scoreline** is a carousel of every interview, newest first: arrows, the ← → keys, or a swipe on phones. Past the last one it starts again. Only the current artwork and its neighbours are loaded. With "reduce motion" turned on, episodes swap instantly.

If the feed can't be reached, the sections that need episodes stay hidden. The header's **Listen** button goes to the listen buttons in the hero.

## How episode pages are made

1. A visitor (or a link preview, or Google) asks for `/episodes/50-uzma-iftikhar`.
2. `functions/episodes/[slug].js` fetches the RSS feed (cached at Cloudflare for 15 minutes), applies the interviews-only filter and numbers the episodes, exactly as the browser does (both use `assets/episodes.js`).
3. It finds the episode whose **slug** matches. A slug is the episode number plus the guest's name (or the title) in lowercase with dashes, e.g. `50-uzma-iftikhar`.
4. It returns a complete page: its own `<title>`, description, canonical link and link-preview tags (the preview image is the episode's square artwork, shown whole), then the breadcrumb, artwork, details, Play / Watch on YouTube / Share, the show notes (links kept; scripts and anything unsafe removed), "Listen on", "More from [sport]" and previous / next links. The page is cached for 15 minutes.

- **Right number, wrong name** (e.g. a guest's name was corrected in the feed): it redirects to the right address.
- **Unknown address:** a friendly 404 with a link to all guests.
- **Feed unreachable:** a "back in a minute" page that isn't cached.
- **Watch on YouTube** uses the YouTube link in the episode's show notes if there is one, and your channel otherwise.

Because the numbers come from `RENUMBER`, hiding or un-hiding an older episode shifts the numbers (and so the addresses) of the ones after it. Old addresses then redirect by number, which may land on a different episode, so try to settle the hide list before sharing episode links widely.

## Mini player

It appears at the bottom of every page once something plays. When you move to another page, it remembers the episode and where you were (for this browser tab) and shows a **Resume** button; browsers don't allow audio to start by itself, so it never autoplays. Closing the player forgets the episode.

## Your TODOs

| What | Where |
| --- | --- |
| **Spotify** and **Apple Podcasts** links | `assets/site.js` → `SPOTIFY_URL`, `APPLE_PODCASTS_URL`. Until then those buttons open a search for the show. |
| **Newsletter** | `assets/site.js` → `NEWSLETTER.FORM_URL`. See below. |
| Already set | `EMAIL`, `YOUTUBE_URL`, `INSTAGRAM_URL`, `LINKEDIN_URL`, `FEED_URL` |

### Newsletter popup ("Sign me up")

It's hidden until you connect an email service, so no sign-ups get lost. Copy your service's embed-form `action="…"` URL into `NEWSLETTER.FORM_URL` in `assets/site.js` (and set `EMAIL_FIELD` to `EMAIL` for Mailchimp). Once on, it opens by itself after 20 seconds (once per visitor, again after 30 days, never after they sign up), and the footer gets a **Get every episode by email** link.

## RSS feed and the interviews-only filter

Your feed is `https://anchor.fm/s/1060d0c44/podcast/rss`. If it ever changes, update `FEED_URL` in `assets/site.js` **and** the `FEED_URL` environment variable in Cloudflare Pages.

Pages in the browser try `/feed` first, then the feed directly, then a few sample guests (so the layout still previews offline; a note says when samples are showing). New episodes appear on their own everywhere: the latest conversations, the guests page, a new episode page and the sitemap.

The old analysis episodes are removed **before anything is shown**, in the browser and on the server alike. The rules are `FILTER` in `assets/site.js`:

| Setting | What it does |
| --- | --- |
| `EXCLUDE_WORDS: ['analy']` | Hides any episode whose title has a word *starting* with one of these, case-insensitive. Quote lines also skip any sentence containing these words. |
| `MIN_MINUTES: 10` | Hides episodes shorter than 10 minutes (the old recaps run 2–7; every interview runs 11+). `0` turns it off. |
| `HIDE_EPISODES` | Hides exact titles (quotes and capitals don't matter) or the feed's `itunes:episode` numbers. |
| `SHOW_EPISODES` | Always shows these exact titles, even if a rule above would hide them. |
| `RENUMBER: true` | Numbers the remaining episodes 1, 2, 3… (oldest = 1) with no gaps. |

**Guest names:** `GUEST_NAME_OVERRIDES` (by episode number) wins. `NOT_GUEST_NAMES` lists shows and channels that must never appear as a guest; for those, the name comes from "Nikhil from Wicket Wispers" in the show notes, or else the episode's headline is used. Otherwise names come from the episode title (patterns like "| Lloyd Jodah", "with Bipul Sharma", "Sindhu Sriharsha on …", "Kevin Christian's Journey"; otherwise the text after "with" or before " | " / " - "; otherwise the whole title).

**Sport tags** are worked out in this order:

1. `SPORT_OVERRIDES` in `FILTER` (`assets/site.js`), by the episode number shown on the site, e.g. `51: 'Tennis'`. If hiding an older episode shifts the numbers, update these too.
2. The sport whose keywords appear most often in the title (counted double) and the full, untruncated show notes: `description`, `content:encoded`, `itunes:summary`, `itunes:subtitle`, `itunes:keywords` and categories. Text repeated in several fields counts once. The keywords are `SPORTS` in `assets/episodes.js`.
3. `DEFAULT_SPORT` (Cricket) if no sport is mentioned.

In the local preview, the browser console lists every episode's number, title and detected sport.

## SEO

- Every page has its own title, description, canonical address and Open Graph / Twitter tags. The default preview image is `assets/poster-landscape.jpg`; episode pages use their own square artwork (as a square "summary" card, so it isn't cropped).
- Episode pages also carry `PodcastEpisode` structured data.
- `/sitemap.xml` lists the five main pages and every episode; `robots.txt` points to it.

## Deploying on Cloudflare Pages

1. **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, pick this repo.
2. Framework preset **None**, **Build command** empty, **Build output directory** `/`.
3. **Environment variables:** `FEED_URL` = your RSS URL.
4. **Custom domains:** `theananyashow.com`, plus every address in `REDIRECT_DOMAINS` (they must stay connected to this project for the redirect to work).

Every push to `main` redeploys. To check after a deploy, open `/feed`, `/sitemap.xml` and an episode page such as `/episodes/50-uzma-iftikhar`.

**Local preview:** episode pages and `/feed` need the Functions, so preview with Wrangler:

```sh
npx wrangler pages dev .
```

then open the address it prints (usually <http://localhost:8788>). A plain `python3 -m http.server` still shows the static pages, but episode links will 404.

## Design notes

- **Colours** (top of `site.css`): paper `#f3efe7`, ink `#141312`, muted text `#5d574f`, cards `#fffcf6` with borders `#e2dbcf`; accent `#f26b3a` for fills and text on dark, `#b8441c` for accent text on paper (passes 4.5:1).
- **Fonts:** Barlow Condensed 800 italic for the slogan, Guest-first, pillar titles, the big headings on The Show and About, and "Hosting & presenting"; Fraunces for headings and names; Inter for everything else.
- **Episode artwork** is square with text designed in, so it's always shown whole: every artwork box is square, nothing is laid over it, and any image that isn't square is shown in full on dark instead of being cropped.
- **Host photo** (`assets/ananya.jpg`, 4:5) appears on the About page, the "Meet your host" card and, zoomed in on the face, in the home page hero.
- **Motion:** the pixel-logo fly-in, the carousel's fades, and scroll reveals all switch off for visitors who've turned on "reduce motion".
