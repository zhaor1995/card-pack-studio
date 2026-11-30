# Observable acceptance

## Before browser QA

Confirm local paths, unique card ids, 4 ordinary + 1 rare for the baseline runtime, correct rare index, required images, aspect ratios, transparent pack, no accidental subject crop and no placeholder art. A template with different count needs explicit choreography adaptation. Check that no previous-project names/domains or machine-local asset paths leaked into the output.

## Minimum browser matrix

Use real gestures in a desktop browser and a mobile browser/context. Include WebKit when available because visible card backs previously failed there. A screenshot at 390px in Chromium alone is not proof of iOS compatibility; state what was tested.

| Check | Expected evidence |
| --- | --- |
| Loading | Tear disabled until download + decode; progress meaningful; failed image retry works; retry success restores focus to the tear control and Enter opens it |
| Partial drag | Slit follows pointer and returns on release; no accidental sequence |
| Complete drag | Single sequence, pack visible cause of ejection |
| Ordinary | Face readable, no mirrored back, four distinct illustrations |
| Rare | Different back, exact label, focal hierarchy, hold before exit |
| Transition | Ready themed destination, no broken images, usable scroll/focus |
| Keyboard | Enter/space, skip, replay; focus can move and returns meaningfully |
| Mobile | Touch pointer gesture, active centered card, no horizontal overflow in opening or destination, including decorative elements |
| Reduced motion | Content preserved, no strong transforms/flash/shake |
| Replay / skip | No stale callbacks, duplicate effects/listeners, locked scrolling or inert page |
| Background tab | No unseen sequence completion while hidden; resume coherent |

Capture sealed, mid-tear, ejection, ordinary front, rare back/front and destination. Inspect images. A console-only pass cannot certify composition, alpha, face orientation or a clipped card.

When iterating images at the same file paths, test after a normal reload as well as a clean context. Rebuild hash versions and verify changed imagery is served; a stale cached image must not strand the byte-based loader. After visual CSS changes, confirm the browser actually loaded the current stylesheet before diagnosing persistent defects.

## Comparison rubric

Compare the same beats at equivalent viewport sizes and motion preferences. Score with short evidence on: subject consistency; pack print/material/crop; ejection origin and momentum; ordinary readability; rare distinction/hierarchy; transition continuity; mobile usability; load weight. Use 1 = visibly broken, 3 = acceptable, 5 = deliberately polished. Scores are reviewer judgments, not objective quality measurements or award predictions.

Choose the highest-impact observed defect, correct its underlying cause, then retest affected stages. Re-test all only when lifecycle/layout changes justify it. Do not add particles to mask composition or increase delay to hide asset loading.

## Deliverable evidence

Keep `design/brief.md`, `design/storyboard.md`, actual prompts/source paths, asset export report and `design/qa.md`. Include browser/device modes and remaining uncertainties. A preview URL is useful only while its server is running; also provide a portable site folder/ZIP and run command. Do not publish without destination authorization.
