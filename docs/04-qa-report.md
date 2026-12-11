# Version 3 — Browser testing report

## Environments
- **Headless Google Chrome (Playwright), software WebGL:** full page at 1440×900, 1366×800, 1280×720, 820×1180, 390×844 and 360×740; scripted interactions; reduced-motion, WebGL-disabled and JS-disabled runs. The client's image host is blocked in this environment, so photo fallbacks were exercised.
- **Your Chrome (Claude in Chrome), real GPU:** the living-surface engine at full screen measured **59–61 fps**, with headroom at 20 steps per frame. Patterns were checked visually on real hardware (`screenshots/real-gpu-plants-regime.jpg`), along with a drawn seeding stroke.
- **Earlier verification:** the client's product photos and their crops were checked in your Chrome during V1/V2 (same crop data).

## Automated checks — passing, 0 JavaScript errors
- **Hero:** copy visible; living surface running.
- **Kingdom switch:** selection and caption update together; arrow keys move focus; the auto-tour stops after a visitor's choice.
- **Navigation:**
  - top-bar link scrolls to Animals and marks it current;
  - dock link on mobile scrolls to Microbes and marks it current;
  - bar tone follows paper, ink and saffron sections.
- **Product rows:** open and close with `aria-expanded` and `hidden` kept in sync.
- **Desktop preview:** the cursor-following specimen appears on hover and is disabled on touch.
- **Enquiry:** "Enquire" pre-fills Iron Supplements plus CoA/MSDS and scrolls to contact. "Request all documents" ticks all seven.
- **Form:** blocks empty submission; a valid submission composes the correct mailto.
- **Motion:**
  - the record's big year follows the centred award (2008 ↔ 2008);
  - process widths peak on the centred word (86% / 123% / 69%).
- **Hygiene:** 0 broken anchors, 0 images without alt, 1 H1, 0 px horizontal overflow on desktop and mobile.

## Refinement passes
**Pass 1 — Creative & visual quality**
- Hero opened on a sparse, newly seeded surface, which looked blank → pre-grown 500 steps before first paint; simulation resolution raised from 34% to 45% for crisper ridges.
- Nav text was busy over the pattern → soft top shade added.
- Kingdom tiles sat indented by default figure margins → reset.
- "Break. Bind. Dry." width change was too subtle to read as motion → steeper smoothstep falloff.
- Product rows showed bare values such as "85–90%" → label and value shown together ("Isolate protein: 85–90%").
- Missing-logo tile vanished on the saffron bar → ink variant added.

**Pass 2 — Interaction & experience**
- Nav highlighting tested the wrong line, so "Animals" still showed "People" (same on the mobile dock) → probe moved below the bar; verified.
- Phones: the dock covered the hero caption → hero bottom padding set to the dock height plus the safe area.
- Mobile document list wrapped into two ragged columns → stacked.
- **Real-GPU finding:** switching a dense surface to "microbes" collapsed it to near-empty → each regime switch now scatters seed colonies; verified, and colonies divide back across the surface.
- Auto-tour pace raised (16 steps per frame desktop / 10 mobile) after confirming 60 fps headroom.

**Pass 3 — Production**
- JS off: the hero lost its pattern and showed dead buttons → static pattern by default, switch hidden without JS, `noscript` catalogue note.
- WebGL off: CSS pattern fallbacks for the hero and all four tiles.
- Reduced motion: no tour, no width motion, surfaces grown once and frozen.
- A switch-caption mismatch seen in one software-rendered screenshot was a transition lagging on the starved main thread; the state was always consistent → the transition was removed for an instant state change.

## Known limitations
- **Not rendered as one page with real photos in your Chrome:** your Chrome can't reach the build environment, and the client's domain blocks the CDN scripts. The engine and photos were verified there separately; the full page was verified in headless Chrome.
- **Untested browsers:** Safari, iOS and Firefox. `HalfFloat` render targets need WebGL2 or `OES_texture_half_float` with renderable half-float. Devices without either get the static fallback.
- **Battery:** five live WebGL contexts at most (hero plus four tiles), each paused off-screen. Very old phones may run the surface below 60 fps; it degrades gracefully because it only slows growth.
- **Enquiry form:** no backend.
- **Product photos:** low resolution (shown small by design in V3).
