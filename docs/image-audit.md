# Property gallery verification

## Images and sources

The ten demo listings each have two distinct photos. The homepage, Explore, comparison, details and reservation all use the first photo from the same property record. Details also displays the second photo. The keyboard-accessible viewer requests the enlarged image when opened.

- **17 generated photos.** The built-in image tool used a two-view brief per fictional Alexandria property. The brief specified the actual bed arrangement, room or apartment type and amenities, with ordinary ceramic flooring, basic wooden furniture, natural daylight and restrained warm color. Each pair covered a bedroom and a matching kitchen, bathroom, study, laundry or living space.
- **3 archive photos.** Recovered the shared kitchen for The Tramline Room and the twin room and two-desk views for The Sporting Twin from the published Figma site. Each downloaded source matched its SHA-256 Git LFS pointer in the supplied archive. The larger homepage hero is the same composition recovered from the archive.
- The images are stored under `frontend/assets/photos/`. Four old stock photos remain available to existing administrator records. The unused 417,511-byte legacy hero was removed from the served assets.

## Encoded sizes

Sizes are decimal KB and rounded to one decimal. The generated sources were 1024 pixels wide, so their largest versions stay at native width. The three archive photos have 1200-pixel versions. Widths are chosen by the browser using the on-page image slot and device pixel ratio.

| Image width | WebP | AVIF |
|---|---:|---:|
| Property 480 px | 18.0–31.8 KB | 10.5–16.2 KB |
| Property 800 px | 39.6–77.6 KB | 25.3–39.1 KB |
| Property 1024 px | 66.3–119.7 KB | 38.3–58.1 KB |
| Property 1200 px | 84.1–88.8 KB | 50.5–52.7 KB |
| Hero 480 / 800 / 1200 px | 20.5 / 82.5 / 103.6 KB | 11.6 / 29.0 / 59.5 KB |

The previous listing photos were four shared JPEGs at 78.6–160.5 KB each. The previous hero was one 82.5 KB WebP for every viewport. The new versions preserve the hero crop and vary the file served by screen size.

## Measured loading

Chrome measurements are medians of three cold-cache loads per route. The same localhost app, test records and emulated connection were used before and after. The desktop viewport was 1440 × 1000 at DPR 1. Mobile was 390 × 844 at DPR 2. The connection was set to 100 ms latency and 250 KB/s download. The time is the last automatically requested image response end, measured from navigation start. These are image measurements from the test environment.

| Viewport | Page | Image KB before → after | Last image ms before → after |
|---|---|---:|---:|
| Desktop | Home | 321.6 → 57.8 | 1,986 → 1,055 |
| Desktop | Explore | 472.4 → 147.8 | 2,693 → 1,505 |
| Desktop | Compare | 239.1 → 70.2 | 1,638 → 978 |
| Desktop | Details | 276.5 → 47.2 | 1,793 → 912 |
| Desktop | Reservation | 160.5 → 14.6 | 1,350 → 792 |
| Mobile | Home | 243.0 → 65.0 | 1,667 → 1,085 |
| Mobile | Explore | 356.4 → 176.5 | 2,226 → 1,596 |
| Mobile | Compare | 239.1 → 28.8 | 1,644 → 810 |
| Mobile | Details | 276.5 → 47.2 | 1,794 → 911 |
| Mobile | Reservation | 160.5 → 36.0 | 1,356 → 897 |

The tested image slots retained their measured dimensions, radii and crop mode across the five screens on mobile. On desktop, the compared photos kept their 132 px height and 8 px radius. The browser distributed the two tested columns evenly at 444 px per photo, up from a 419 px and 477 px split. The desktop home, Explore, details and reservation image dimensions were identical to baseline.

The production check verified all gallery references and JavaScript syntax. Browser checks decoded every responsive variant, verified unique photos and a consistent cover across the five pages, forced a WebP fallback, and exercised comparison, keyboard gallery navigation, mobile filters and a completed reservation.
