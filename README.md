# Prospector's Toolkit

A logbook for gold prospecting trips that works offline: save a spot with GPS, get guided back to it, keep a photo diary and see everything on a map.

Trips, photos and locations are stored only on the phone that records them. Nothing you log is kept in this repository. The satellite and street maps are fetched from their providers while online, so those providers can see which area is being viewed.

It is plain HTML and JavaScript with no build step. When any file changes, also change `VERSION` in `sw.js` so phones pick up the update.

Recordings can be turned into text on the phone itself. The first use downloads the speech files in `voice`; no sound leaves the phone.

Credits: Leaflet and Leaflet.markercluster, Work Sans and Zilla Slab (see `licenses`), Moonshine speech to text and ONNX Runtime, Natural Earth, OpenStreetMap contributors, and Sentinel-2 cloudless by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2016), CC BY 4.0.

## Before the store version

Things to change when the app goes on the App Store as a paid app:

- **Share this app button.** Change the link it sends (`APPURL` in `index.html`) from the free web address to the App Store page.
- **The free web link stays.** The owner wants to keep the free web version to give to friends and to people promoting the app. Only the store version's button should point to the App Store. Consider removing the Share this app button from the free version then, so the free link is not passed on widely.
- **Western Australia look-ups.** The mine records and exploration reports (MINEDEX and WAMEX, used in `farLook` in `index.html`) are licensed CC BY-NC: free for non-commercial use only. Ask the Western Australian department for permission, or remove them, before charging for the app.
