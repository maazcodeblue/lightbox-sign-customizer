# Mockup Training Data (Airtable)

Goal: use the designers' finished mockups from Airtable as training/reference data for the lightbox customizer. Use as many valid pairs as possible (not a small sample) for good results.

## Variables

Stored in `.env` (git-ignored, never commit). Names only here:

| Variable | Value / Purpose |
|---|---|
| `AIRTABLE_TOKEN` | Personal access token (secret, see `.env`) |
| `AIRTABLE_BASE_ID` | `appzWDi7CP5aUcXZw` |
| `AIRTABLE_TABLE_ID` | `tbl8XC0h6psQ2oRDo` |
| `AIRTABLE_VIEW_ID` | `viwABnWBOCHsaJ2yK` |
| `AIRTABLE_IMAGE_FIELD` | `Image` – the customer's input/logo image |
| `AIRTABLE_MOCKUP_FIELD` | `Mockup` – the designer-made finished mockup (target) |

Source: https://airtable.com/appzWDi7CP5aUcXZw/tbl8XC0h6psQ2oRDo/viwABnWBOCHsaJ2yK

## Data

- Each record = one pair: `Image` (input) -> `Mockup` (designer output).
- Mockups are created by the designers, so they are the ground truth.

## Steps

1. Read the variables from `.env`.
2. Fetch all records: `GET https://api.airtable.com/v0/{BASE_ID}/{TABLE_ID}?view={VIEW_ID}` with header `Authorization: Bearer {TOKEN}`; follow the `offset` cursor until exhausted.
3. For every record, read the `Image` and `Mockup` attachment columns and download the files (Airtable attachment URLs expire, so download immediately).
4. Keep every record with both fields present; skip only empty, broken or unreadable images. Do not sample down.
5. Save pairs to a dataset folder (e.g. `dataset/<recordId>/image.*` and `mockup.*`) plus a `manifest.json`.
6. Train/tune on the pairs, holding out a small validation split to check results.

## Notes

- Never commit the token. Rotate it in Airtable if it was shared anywhere.
- Token needs scopes `data.records:read` and access to this base.

## Findings from the designers' lightbox mockups

Filter: `Selected Sign Types` contains only `Lightbox Sign` and/or `Lightbox / Cabinet Signs`, with both `Image` and `Mockup` filled. 451 of 12,863 records qualified; 160 mockups were studied.

Patterns the designers follow:
- Flat mid-grey board (about #b1b1b5), no wall, for most deliverables.
- Logo face drawn to proportion: circle for round logos, rounded panel for square/rectangular ones, die-cut outline for custom shapes.
- Arrowed dimension lines: width across the top, height down the left, labelled `NN in`.
- Often 3 sizes shown side by side (for example 12/18/24 in or 24/30/36 in).
- Realistic night mockups (dark wall, glowing face) are used as a second view.

Applied in the app: "Dimension drawing" and "Dimension drawing, 3 sizes" export options (`createDimensionPng` in `src/mockup-export.js`).
