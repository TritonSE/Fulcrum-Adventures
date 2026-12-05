# Fulcrum app artwork

The client supplied the circle logo and approved either supplied logo for the app.

- `fulcrum-circle-logo.png`: unchanged client PNG, used on the white launch screen.
- `fulcrum-icon.png`: opaque white icon source, also used for the web favicon. Expo generates the native 1024 × 1024 iOS icon from this square source.
- `fulcrum-adaptive-icon.png`: transparent Android foreground with extra padding for launcher masks; the background is white in `app.json`.

The two prepared icon variants were made with the built-in image editing tool. Keep the original client PNG when revising them. Changing this artwork requires a new native build.

## Icon prompt

Edit target: the supplied Fulcrum Circle Logo PNG. Technical asset preparation only, NOT a redesign. Preserve the supplied logo's exact shapes, typography, spelling, spacing, black and gold colors, proportions, and all existing artwork. Composite the provided transparent artwork onto a pure solid white (#FFFFFF) background. Produce one square 1024 by 1024 pixel PNG app icon, fully opaque, with square corners (no rounded-square mask, no shadow, no gradient, no mockup). Uniformly scale the complete original circle-logo artwork to occupy about 82% of the square's width/height and center it with equal white padding so none of the circle or lettering is clipped by an OS icon mask. Do not invent, remove, rearrange, or redraw branding elements; keep the full original logo including its existing tagline. Improve scaling smoothness only, preserving fidelity to the supplied image.

## Android foreground prompt

Edit target: supplied Fulcrum logo app icon. Create an Android adaptive-icon FOREGROUND PNG with true transparency. Technical padding/background change only. Preserve the complete supplied black FULCRUM lettering, black swoosh/seesaw and gold DO RISK GROW lettering and their relative layout, shapes, colors and proportions. Remove only the white background. Uniformly shrink and center the complete artwork so ALL non-transparent pixels fit inside the central 56 percent by 56 percent square of the output canvas (at least 22 percent transparent padding on each edge). The complete logo must fit within Android's center safe zone, without cropping or inventing any lettering. Output square 1024x1024 transparent PNG; no background, no square plate, no shadow, no texture, no additional elements.

The generated sources are 1254 × 1254; native asset generation supplies each platform's required dimensions.
