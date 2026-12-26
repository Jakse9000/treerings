# treerings.art

Pick a place and a day. The page grows a tree there through the real daily weather and prints its rings.

Static files, no build step, no server, no dependencies. Serve the folder and open it.

- `model.js`: weather to rings. Runs in Node too.
- `render.js`: rings to print (WebGL), for the screen and for the 3940 x 5516 px file.
- `app.js`: the page, in English and Danish. `SUPPORT_URL` at the top turns on the payment line.
- `sample.json`: weather for the example tree in Aarhus, so the first print needs no network.

Weather: NASA POWER, fetched by the visitor's browser. Places: Nominatim / OpenStreetMap, one search per click and no autocomplete, as its usage policy asks.

Do not tune the constants in `model.js` to make a known drought show up. They are textbook values, and the page says so.

`node test/places.mjs` grows a tree in nineteen places and lists the narrowest and widest rings. It downloads about 10 MB of weather the first time.
