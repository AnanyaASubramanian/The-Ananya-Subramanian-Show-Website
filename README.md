# The Ananya Subramanian Show — website

The site for **The Ananya Subramanian Show**, in the "Guest Cover Story" design: a looping intro video, an ON AIR card, this week's guest, then previous guests as a wall of square artwork tiles. It's hosted on Cloudflare Pages at **theananyasubramanianshow.com**.

It's built with plain HTML, CSS and JavaScript: no framework, no build step. It was designed for phones first and tested at 360px and 390px wide.

```
index.html            the page (all sections)
assets/styles.css     all styling (colours and fonts are CSS variables at the top)
assets/app.js         settings (at the very top) and all site logic
assets/               logo, logo mark, host photo, intro videos + posters, favicons, share image
functions/feed.js     Cloudflare Pages Function that serves the RSS feed at /feed
```

---

## Page structure (top to bottom)

1. **Header:** the logo in a dark circle, the show name, **Guests** and **Be a guest** links (hidden on screens narrower than 600px), and a dark **Listen** button that jumps to the platform links.
2. **Intro video:** a looping, muted video in a big rounded card (at least 520px tall, up to 740px). The video itself shows the show name and tagline, so no text is laid over it. At the bottom of the card sit **Play the latest episode** (orange) and **See all guests** (outline). A small round button in the corner pauses the video.
3. **About** (`#about`):
   - **Slogan:** *"One guest. One long conversation. Every sport."*
   - **ON AIR card + copy:** two columns, which stack on phones. The left column is the ON AIR card (see below). The right column is **Guest-first conversations**, three short lines, and **Meet all the guests**.
   - **Pillars:** three columns, which stack on phones:
     - **Long-form interviews** → **Watch on YouTube** (your channel)
     - **Clips & social** → **Follow on Instagram**
     - **Hosting** → Work with me (an email with the subject "Hosting enquiry")
4. **This week's guest** (`#week`): a dark rounded card for the newest episode. The square artwork is on the left (on top on phones), and on the right are the **THIS WEEK** pill, "Ep. N · Sport · NN min", the guest's name, a line from the show notes, **Play episode** and **Watch on YouTube**. That button opens the episode's own video if its show notes link one, and your channel otherwise.
5. **Previous guests** (`#guests`): sport filter chips, then a square tile for every earlier episode, with "Sport · Ep. N · date" under the guest's name. It shows 8 at first, plus **Show more guests**. Tapping a tile plays that episode.
6. **Host strip:** your photo, name, one-line bio, and LinkedIn and Instagram links.
7. **Be a guest:** the dark block with the **Pitch a guest** email button.
8. **Footer** (`#listen`): Spotify, Apple Podcasts, YouTube and RSS links, the **Get every episode by email** link, then © year and the domain.
9. **Newsletter popup** ("Sign me up"): see below.
10. **Mini player:** a dark bar fixed to the bottom of the screen, which appears once something plays.

### Intro video

| File | Used when |
| --- | --- |
| `assets/intro-landscape.mp4` + `assets/poster-landscape.jpg` | Screens wider than 600px |
| `assets/intro-vertical.mp4` + `assets/poster-vertical.jpg` | Phones (600px and narrower) |

- **How a video is chosen:** `app.js` picks the file by screen width and switches if the window is resized across 600px.
- **Autoplay:** it plays muted and on loop, and pauses while it's scrolled out of view to save battery.
- **Reduced motion:** visitors with "reduce motion" turned on see only the poster image, and no video is downloaded.
- **Replacing the video:** keep the same filenames. If you change the ending, export a new poster frame too.

### ON AIR card

- **What it shows:** `assets/mic.jpg` in a 4:5 rounded card (up to 560px wide), with an orange **ON AIR** sign top-left, **NOW RECORDING** and "Episode N with [newest guest]" bottom-left, and a small sound wave bottom-right.
- **The episode line** comes from the newest interview in the RSS feed, so it updates on its own.
- **Motion (CSS only):** the photo slowly "breathes" (9s), an orange light sweeps across it every 6s, the ON AIR sign glows, and the wave bars move. All of it stops for visitors with "reduce motion" turned on.
- **Replacing the photo:** keep the filename `assets/mic.jpg`. It's cropped with `object-position: center 30%`, and its alt text is in `index.html`.

### Newsletter popup ("Sign me up")

**It's hidden right now.** It stays hidden until you connect an email service, so no sign-ups get lost. To turn it on:

1. Create a newsletter in Buttondown, Kit (ConvertKit), Mailchimp or a similar service, and find its **embed form**.
2. Copy the form's `action="…"` URL into **`NEWSLETTER_FORM_URL`** in `assets/app.js`.
3. If the service names the email field something other than `email`, set **`NEWSLETTER_EMAIL_FIELD`**. Mailchimp uses `EMAIL`.

Once it's on:

- The popup opens by itself after `NEWSLETTER_DELAY_SECONDS` (20 by default).
- Each visitor sees it once. It comes back after 30 days, or never again once they've signed up.
- The footer link **Get every episode by email** opens it at any time.
- Submitting sends the address to your service in a new tab, so visitors stay on your site.

### How names and sports are worked out

- **Guest name:** taken from the episode title.
  - It first looks for a name pattern, such as "| Lloyd Jodah", "with Bipul Sharma", "Sindhu Sriharsha on …" or "Kevin Christian's Journey".
  - Otherwise it uses the text after "with", or the text before " | " or " - ".
  - If none of those work, it uses the whole title.
- **Sport:** matched from keywords in the title, then the show notes:
  - Cricket: cricket, IPL, BBL, The Hundred, MLC, WPL, T20
  - Football: football, soccer, Premier League, NWSL, MLS
  - Basketball: NBA, WNBA
  - Tennis
  - Baseball: MLB
  - Athletics: track, marathon, Olympic

  Episodes with no match are labelled "Interview" and filed under "Other". The keyword lists are `SPORTS` in `app.js`.

---

## ✏️ Your TODOs: text and links to fill in

| What | Where |
| --- | --- |
| **One-line bio** | `index.html`: search for `TODO (Ananya)`, in the host strip. A placeholder line is there now. |
| **Spotify** | `assets/app.js` → `LINKS.spotify`. Until you add it, the button opens a Spotify search for the show. |
| **Apple Podcasts** | `assets/app.js` → `LINKS.apple`. Until you add it, the button opens an Apple Podcasts search. |
| YouTube and Instagram | Already set, in `YOUTUBE_URL` and `INSTAGRAM_URL` at the top of `assets/app.js`. Change them there and every button on the page follows. |
| LinkedIn | Already set, in `LINKS.linkedin`. |
| **Newsletter** | `assets/app.js` → `NEWSLETTER_FORM_URL`. See "Newsletter popup" above. The popup's wording is in `index.html` (search `newsletter`). |
| Guest-pitch and hosting emails | `index.html`: the **Pitch a guest** and **Work with me** `mailto:` links. Their subject lines are already filled in. |

---

## RSS feed

Your feed is `https://anchor.fm/s/1060d0c44/podcast/rss`. If it ever changes:

- **Spotify for Creators:** your show → **Settings** → **Availability** → **RSS feed**.
- Paste the new URL into **`FEED_URL`** at the top of `assets/app.js`, **and** into the `FEED_URL` environment variable in Cloudflare Pages.

The page tries three sources, in order:

1. **`/feed`**, the Cloudflare Function, which caches the feed for 15 minutes.
2. **`FEED_URL`**, fetched directly by the browser.
3. **Built-in sample guests**, so the layout still previews offline. A note under the pillars says when samples are showing.

New episodes appear on their own: the ON AIR card shows the newest one, it becomes this week's guest, last week's guest moves to the front of the wall, and **Play the latest episode** always plays the newest.

---

## Interviews-only filter

The old analysis episodes are removed **before anything is shown**. All of the settings are at the top of `assets/app.js`:

| Setting | What it does |
| --- | --- |
| `EXCLUDE_WORDS = ['analy']` | Hides any episode whose title has a word *starting* with one of these, case-insensitive. |
| `MIN_MINUTES = 10` | Hides episodes shorter than 10 minutes. The old analysis recaps run 2–7 minutes, and every interview runs 11 or more. Set it to `0` to turn it off. |
| `HIDE_EPISODES` | Hides exact titles (quotes and capitals don't matter) or the feed's `itunes:episode` numbers. |
| `SHOW_EPISODES` | Always shows these exact titles, even if a rule above would hide them. The Unni Krishnan interview, whose title contains "Analytics", is ready to uncomment here. |
| `RENUMBER = true` | Numbers the remaining episodes 1, 2, 3… (oldest = 1) with no gaps. |

---

## Deploying on Cloudflare Pages

1. Go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, then pick this repo.
2. Set Framework preset to **None**, leave **Build command** empty, and set **Build output directory** to `/`.
3. Under **Environment variables**, add `FEED_URL` = your RSS URL.
4. Under **Custom domains**, add `theananyasubramanianshow.com`.

Every push to `main` redeploys the site automatically. To check the feed proxy, open `https://theananyasubramanianshow.com/feed`.

**Local preview:** run `python3 -m http.server 8000` in this folder, then open <http://localhost:8000>.

---

## Design notes

- **Colours** (top of `styles.css`):
  - Paper background `#f3efe7`, ink `#141312`, muted text `#5d574f`.
  - Cards `#fffcf6` with borders `#e2dbcf`.
  - Accent `--accent: #f26b3a` for fills, and `--accent-ink: #b8441c` for accent-coloured text on the paper background (it passes 4.5:1 contrast).
- **Fonts:** Barlow Condensed 800 italic for the slogan, the Guest-first heading, the pillar titles and the ON AIR sign; Fraunces for other headings; Inter for everything else.
- **Logo:** the logo mark is white line art, so it always sits inside a dark circle.
- **Episode artwork:** your RSS artwork is square with the guest's name designed in, so it's always shown whole. Every artwork box (tiles, this week's card, the mini player) is square, and nothing is laid over the image. The only motion is a zoom of at most 5% (a slow drift on this week's card, a 4% zoom on tile hover). If an episode's image ever isn't square, it's shown in full on a dark background instead of being cropped.
- **Host photo:** `assets/ananya.jpg` appears only in the host strip. It's cropped with `object-position: 42% 22%`.
- **Motion:** the intro video, the ON AIR card's animations, and the scroll reveals all switch off for visitors who've turned on "reduce motion", as does the player's equalizer.
