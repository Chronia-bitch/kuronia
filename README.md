# クロニア — Kuronia

Chronia's ink-printed profile page: live Discord presence on a hanging paper tag, seasonal weather, a guestbook shared with the [pixel kingdom](https://chronia-bitch.github.io/chronia-profile/), and ten hidden seals.

Everything lives in `index.html` — no build step. Open it in a browser or serve the folder.

- Presence: [Lanyard](https://github.com/Phineas/lanyard)
- Guestbook: Supabase table `scroll_entries`, shared with the pixel site. New entries arrive as pending and are approved from the pixel site's keeper view.
- Checks: `node --test smoke-test.mjs`

The eye drawing is a stand-in. Swap the `<svg>` inside `#eye` (marked `ARTWORK SLOT`) for real artwork.
