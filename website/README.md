# Open Source Events website

A one-page static site that shows every event in this repo (issue #159).
It is plain HTML, CSS and JavaScript, with no framework and no build tools.

```
scripts/build-events-json.mjs   reads README.md + 20XXevents.md → website/events.json
website/index.html              page markup
website/styles.css              page styles (Hallmark "Terminal" theme)
website/tokens.css, base.css    Hallmark design tokens and base rules: change colours and type here
website/app.js                  loads events.json; search, filters, the hero session and next event, per-event .ics
.github/workflows/website.yml   rebuilds the JSON and deploys to GitHub Pages
```

## How events get onto the site

Contributors keep adding events to the markdown files, as `contributing.md`
describes. After a merge to `main`, the workflow regenerates `events.json` and
redeploys the site. The JSON is generated, so don't edit it by hand.

## Run it locally

Requires Node 18+ and any static file server (Python's is used here).

```bash
node scripts/build-events-json.mjs --check   # writes website/events.json, lists undated events
python3 -m http.server 8000 -d website       # then open http://localhost:8000
```

Opening `index.html` straight from disk doesn't work: browsers block `fetch()` on `file://` URLs.

## Deploy

1. Go to Settings → Pages → Build and deployment and set the source to **GitHub Actions**.
2. Push to `main`, or run the **Website** workflow by hand.
3. The site goes live at `https://everythingopensource.github.io/open-source-events/`.

## Features

- Upcoming, Past and All views, plus year and format (in-person, online, hybrid) filters
- Search that ignores accents, covering names, cities, countries and dates
- Filters are saved in the URL, so a filtered view can be shared as a link
- A "+ Calendar" button that downloads an `.ics` file for any upcoming event
- A link to the community's calendar feed
- Light and dark themes, keyboard navigation, and a mobile layout
