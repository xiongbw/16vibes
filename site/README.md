# Classic homepage

The [design guide](../docs/design/design-system.md) sets the palette, character proportions and the distinction between the Classic introduction and comic sharing. The [website decision](../docs/decisions/README.md#0056--accepted--build-the-public-homepage-as-static-files) describes the boundary with the local product.

## Local build

Use Node 22.20 or newer. Until the local report is part of the base branch, supply a second, trusted product checkout containing the M4 report and artwork. The build reads the type names, descriptions, dimension definitions, card lines, favicon and 16 portraits from that checkout. It needs the source files even on subsequent builds.

The optional rendering and browser tools use a separately installed Playwright Core (tested with 1.56.1) and local Chrome. Supply the path to its index.mjs as the last argument if it is outside the module search path. The site has no runtime packages.

1. Install the product checkout's locked dependencies and run `pnpm build` there. Use a fresh synthetic-only checkout for rendering.
2. From the website repository root, run the following commands with the path to the product checkout in place of `../product`. Run the renderer on first use and after artwork, sample, product UI or hero changes. It also creates a preview build.
3. Inspect the report, sample labels, jokes and 1200 × 630 previews in both languages. The renderer imports the local fixture generator and renders the five-session conductor sample with the product's own UI. Browser requests resolve to local assets only. It never starts the product launcher.

```sh
node site/tools/render.mjs ../product
node site/build.mjs ../product
node site/tools/build-check.mjs ../product
python3 -m http.server 4238 -b 127.0.0.1 -d site/dist
```

With the preview running, use a second terminal for `node site/tools/check.mjs http://127.0.0.1:4238`. This check expects the default preview state. Check keyboard navigation, speech output, zoom, reduced motion and actual touch devices before release.

## Static output

Serve only `site/dist` at a dedicated origin root. The English page lives at `/` and `/en/`, Simplified Chinese at `/zh/`. All resources are same-origin. The GitHub link is an ordinary outbound link. The gallery and sample viewers use native dialogs with buttons and keyboard navigation. No session or storage API is needed. Keep generated samples and output out of Git.

Language links point to standalone localized routes. A normal click swaps the page in place, clears stale fragments and preserves reading position and expanded questions. Modified clicks use native navigation.

Two independent build inputs control release details.

- Leave `SITE_RELEASE` unset until the exact npm command is available. Visitors can copy the command in both states. Only `published` removes the availability notice and switches the steps and phone FAQ to release wording.
- Leave `SITE_ORIGIN` unset until an HTTPS origin has been verified. The preview requests no indexing. A verified origin without a trailing slash enables absolute canonical, alternate and social URLs. Recheck the localized cards on the final host.

A build performs no publication. Confirm distribution rights for character art and previews before making the files public.
