# The New Edmonds Boys & Girls Club

A public website about the new club planned at 310 6th Avenue N, Edmonds, Washington: a 3D walk-around, a video tour, simple floor plans, and how to help fund it.

## Updating it

- **Campaign totals:** edit the three lines at the top of `site.js` (`raised`, `goal`, `asOf`). The whole page updates.
- **Video:** replace `media/tour.mp4`. `media/tour-full.mp4` is a higher-quality copy that the page doesn't link to. Keep files under 100 MB.
- **Words and links:** edit `index.html`.

## Files

- `index.html`, `site.js`: the page
- `model.js`: the 3D model, to scale from the August 2026 drawings
- `media/`: images and video (artist's impressions)
- `lib/`: three.js 0.147.0 and its orbit controls (MIT license)

There is no build step. To run it locally, use `python3 -m http.server` in this folder and open http://localhost:8000.
