# Visual direction

- [Classic lineup, A1](classic-lineup.png) sets character proportions and the faceted illustration style. From left to right the reference shows Architect, CEO, Debugger and Vibe Wizard. Use purple, blue, orange and green alongside readable labels.
- [Homepage concept](homepage-en.png) uses a warm ivory background, a clear premise, a local command and a demo entry point.
- [Default Roast card](roast-zh.png) uses high-contrast headlines, a character and a short punchline. Keep jokes distinct from measured facts. The claim about typing only five characters is fictional. Prefer a verified phrase count when available.

For the [profile key](../algorithm/profiles.md), the four lineup characters are PCDS, PTBA, VCBS and VTBA in that order. Keep character identity stable across styles. The Chinese CEO name can shift from 掌柜 in Classic to 甩手掌柜 in Roast.

Use the approved domain `16vibes.com` on share cards. Ignore placeholder URLs and illustrative data in the mockups. Render real text and numbers dynamically. Use stable lowercase type IDs for production assets. Keep design experiments in ignored local storage. Check rights before distributing fonts or images.

Each of the 16 collaboration styles has a matched pair of bundled illustrations. The [asset map](../../src/web/artwork.ts) pairs a solo report portrait with a comic scene featuring the same character and robot assistants. For example, the [conductor scene](../../src/web/conductor.webp) and [solo portrait](../../src/web/lfet.webp) share the orange beret, tailcoat, bow tie and baton. The artwork was generated with OpenAI image generation during development and encoded as transparent WebP. Load the portrait for the resolved style and embed only that portrait in saved sample HTML. Load the scene locally on card preview. Draw the localized headline, dialogue, stamp and sample label separately. All dialogue is editorial. Do not imply it was extracted from a transcript.

## Classic website

Use the [homepage concept](homepage-en.png) for composition. The website uses the current collaboration report's characters, names and codes. The four leads share a baseline on desktop and form two rows on phones. Label each with its localized name and four letters. Use the purple, blue, orange and green letters with text to explain the dimensions. Keep the question and demo link ahead of the gallery. Group privacy details below the sample. Use the product's synthetic report and matching comic with visible sample labels. Show the published command by default, keep it copyable in pre-release simulations and explain when a character unlocks a share card. See the [site guide](../../site/README.md).
