# POX site

A static site with no runtime dependencies. All content is JSON in `data/`.

| Path | What it does |
|---|---|
| `data/*.json` | All text, projects, devices and maintainers |
| `js/render.js` | Turns the JSON into HTML. Used by the browser and by the build |
| `js/app.js` | Behaviour: menu, device picker, filters, copy buttons, request form |
| `css/style.css` | All styles |
| `scripts/build.mjs` | Writes `dist/`: finished HTML, one page per project at `p/<id>.html`, sitemap, robots.txt |

Preview while editing (JSON loading does not work through `file://`):

```sh
python3 -m http.server 8000
```

Build and test exactly what gets published (Node 20 or later):

```sh
node scripts/build.mjs && node --test tests/*.test.mjs
```

Raise `?v=15` in the HTML files and in `js/app.js` when CSS or JS changes.

## Design rules

Everything comes from `assets/logo.svg`.

- Four flat colours: navy `#030164`, light `#F5F7FD`, coral `#FF4B3E`, mint `#00E599`. No gradients, blur, shadows or rounded corners.
- One cut. The top left and bottom right corners are cut at 45 degrees, the other two are 1.45 times taller. Set `--c` to size it.
- The two slices sit behind the left edge of a main panel (`.echo`).
- Each device owns a colour: mint is `begonia`, coral is `m20lte`, light is any Android phone. Colours follow the order in `data/devices.json`.
- Text on mint, coral or light is always navy.

## Deploying to Netlify

`netlify.toml` builds into `dist/` (`node scripts/build.mjs`) and sets security and cache headers. **Never commit your API token**: it's ignored via `.gitignore` patterns for `.env*`, and should only be supplied through the environment or `netlify login`.

Option A: connect the git repo in the Netlify dashboard (build command and publish directory are read from `netlify.toml`).

Option B: CLI, using a personal access token from Netlify > User settings > Applications:

```sh
export NETLIFY_AUTH_TOKEN=<your token>          # or run: npx netlify login
npx netlify-cli sites:create --name <site-name>  # first time only; or: npx netlify-cli link
npx netlify-cli deploy --build --prod
```

## Motion

- Home: the logo unfolds on load, its O can be dragged with the slices trailing behind, and scrolling flies through the hole in the O.
- Between pages the two slices cross the screen, and a clicked project card grows into the next page's header. Browsers without view transitions just load the page.
- One animation loop in `js/app.js` drives everything tied to scroll or pointer, and it sleeps when nothing moves.
- Every animation is off for visitors who ask their device for reduced motion. Keep new ones inside the `prefers-reduced-motion: no-preference` block in `css/style.css`, or behind `moving()` in `js/app.js`.

## Projects

Edit `data/projects.json`. Put the newest changelog entry first. `supportedPhones` entries end with a codename from `data/devices.json` in brackets, such as `Galaxy M20 (m20lte)`; that is how a project finds its device and colour. Optional fields:

- `links`: buttons such as Releases, as `{ "label", "url" }`
- `notice`: a warning shown above the first step. Use it on anything that gets flashed
- `credit`: the upstream project, as `{ "label", "url" }`
- `image` and `screenshots`: paths inside `assets/projects/<id>/`

## Maintainer profiles

Edit `data/maintainers.json`. Each profile accepts `name`, `image`, `description`, and an optional `socials` array.

Each social link uses a `label` and an absolute `https://` (or `http://`) `url`. For example, this is the **shape of an example entry**, not an actual maintainer account:

```json
{
  "name": "Example maintainer",
  "image": "",
  "description": "An approved short biography.",
  "socials": [
    { "label": "GitHub", "url": "https://github.com/example" },
    { "label": "Website", "url": "https://example.com" }
  ]
}
```

Use any labels (GitHub, Telegram, Mastodon, Instagram, LinkedIn, etc.). Keep `socials` empty or omit it when the maintainer does not want to share links. Empty or unsafe URLs are not rendered. Links open in a new tab with `noopener noreferrer`. No third-party embeds, tracking widgets, or icon libraries are loaded.

## Supported devices

`data/devices.json` drives the home page picker, `devices.html` and the filters on `projects.html`. Add a device there and it appears in all three. Each entry has `name`, `manufacturer`, `codename` and `hardware`.

## Request form

Netlify finds the form through `__forms.html`. If a field in `data/site.json` changes, change it there too. When sending fails, the visitor is told so and gets a Telegram link with the request filled in.
