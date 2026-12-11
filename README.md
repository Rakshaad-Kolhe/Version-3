# Chaitanya Agro Biotech — Version 3: "Four Kingdoms"

One chemistry feeds four kingdoms of life. A live GPU reaction–diffusion surface grows the patterns of people, animals, plants and microbes; a Swiss saffron-and-ink system turns 33 ingredients into a fast typographic index.

## Run
```bash
cd version-3
python3 -m http.server 8083      # then open http://localhost:8083
```
Needs a local server (ES modules) and a WebGL2-capable browser for the live surface. Without one, a static pattern is shown instead. Product photos and the logo load from the client's current image host.

## Files
```
index.html       page + SEO/OG
css/styles.css   tokens, grid, components
js/life.js       reaction–diffusion engine
js/main.js       kingdoms, index, nav, form, motion
js/data.js       verified dataset
vendor/ fonts/   three r170, GSAP 3.12.5, Archivo
docs/            creative direction & design system, technical summary, assets, QA, screenshots
```
