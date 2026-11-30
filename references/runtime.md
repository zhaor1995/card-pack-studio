# Portable static runtime

The bundled site has no package installation or framework requirement. It runs behind a local HTTP server. Do not open index.html using file:// because the configuration is fetched. Preserve a project's existing framework if integrating there instead.

## Config

Create a JSON file with these fields:

```json
{
  "title": "旅行收藏",
  "brand": "TRAVEL",
  "kicker": "一路的风景",
  "headline": "下一站，和你一起。",
  "description": "把每一次出发，收藏成小小的风景。",
  "accent": "#b58b48",
  "pack": "assets/pack.webp",
  "back": "assets/back.webp",
  "rareBack": "assets/rare-back.webp",
  "foil": "assets/foil.webp",
  "loadingLines": ["正在收拾行李", "旅程马上开始"],
  "cards": [
    {"id":"mountain","title":"山野","subtitle":"向远方","image":"assets/mountain.webp","accent":"#8db8b6","rare":false},
    {"id":"coast","title":"海岸","subtitle":"听海风","image":"assets/coast.webp","accent":"#e1b997","rare":false},
    {"id":"city","title":"城市","subtitle":"转角见","image":"assets/city.webp","accent":"#e1bd6c","rare":false},
    {"id":"forest","title":"森林","subtitle":"入林间","image":"assets/forest.webp","accent":"#b4c89a","rare":false},
    {"id":"world","title":"收藏家","subtitle":"心有远方","image":"assets/world.webp","accent":"#f4d18b","rare":true}
  ]
}
```

Cards are four ordinary followed by one rare in this baseline. Ids must be unique. These example words are editable; do not force a travel theme on other users. Image URLs must refer to files in the supplied local asset directory. Keep actual image bytes out of config. Headline/labels are DOM text, not generated image text.

Optional presentation fields:

| Field | Purpose |
| --- | --- |
| `collectionTitle` | Destination collection heading; default is the neutral “收藏这一刻。” |
| `footer` | Short destination footer; default is “下一次惊喜，等你开启。” |
| `cards[].rarityLabel` | Display rarity label; defaults to R / UR. Keep the rare-back illustration consistent with it. |
| `theme` | Object with optional `paper`, `ink`, `night`, `night-light` hex colors. For example `{ "paper":"#f6f4ee", "ink":"#24382c", "night":"#101e19", "night-light":"#203b2e" }`. |
| `effects` | Optional `{ "intensity":0.72, "shake":0.78, "palette":["#f4d18b","#bfd1b1","#fff6df"] }`. Intensity and shake are clamped to 0–1, default 1. Palette supports #RGB/#RRGGBB; absent/invalid colors fall back safely. |

Do not provide empty `loadingLines`. Keep loading copy themed, brief and readable. Check all destination text, including optional fields, instead of inheriting the example travel copy.

`effects.intensity` scales particle quantity and impact-light opacity; `effects.shake` scales tear and camera shake. They do not replace reduced-motion behavior or change the sequence timing. For warm illustrations, try a restrained gold/cream/sage palette and inspect whether the rare face remains readable during impact. For timing changes, coordinate the timers in `app.js`, CSS flip durations and charge spans in `effects.js`; do not slow only one layer. Re-run flip/skip/replay after such changes.

The builder adds `assetBytes` and `assetVersions` automatically. Version hashes are used in image requests so replacing a file at the same URL cannot silently reuse an older cached image. Regenerate the site after any asset change; never maintain this inventory by guessing sizes. The reader verifies bytes and decodes images before enabling the gesture.

## Export images

```sh
uv run --with pillow python /path/to/card-pack-studio/scripts/prepare_asset.py original.png assets/card.webp --width 768 --height 1024 --report design/card-export.json
uv run --with pillow python /path/to/card-pack-studio/scripts/prepare_asset.py pack.png assets/pack.webp --require-alpha --report design/pack-export.json
```

With Pillow already installed, ordinary python3 works. The script rejects overwrites, upscaling and aspect-ratio changes instead of silently cropping the subject. Choose dimensions based on actual render size; omit them to retain native dimensions. Keep the rare hero large enough for its close-up.

For transparent pack art, inspect it on both light and dark backgrounds. A transparent pixel alone does not prove a clean silhouette: faint generated noise can remain around the canvas edge. Export reports include bounds for any alpha and for alpha above 24. The runtime uses the latter to fit the packet; compare them and visually verify crimp, slit and tear alignment. Do not let automatic fitting conceal poor artwork.

## Create and serve

```sh
python3 /path/to/card-pack-studio/scripts/create_site.py --config design/config.json --assets assets --output site
python3 -m http.server 5191 --bind 127.0.0.1 --directory site
```

Use an unoccupied port. The output directory must be absent/empty; choose a versioned sibling for iteration. The generator copies files and prepares the byte inventory. Do not overwrite a running app or stop user-owned servers. Keep the preview alive when handing it to the user, and include the run command with the artifact for later use.

## Before shipping

Confirm configuration and asset paths are relative, no accidental personal data or local machine paths in the web output, all images decode, no page overflow and no loader re-fetch loop. Use the browser matrix in qa.md. Package only runtime files for hosting; preserve prompts/originals in a separate project or source archive. For skill sharing, zip the skill directory with its template/scripts/references, excluding generated art, caches and test artifacts.
