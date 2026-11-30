# Reusable generation contracts

These are reusable prompt structures distilled from a completed portfolio opening, not exact archived prompts. Write the actual filled prompt into the output project's design folder. Tool options (alpha, reference-image arguments) are separate from prompt text; use only supported options, never invented quality/size/path parameters.

## Shared prefix: fill once per collection

```text
Project / use: {short idea and purpose}
Reference A: {subject image; primary identity AND medium reference}
Reference B, if present: {supporting style or existing live-page identity; state priority}
Identity locks: {silhouette, markings, face/eyes, proportions, material}
Allowed changes: pose, expression, prop and setting; preserve recognizability.
Medium: {specific line, fill, shading, tactile grain characteristics}
Series palette: {base, accents}; change individual dominant colors intentionally.
Generate ONE standalone asset, not a sheet, grid or multiple variants.
```

For a mascot, describe proportions from the reference. Do not copy a previous subject's proportions. For a real person, preserve facial identity without imposing cartoon anatomy unless requested. For a product, lock geometry and distinct marks. Reference images are not an instruction to repeat the original pose.

## Sealed pack

```text
Use: interactive collectible pack, split into body and tear strip by code.
One upright sealed foil packet, perfectly FRONT-FACING, no perspective tilt.
Portrait 3:4 canvas, object complete with transparent margins. Tall rectangular
physical packet, refined horizontal heat-seal ridges and small sawtooth ends.
{foil substrate / palette}; smooth body, restrained wrinkles at sealed edges.
Print the referenced subject in {pose} as real packaging artwork, integrated
with a restrained {theme motif} and deliberate negative space.
Text verbatim: {short brand only, or none}; no extra invented writing.
Keep the upper sealing band free of important face/words; it will be torn away.
Soft studio light reveals shallow material relief. No background cast shadow,
floor, hands, environment, opened packet, loose cards, explosion or beams.
Genuine alpha outside the whole packet, not white/checkerboard painted background.
```

Use the same image for strip and body to preserve print continuity. Transparent padding varies; measure the actual alpha bounds before choosing the crop seam. If text fidelity is weak, prefer a no-text pack and code label or one targeted edit.

## Ordinary / rare face

```text
ONE full-bleed vertical 3:4 collectible illustration. Same exact subject and
medium as the shared prefix. {Subject action}, with believable support,
limb/prop contact and clear silhouette, viewed from {camera}.
World: {scene geometry and narrative}, organized in foreground/midground/depth.
Palette: {dominant + supporting + accent}.
Keep face/signature detail readable in upper-middle, no accidental crop.
Use several strong large forms and purposeful quiet spaces; detailed regions
support the action. Do not fill all space with glitter, neon or tiny debris.
Paint to every edge. Bottom ~12% continues as darker low-detail scenery for
later code labels, not a blank panel. No text, rarity letters, frame, UI,
watermark or baked full-card holographic glare. The runtime adds those layers.
Highest priority: identity and medium consistency, then readable action, then detail.
```

For rare append: `The narrative culmination of this collection. Richer framing and depth, concentrated precious-metal accents, a clear hero gesture, but unchanged subject anatomy/medium. Keep the face spacious. Distinguish by composition and meaning, not maximum visual noise.`

Scene suffix fields: `meaning; action/support; camera; large shape arrangement; palette; title safe region`. Make five different silhouettes, not five identical portraits.

## Ordinary back

```text
ONE front-facing flat card-back artwork, portrait 3:4, opaque full-bleed rectangle.
Not a product photo, perspective mockup, rounded cutout or scene.
{substrate palette and tactile material}. Central {theme emblem} with
{precise optional monogram}, readable at thumbnail width. Fine {metal/ink}
engraving, restrained geometrical perimeter frame and corner motifs.
Stable overall symmetry with a few lively asymmetrical internal lines.
Quiet dark regions separate concentrated fine detail. Selective iridescence.
Only specified text; no character, external margins, floor or shadow.
Original collection design, not another brand's recognizable card-back layout.
```

## Rare back

```text
Reference: approved ordinary back, used for family resemblance and craftsmanship.
Create an unmistakable highest-rarity sibling: change central geometry,
dominant material/palette and silhouette, not just tint the common design.
Front-facing 3:4 opaque full-bleed rectangular artwork, no scene/mockup.
{rare emblem/structure}, {precious material}, {quiet negative space}.
Central biggest monogram reads EXACTLY "{rarity}". Each letter complete,
correct order, equal height, centered together, readable at thumbnail size.
No additional words or characters. Fine detail supports rather than hides the mark.
```

If rare label is UR, spell out uppercase U on left, R on right. Do not retain an ordinary central R and add a tiny UR elsewhere. Compare backs before seeing fronts: rare should already be distinguishable.

## Foil

```text
ONE square MATERIAL texture for a subtle animated blend layer.
Flat macro scan, fine dense etched diffraction grooves and microscopic
irregular crystalline facets. {dark base}; narrow reflections in {palette}.
Even sharpness, no perspective or depth of field, no central focal object.
No broad white patch, central hotspot, giant polygons or coarse glitter.
Readable fine material near 500px, gentle enough not to obscure a face below it.
No cards, objects, subject, text, symbols, border, stars or environment.
```

"Seamless-feeling" is not proof of true tiling. Test actual background movement and edges; avoid a visible seam. This material needs no transparent background when the runtime uses blend modes.

## Surgical correction

`Edit only {region/problem} to {precise result}. Preserve identity, composition, dimensions, medium, colors and all unlisted details. Allow only {necessary adjacent adjustment}. This is a targeted correction, not a redesign.`

Record why a revision was needed and inspect the whole revised image. A successful text correction can still accidentally alter anatomy or borders.
