# Classic homepage

The [design guide](../docs/design/design-system.md) sets the palette, character proportions and the distinction between the Classic introduction and comic sharing. The [website decision](../docs/decisions/README.md#0120--accepted--build-the-public-homepage-as-static-files) describes the boundary with the local product.

## Local build

From the repository root with Node 22.20 or newer, run:

```sh
node site/build.mjs
node site/tools/build-check.mjs
python3 -m http.server 4238 -b 127.0.0.1 -d site/dist
```

The build runs offline with Node built-ins. It uses only files under `site/`. The check copies the required inputs to an isolated directory, builds all four indexing/package combinations, checks the exact output list and verifies localized metadata, image dimensions and links.

With the preview running, use a second terminal for `node site/tools/check.mjs http://127.0.0.1:4238`. This optional test uses local Chrome and Playwright Core (tested with 1.56.1). Pass the path to its index.mjs as the last argument if needed. Keep indexing disabled for the preview.

## Static output

Serve only `site/dist` at the origin root. The build recreates this directory and copies explicit filenames. It ships static HTML, CSS, browser JavaScript, the favicon, 16 portraits, six public PNGs and routing/indexing files. The application server, analysis code, renderer, fixture data, tests and source catalog stay outside the output. There are no runtime dependencies, Functions, analytics or session APIs.

The canonical pages are `https://16vibes.com/en/` and `https://16vibes.com/zh/`. The root falls back to English and uses /en/ as its canonical URL. It sends browsers whose primary language resolves to Simplified Chinese to /zh/ while retaining query parameters and the fragment. Explicit /en/ and /zh/ links override detection. The website selects its own language independently of the installed app. The two pages link to each other via hreflang with English as x-default. Each has localized Open Graph and Twitter metadata and a 1200 × 630 image. A normal language switch updates content and metadata in place and preserves the reading position. A top-level 404 page handles unknown paths.

## Cloudflare Pages with GitHub

Settings for a future [Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) after review:

| Setting | Value |
| --- | --- |
| Production branch | `main` after the reviewed website changes land |
| Root directory | `site` |
| Build command | `node build.mjs` |
| Output directory relative to root | `dist` |
| [Build environment](https://developers.cloudflare.com/pages/configuration/build-image/) | `NODE_VERSION=22.20.0`, `SKIP_DEPENDENCY_INSTALL=1` |
| [Build watch paths](https://developers.cloudflare.com/pages/configuration/build-watch-paths/) | Include `site/*` relative to the repository root |

Keep the [build settings](https://developers.cloudflare.com/pages/configuration/build-configuration/) separate for production and previews.

- Default builds ask crawlers to stay out through robots.txt, HTML noindex and a Pages response header. Canonical and social URLs always use the public origin. Leave `SITE_PRODUCTION` unset for local and branch previews.
- Set `SITE_PRODUCTION=1` only for the approved public build. It enables crawling and generates `/sitemap.xml` with the two canonical URLs. Verify HTTPS for the apex, redirects from www and the production pages.dev hostname, the 404 status, both cards and search directives on the final host.
- The default build shows the published command. Explicit SITE_RELEASE=published also works. Use SITE_RELEASE=prerelease only to reproduce the historical notice.

### First deployment and verification

1. Verify the reviewed site commit is on GitHub and select the Pages Git integration. Saving the project starts the first deployment. Keep indexing disabled until the custom host passes review. The production branch already serves a public Pages address at this point.
2. On the generated host, test both language URLs, the copy button, the sample images and a missing path. Check for a 404 status and the noindex response header. Confirm the build log uses the reviewed commit and only uploads the static output.
3. In Pages, choose [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) and add 16vibes.com. Verify active HTTPS first. Configure [Bulk Redirects](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/) for the production Pages hostname and www if enabled. Keep paths and query strings, and leave branch preview hosts accessible.
4. After approval, enable indexing in production only and rebuild. Check the final response headers, crawler rules, both sitemap URLs and localized social previews. Keep the previous deployment available for [rollback](https://developers.cloudflare.com/pages/configuration/rollbacks/).

## Refresh public artwork

The tracked `media/` files are curated site inputs. Update them only when the artwork, product copy, synthetic demo or social composition changes. Use a trusted product checkout with the matching report UI, fixed card address and installed locked dependencies. Run `pnpm build` in that checkout first. From the website repository root run:

```sh
node site/tools/render.mjs ../product
node site/tools/build-check.mjs
```

The offline renderer uses the product's five-session synthetic conductor fixture, its actual UI and local Chrome. It refreshes the catalog, selected portraits, favicon, labeled sample reports and cards, and localized social images. Check both languages, sample labels and the printed address before committing media. Keep `dist/` and incidental exports out of Git. Confirm artwork rights, keyboard and screen reader behavior, zoom and real touch layouts before public release.
