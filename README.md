# Base Scout

A website (a single HTML file, no server) for **Minecraft Java** with these tabs:

1. **Seed map**: the seed's map, like Chunkbase, for the Overworld, the Nether and the End;
2. **Spot finder** (formerly "Find a base"): finds the best spot, for a base or anything else, on a seed, based on the structures and biomes you want around it;
3. **Villager**: predicts villager offers for every profession (Java 26.1 and later): the Novice-level rerolls (for example, in how many rerolls a librarian offers Mending) (level-ups are no longer predicted: on a server, other players level up villagers and the list becomes too random);
4. **Materials**: drop a schematic and get the list of everything you need to build it, with tick boxes and a 3D view.

Everything runs in the browser. World generation comes from **cubiomes** (the C library used by seed tools), compiled to WebAssembly and built into the file, with fixes for versions after 1.21.4 (see **Versions**).

---

## Files

| File | What it's for |
|---|---|
| `index.html` | The site. Open it directly in Chrome or Edge (double-click), or online with GitHub Pages. About 360 KB compressed. |
| `gen.js` | The world generator (cubiomes in WebAssembly), kept apart so the browser keeps it between versions. About 220 KB compressed. |
| `lang/` | The texts of each language (`fr.js`, `es.js`): only the one in use is loaded. |
| `fonts/` | The site's fonts (Monocraft, IBM Plex Sans, JetBrains Mono), with their licences (SIL Open Font License). |
| `sw.js`, `manifest.webmanifest`, `icon-192.png`, `icon-512.png` | The app: lets the browser install the site and open it without internet (see **App and offline**). Made by `sources/build.py`. |
| `seeds.txt` | The list of saved seeds. The site reads and writes it (see **Saved seeds**). |
| `sources/` | The sources, to change the site (see **Changing the site**). Not needed to use it. |
| `.gitignore` | For GitHub: `seeds.txt` (your seeds) is not uploaded, nor downloaded or temporary files (cubiomes, the game's language files, `__pycache__`). |
| `.gitattributes` | For Git: keeps Unix line endings (LF) in every text file and never touches `finder.wasm`. |

Keep `index.html`, `gen.js`, `lang/`, `fonts/` and `seeds.txt` in the same folder.

**On GitHub**: the repository can be published as is; `index.html` is at the root, so GitHub Pages opens it directly. `seeds.txt` is in `.gitignore` and stays on your computer: online, "Saved seeds" asks you to pick your local `seeds.txt` (Chrome / Edge).

---

## Route mod

The **Mod** button of the Route panel copies the route for **Base Scout Route**, a Fabric 26.3 mod kept in its own project (`BaseScout-Route`): in game, paste it in the chat (Ctrl+V, Enter) and the next stop shows at the top of the screen with a line of particles leading to it. What is copied is the whole command `/route paste B2…`: `B2`, then `o` / `n` / `e` for the dimension, `:` and each stop `x,z,key` (base 36, the structure's key), short enough for the game's chat (256 characters). A longer route is copied as `BSR1:` then base64 of `{"dim": 0 | -1 | 1, "stops": [[x, z, name], …]}`: in game, `/route paste` alone opens a window to paste it in (no length limit there).

---

## App and offline

Online (GitHub Pages), the site works as an app: **Install the app** (top left, next to the language; shown when Chrome or Edge offers it) opens it in its own window, with its icon. Once opened, it also works **without internet**: the browser keeps the page, the world generator and your language (`sw.js`). The game's textures, the 3D files and the fonts are kept as they're used, so what you've never opened online (a 3D view, another language) needs the internet once. On an iPhone: Share → Add to Home Screen. Opened as a file (double-click on `index.html`), the site works as before, without the app part. The installed app opens at once (the kept page); when a new version is out, it gets it in the background and a bar at the bottom offers **Reload**. Without internet, **Offline** shows next to the language.

The icon is `sources/app/icon-192.png` and `sources/app/icon-512.png` (192 × 192 and 512 × 512 pixels): replace them with yours, then run `build.py`.

---

## Versions

Top left, **Java version**: every version from **1.18 to 26.3** (26.3 by default). The search, the maps and the list of structures and biomes follow the chosen version. Anything that doesn't exist yet in a version (for example trial chambers before 1.21, the Dappled Forest before 26.3) disappears from the lists. If a ring contains one, the item is struck through and left out of the search.

Generation changes were checked in the game's data files, version by version:

| Version | What changes |
|---|---|
| 1.18 to 1.21.4 | cubiomes' generation, as is. |
| 1.20 to 1.21.8 | Fix: strongholds are **not** attracted to cherry groves (bug MC-278965; cubiomes did it). A few strongholds are ~16 blocks away from where Chunkbase puts them. |
| 1.21.5 | Mansions can spawn in pale gardens. |
| 1.21.9 | Strongholds are attracted to cherry groves. |
| 26.1 | No generation change. |
| 26.2 | New underground biome **Sulfur Caves** (counts for strongholds, trial chambers, mineshafts, ruined portals). |
| 26.3 | New biome **Dappled Forest** (replaces plains in cold, very dry areas with positive "weirdness") and new structure **Abandoned Camp**. |

26.3 computes its terrain at reduced precision (float): biome edges can move by about one block. Check a spot in game before building.

---

## Top of the page

- **Java version**: see above.
- **Java seed**: the world's seed (a number or text, converted the way Java does it: a number too big for Java is treated as text).
- **Saved seeds**: the list of saved seeds (see below).
- The tabs are next to the title.

---

## "Spot finder" tab

### The idea
You build what you want around the base with **3 rings** of 500, 1000 and 1500 blocks across. The 3 sizes are changed on a single line under the rings.

- **Drag** a structure or a biome from **Add things** (*Structures* / *Biomes* tabs) into a ring. On a phone: tap an item, then a ring.
- You can add **the same structure several times** (the chip shows ×2, ×3…).
- To remove something, **drag it out** of the rings.

### Structures
- **Main**: village, trial chambers, ancient city, stronghold, ocean monument, woodland mansion, pillager outpost, desert pyramid, witch hut.
- **Smaller** (under "Smaller structures"): buried treasure, ruined portal, shipwreck, trail ruins, jungle temple, igloo, ocean ruins, mineshaft, desert well, fossil, amethyst geode, abandoned camp (26.3).
- **Nether**: fortress, the 4 bastion types, Nether ruined portal.

Desert wells, geodes and fossils are the spots where the game *tries* to place them: a cave, water or the wrong ground can still prevent them. Buried treasure coordinates are exact (the chest).

### Dimension, Start from
- **Overworld / Nether**: each dimension keeps its own rings.
- **Start from**: `0, 0`, the **world spawn**, or **Custom X / Z**. The search spirals out from that point. Results are sorted from nearest to farthest from it. With custom coordinates, a **red "Start" dot** shows them on the map.
- In the Overworld, the base is always on dry land (never in water).
- **Ground** (Overworld): **Any ground**, **Flat** (the ground within about 40 blocks of the base goes up or down less than 8 blocks) or **Very flat** (less than 3). Same approximate height as the map's relief, so it can be some blocks off; about 1 spot of land in 5 is Flat, 1 in 14 Very flat. Find seeds uses it too.

### Biome size
Cave biomes (Dripstone caves, Lush caves, Deep dark, Sulfur caves) are searched underground, at 4 depths (y 16, −8, −32, −56); the map always shows the surface.

As soon as a biome is in a ring, you pick the minimum size of its area: Any, Small (64+), Medium (128+), Large (256+), Huge (512+).

### Status bar
Right of the settings: state (Searching / Paused / Stopped), distance covered, starting point, area, number of exact and close results, spawn.

### Results
- **Exact matches**: everything is in the right ring. **Close matches**: something spills over a little (up to 1.6× the radius), in orange.
- **200 results** at most per list ("200+"). The search stops by itself after an area, then **Search further** continues.
- Each result: coordinates, biome, distance, each item with its distance and direction. A click shows it on the map (the coordinates are also in the **Picked** bar). The results column is narrow to leave room for the map.

### The map next to the results
- The requested structures are large, on a **dark background with a border in their ring's colour** (green, blue, purple). The others are small. Small structures only show if you asked for them.
- Zoom (wheel, pinch, + / −), **XZ**, **Picked** and **Cursor** bars as on the Seed map.

### Find seeds (search for a seed, like Chunkbase's Seed Finder)
Top left, **Look in**: **This seed** (the normal search in the chosen seed) or **Find seeds**.

- With **Find seeds**, the site looks for seeds that have the structures from the **Fixed spots** box at the given coordinates (see below). Same version and dimension as for This seed.
- The status bar shows the seeds tested, the speed, the number found (with "· 1 in 37" = one seed in 37 fits), the estimated time to the **next seed** (it goes up while nothing new comes out: it means it's rarer than expected) and the number of **cores** used (up to 4, depending on the processor).
- Each seed found: **Copy** (copies the seed), **☆ / ★** (keeps it in the **Starred** list), **Use** (puts it in the Java seed box). A click shows that seed's map.
- **200 seeds** at most per list; **Search** starts a new list (starred seeds stay).
- This seed's results are kept when switching modes.
- **Fixed spots**: in Find seeds mode there are no more rings (nor Start from): drag a structure into the Fixed spots box (or tap it then tap the box), type its **X** and **Z**, choose **within** 16, 50, 100 or 250 blocks and, if you want, the **biomes** it can be in: drag biomes from the Biomes tab into its "in" box (or tap the biome then the structure); it must be in one of them, and a click on a biome in the box removes it (empty box = "any biome"; cave biomes are searched under the structure, at the 4 depths). Only seeds that have all these structures at these spots are kept. On the map, each fixed spot is a dashed red circle; on the seeds' maps, each fixed structure shows its biome. The rings stay for This seed.
- Why it's fast (SeedCrackerX's idea): where a structure can spawn depends only on the seed's **lower 48 bits** (the "structure seed"). The site first tests millions of structure seeds with the placement calculation alone, then, for those that fit, tries a few values of the **upper 16 bits** (they decide the biomes, so whether the structure really spawns). "Seeds tested" then counts structure seeds; each one is worth 65,536 seeds.
- **Biome spots**: a biome dropped in the box (not on a structure) becomes "this biome is here" with its X / Z. It counts for Find seeds and for Crack.
- **within "same chunk"**: the structure must start in the typed chunk (for Crack).

### Crack the exact seed (find a world's seed, SeedCrackerX method)
Under Fixed spots, the **Crack the exact seed** button finds THE seed of an existing world from structures seen in it.
1. Add **about fifteen structures**, in different regions: desert and jungle temples, witch huts, igloos, outposts, shipwrecks, monuments. Stand in the **middle** of each structure (on the deck, halfway along for a shipwreck), read X / Z with F3 and type them. **within**: "same chunk" for temples, huts, igloos, outposts and monuments, **16** for shipwrecks and the rest (the "set within for cracking" button under Crack does it for all of them). No need to fill the structures' "in" box: the site checks by itself that they can be in their biome.
2. Add **3 to 5 biome spots**: read the biome with F3 at a few places, drag that biome into the box and type the X / Z.
3. Click **Crack the exact seed**. The line under the button says whether there are enough structures.

How it works: (1) the seed's lower 20 bits are found first, because positions in a region of 24 or 20 chunks only depend on these 20 bits for their last bits ("liftable bits"); (2) the next 28 bits are tested in full (≈ 270 million, a few seconds) to get the structure seed (48 bits); (3) the upper 16 bits only change biomes: the 65,536 possible seeds are kept only if every biome spot and every structure (in its biome) fit. SeedCrackerX uses the server's "hashed seed" for this last step; the site can't read it, hence the biome spots. Tested: 16 structures + 6 biome spots → the right seed, and only it, in about 8 s; 14 shipwrecks (within 16) + 2 monuments + 5 biome spots → the right seed too, in a few minutes.
Respect the server's rules: some forbid cracking the seed.
- Note: some spots can never hold a given structure (between two regions, for example for trial chambers). If nothing comes out, try a bigger "within" or slightly different coordinates.
- The more you put in the rings, the slower it gets: rare structures or small rings can need a lot of seeds.

---

## "Seed map" tab

- **Dimension**: Overworld / Nether / End. Overworld ↔ Nether keeps the same place (Nether = Overworld ÷ 8).
- **Show on map**: the structures to show, with the small ones under "Smaller structures" (hidden at first). Overworld, Nether (fortress, 4 bastion types with a coloured ring, ruined portal) and End (end ship with elytra, cities without a ship, the main island's 20 gateways and where they lead, outer islands' gateways).
- Structures show when the map is less than ~20,000 blocks across. The most numerous need more zoom: geodes (3,000), fossils and mineshafts (6,000), buried treasure (8,000). Once the map is loaded, small structures are drawn small, under the main ones.
- Top of the panel: **Go to** and **Picked point** (coordinates, notes depending on the structure: bastion type, a fossil's depth, etc.), **Find spots here**. **XZ** button on the map.
- **Nearest** (in Picked point): the closest structure of each kind to the picked point, in this dimension and version, with its distance and coordinates (up to 32,768 blocks away); click one to see it on the map. Below them, under **Biomes**, the closest spot of the rarer biomes (Overworld: mushroom fields, cherry grove, pale garden, dappled forest, ice spikes, badlands, jungle, bamboo jungle, mangrove swamp, flower forest, meadow, dark forest, warm ocean) or of every Nether biome: to within a few blocks up close, about 128 blocks far away.
- **Find loot** (in Picked point): pick an item (rare items, enchanted books by enchantment, other items: only what this dimension's chests can hold in this version) and it lists the 5 nearest chests that hold it, with the chest's number, how many and the distance. Click one to open that chest's window. It works out the chests of the nearest structures first (only the kinds whose loot tables can hold the item), up to 8,192 blocks or 20 seconds; structures marked as done are left out. Chest contents from Java 1.21.6.
- **Relief** (mountain button on the map, under XZ; Overworld; on unless you turn it off): shades the land by its height, lit from the north-west, so hills, mountains and flat land show. The height is approximate (the terrain "depth" noise, like cubiomes' `mapApproxHeight`): hills and valleys are right, the exact surface can be some blocks off. Water stays flat. It costs nearly nothing: the biome noise works out the terrain depth for every cell anyway, so the heights come out of the same pass as the biomes (a map tile: 47 ms with relief, 46 ms without; the biomes are exactly the same).
- **Slime chunks** (slime button on the map, under Relief; Overworld): the chunks where slimes spawn below y 40, in green, once a chunk is at least 6 pixels on screen (closer in, each one gets a dark green edge). Same formula as the game, checked against cubiomes. The green picture is only made again when the chunks on screen change.
- **Save the map as a picture**: the button under the link button downloads the map as it is on screen (with the route) as a PNG, named after the seed, the dimension and the place.
- **Route**: the small square under **XZ** turns route mode on. Each click on a structure (or anywhere) adds a stop; a click on a stop removes it. Stops are joined by a yellow line, numbered, with each leg's length. On the left, the **Route** section gives each stop's coordinates, the distance from the previous one and the total; **Best order** keeps the first stop and finds the shortest path through the others, **Copy** copies the list, **Clear** clears it, and a click on a stop centres the map on it. In the Overworld, each stop also shows its **Nether coordinates** in red (÷ 8: where to build its portal) and the total gives the length through the Nether; **Copy** adds them too. **Waypoints** copies the route for **Xaero's Minimap** or **JourneyMap**: one line per stop, to send in the game's chat (each line becomes a waypoint to click; on a server everyone sees it) or to share on Discord. The link button (top of the map's buttons) carries the route too: opening the link brings it back. One route per dimension, kept per seed in the browser. The same button exists on the **Spot finder** map (the list then shows on the map, top left; one route per seed and dimension).
- **Keyboard**: the arrows move the map, + and − zoom, **R** turns the route on or off (R works on the Spot finder's map too). Not while typing in a box.
- At the bottom of the map, two always-visible bars: `Picked X, Z : -520, 936 | -65, 117` and `Cursor …`. Overworld coordinates in white, Nether in red.
- **Done structures**: right-click an icon (or the "Mark as done" button in the chests window) to mark it as done: darkened icon with a green tick. "Hide done" (under "Show on map") hides them. Kept per seed, in this browser.
- **Plan and chests**: desert temple, buried treasure, pillager outpost, bastion (every chest, with its height), ancient city, end city (with or without a ship), stronghold, mineshaft, jungle temple (chests and dispensers), igloo (basement), shipwreck, ruined portal (Overworld and Nether, "near the portal" chest), Nether fortress and abandoned camp (26.3, chests at their exact X and Z; the plan says which tent and camp model it uses, and a small chest on the map icon marks those with a secret chest). **Double-click** the structure (on the Seed map or on the map next to the Spot finder results), or the **Chests** button in the Seed map's Picked point. A window shows the plan seen from above (real textures for the desert temple; for the others, each piece of the structure with the game's texture — stone bricks, bookshelves, portal frame, planks and rails, purpur… — north up, with a legend; zoom with the wheel or + / −, move by dragging), the numbered chests, and each chest's contents laid out as in the game (9 × 3 grid), with enchanted books (hovering an item gives its name and details). Contents computed from Java 1.21.6 (end city: 1.21.6 too, without the copper horse armour added in 1.21.9). Each chest's seed and contents follow xpple/cubiomes (MIT); stronghold and mineshaft are checked against its test data, end city pieces against cubiomes. Limits: for the bastion, only the starting part's chests are shown (not the treasure room); a cave, water or void can remove or change stronghold and mineshaft chests; where items sit in the chest is **not yet checked in game**.

---

## "Villager" tab (Java 26.1 and later)

In 26.1 and later, villager offers come from fixed sequences determined by the seed: **one sequence per profession and per level**, shared by every villager of that profession in the world. Each time a villager gets a level's offers, anywhere, that level's sequence moves on by 1. The librarian's Novice level is checked against villageroll.com's test vectors and the game data from 26.1 to 26.3; the other professions follow the same rules but are **not yet checked in game** (the site flags it in orange).

- **Villager** (top left): the profession, from most to least used (Librarian, Farmer, Cleric, Armorer, Toolsmith, Weaponsmith, Fletcher, Cartographer, Fisherman, Mason, Shepherd, Butcher, Leatherworker). For the Cartographer and the Fisherman, the villager type (plains, desert…), because some offers depend on it. The whole tab follows this choice.
- **Where are you in the list?** (Novice-level rerolls)
  - *I know my roll number*: type the number (0 on a new world).
  - *Find my position*: enter the offers seen on several rolls in a row (slot 1 = top offer, price optional). 3 rolls or more is better.
- **Your librarian / Your villager**: what it should show now and at the next reroll. Buttons **I rerolled, that's what came out** (+1), **Something else came out** (find the position again), **Undo**.
- **Wanted books** (librarian): Mending by default. Add other books with a minimum level and a maximum price. One card per book: in how many rerolls, roll, price, slot, and the cheapest of the next 300.
- **Table** of upcoming rolls: for the librarian, book, price and other offer, wanted books highlighted, filters *Books only* / *Wanted books only* / *Books on the left*; for other professions, the 2 offers (what you give → what you get), with enchantments, leather colours, arrow and stew effects.
- "Rerolls" counts the next reroll as 1. A roll = break and replace the job block, then open the menu.
- Don't trade before you have the right offer: after a trade, offers are locked. On a server, other players move the same sequences forward. The in-game price can vary (discounts, demand). *Trade Rebalance* experiment off, not Bedrock.

---

## "Materials" tab

Drop a schematic (or click to pick one): `.litematic` (Litematica), `.schem` (WorldEdit / Sponge 1 to 3), `.nbt` (the game's structure block) or old `.schematic` (MCEdit / Schematica, block numbers from before 1.13).

- The list gives **everything you need to gather**, as items: one door for its two halves, one bed for its two parts, two slabs for a double slab, a torch for a wall torch, seeds for wheat, a pot and a flower for a potted flower, the number of candles or sea pickles placed together… Water, lava, air, fire and portals don't count.
- Each row: a 3D icon like in the game's inventory, the game's name in the site's language, the count, and below it in stacks / shulker boxes.
- **Tick box** for what you already have; progress bar "3 / 11 gathered". "Hide what I have" hides ticked items, **Search** filters (in other languages too), **Copy what's left** copies what's missing as a message ready for Discord (the schematic's name in bold, each item with its count and its stacks; cut at Discord's 2,000 characters).
- The list and the ticks stay in this browser (the last schematic opened).
- **3D view** (button on the left, under Tick all, on its own full-width line): the schematic in 3D above the list, with the game's real models. Left-drag: look around; right-drag: turn around the middle of the build, always the same point (no jump, even after moving with Z); wheel: move forward / back; after clicking in the view, hold **Z** (W on QWERTY) to move forward where you're looking (same in the structures' 3D view).
  - **Layer**: shows only up to that layer; **This layer only**: that layer alone, to build layer by layer.
  - With the view open, **clicking an item in the list** (not its tick box) outlines its blocks in yellow (400 at most) and gives their count, on the layer or in total; **Only the picked block** hides the rest.
  - The dropped file is kept in this browser (IndexedDB `basescout-schematic`) so the 3D view still works after a reload.

## Icons

Structure icons are **real Minecraft item textures** (a bell for villages, an Eye of Ender for strongholds, etc.), **loaded from the internet** when the page opens (public copy of the 1.21.4 game files, on jsdelivr or GitHub; no game file is copied into the site). The browser keeps them: from the second visit on they show at once and aren't downloaded again. Bastions have a gold outline; the Nether ruined portal and End gateways have a small coloured square. Without internet, the hand-drawn icons stay.

---

## What's kept when you refresh

In the browser: the mode (This seed / Find seeds) with found and starred seeds, the seed, the version, the tab, the rings (Overworld and Nether) and their sizes, Start from with X / Z, the results and the selected one (a running search comes back paused; **Search further** continues it), the Seed map (place, zoom, dimension, picked point, shown structures, XZ), and for Villager the profession, the villager type, the level shown on the right, the positions per seed (rerolls and level-ups, for each profession), the wanted books, the language and the filters. On reload, no search restarts by itself.

---

## Saved seeds and `seeds.txt`

The **Saved seeds** button saves a seed with a name, the version, optionally the rings, and the novice librarian's position (Villager tab) if there is one.

- In **Chrome / Edge**, the site reads and writes `seeds.txt` directly (the first time, it asks you to pick or create the file).
- Otherwise, seeds are kept in the browser.

Format: **one seed per line**, parts separated by `|`:

```
Friends' server: 123456789
My world: 12345 | v26.3 | rings 500/1000/1500 | village=1 trial=2 plains=1@256 | librarian=57
```

- `Name: seed` is the minimum. Lines starting with `#` are kept as they are.
- `v26.3`: the version.
- `rings 500/1000/1500`: diameters of the 3 rings, then `key=ring number`, with `@size` for a biome.
- `librarian=57`: the librarian's next roll.
- **Structures (Overworld)**: `village trial ancient stronghold monument mansion outpost pyramid hut treasure portal shipwreck trail jungle igloo ruins mineshaft well fossil geode camp`
- **Biomes (Overworld)**: `plains meadow cherry flower forest birch dark pale taiga jungle bamboo savanna desert badlands swamp mangrove mushroom snowy icespikes peaks slopes windswept ocean warmocean river beach dappled`, and under "More biomes": `sunflower snowytaiga oldbirch oldpine oldspruce sparsejungle savplateau wsavanna woodbad eroded grove jagged frozenpeaks stonypeaks wforest gravelly stonyshore snowybeach frozenriver deepocean lukewarm coldocean frozenocean`, and under "Cave biomes": `dripstone lush deepdark sulfur`
- **Nether**: `fortress bas_treasure bas_units bas_hoglin bas_bridge nportal nwastes soulsand crimson warped basalt`

Loading a seed restores the seed, the version, the rings (in the Nether if they hold Nether items) and the novice librarian's position (Villager tab).

---

## Layout

- The interface is shown at **80%** (like an 80% browser zoom). To change it: `--ui: 0.8;` at the top of `sources/style.css` (1 = 100%). On a phone, it stays at 100%.
- On a computer, the page **fits the window**; panels and lists scroll on their own. From 1250 px, map and results sit side by side.
- On a phone or a narrow window, the page scrolls normally.

---

## Changing the site (for a new conversation with Claude)

Don't edit `index.html` (at the root) by hand: it is **generated**. Edit the files in `sources/`, then rebuild:

```
cd sources
python3 build.py          # writes ../index.html, ../gen.js, ../lang/, ../fonts/ and the app's files
```

For a change, you only need to open the file concerned (not the whole site):

| File | Role |
|---|---|
| `build.py` | Puts the page together into `index.html`, and writes next to it `gen.js` (the wasm, gzipped then base64-encoded; the page unzips it) and `lang/` (copied from `sources/lang/`), the app's files from `app/` (`sw.js` with this build's versions, the manifest, the icons) and `fonts/`. Their links carry a version (`?v=` + a hash of the file), so a browser fetches them again only when they change. |
| `fonts/` | The fonts (woff2, Latin and Latin Extended) and their licences, copied next to `index.html` by `build.py`. |
| `app/` | The app: `sw.js` (offline: the page from the internet when there is one, else the kept one; the other files kept once fetched), `manifest.webmanifest`, the two icons. |
| `page.html` | The page's HTML template (header, tabs, panels), with the markers `/*STYLE*/`, `/*SCRIPT*/`, `/*WORKER*/`, `/*ICONS*/`, `__GEN_V__`, `__LANG_V__`. Before the code, it loads `gen.js` and the saved language's file (so the page never shows English first). |
| `lang/*.js` | One file per language (UI texts + game names), made by `i18n/build_js.py`. |
| `theme-mc.css` | The Minecraft style, added after style.css (game textures loaded from the mirror, Monocraft font). |
| `style.css` | All the CSS (light/dark theme, layout that fits the window). |
| `js/01-core.js` | Lists of structures, biomes, versions (`VERSIONS`, `SINCE`), shared functions. |
| `js/02-rings.js` | The rings: drag and drop, sizes, the "Add things" palette, search dimension. |
| `js/03-search.js` | Starting / stopping the search, status bar, results list. |
| `js/03b-seeds.js` | Find seeds mode (parallel workers, seeds list, Starred, Copy / Use). |
| `js/12-mcselect.js` | Drop-down lists in the site's style (the native list stays underneath: value and events unchanged). |
| `js/06f-biomeshow.js` | Seed map, Biomes tab of "Show on map": biome list and yellow outline on the map. |
| `js/13-tooltip.js` | The full-name tooltip when the mouse stays 0.33 s on a button or chip, and the tooltip for items in chests (immediate). |
| `js/14-materials.js` | The Materials tab: reading schematics (NBT, Litematica, Sponge, structure, MCEdit), blocks → items, list with tick boxes. |
| `js/13a-matnames.js` | The game's English name for every block and item (made by `i18n/mat_names.py`; their translations are in `i18n/game.json`). |
| `js/14b-mat3d.js` | The Materials tab's 3D view: the schematic in the plans' 3D engine (`js/06i-3d.js`), layer by layer, an item's blocks outlined, file kept in IndexedDB; frees memory when leaving the page. |
| `js/13b-maticons.js` | The Materials tab's icons, drawn like the game's inventory: 26.3 models and texture atlas (misode/mcmeta), the model's cube faces on a canvas, inventory lighting; models for blocks the game draws in code (chests, shulker boxes, heads, banners, beds, pots, golem statues), shared with the 3D views (`miSpecial`). |
| `js/11-i18n.js` | The site's language: translates the displayed text (generated by `i18n/build_js.py`). |
| `js/03c-fixed.js` | The Fixed spots box (structures and biomes at exact coordinates) and Crack the exact seed. |
| `js/04-maps.js` | The shared map engine (`MapView`: 128 × 128 cell tiles computed in parallel by the `MAPQ` map engines, from the centre outwards; zoom, panning, one draw per frame) and icon drawing. |
| `js/05-findmap.js` | The map next to the results (rings, coloured frames, red Start dot). |
| `js/06-seedmap.js` | The Seed map tab (display, Picked point, Go to, dimensions). |
| `js/06a-lootdata.js` | The chests' loot tables, made by `i18n/loot.py`: don't edit by hand. |
| `js/06b-loot.js` | Loot: each chest's seed (world generator), table rolls (Java's Random), enchantments, slots in the chest. |
| `js/06b-structs.js` | Where each structure's chests are: stronghold, mineshaft and end city pieces (ported from xpple/cubiomes), bastion start, outpost, buried treasure, and each chest's seed. |
| `js/06a2-looticons.js` | Icons of chest items that the 1.21.4 texture mirror doesn't show well: blocks in 3D as in the game, newer items (made by `i18n/loot_icons.py`). |
| `js/06d-jigsaw.js` | The engine for "jigsaw" structures (bastions, ancient cities, abandoned camps): put together piece by piece like the game, each chest's place and seed, exact biome asked from the engine. |
| `js/06d-jigsawdata.js` | The pools and pieces of these structures (size, connection points, chests), made by `i18n/jigsaw.py` from the 26.3 files. |
| `js/06e-done.js` | Done structures: chests window button, right-click menu on the maps, "Hide done", kept per seed in the browser. |
| `js/06b2-structs2.js` | Chests of the jungle temple, igloo, shipwreck, ruined portal, Nether fortress and abandoned camp. `campVariant` gives a camp's tent and camp model. |
| `js/06c-plan.js` | The plan and chests window (double-click a structure on the Seed map). |
| `js/06j-nearest.js` | Picked point > Nearest: asks a map engine for squares around the point, bigger each time, until each kind's nearest one is sure. |
| `js/06l-lootfind.js` | Picked point > Find loot: which items this dimension's chests can hold (from the loot tables), then the nearest structures' chests, nearest first, until 5 hold the item. |
| `js/06k-slime.js` | Seed map > Slime chunks: the game's formula in exact 48-bit arithmetic, kept by squares of 16 × 16 chunks, drawn as one small picture scaled up. |
| `js/06b-route.js` | The route on both maps (`makeRoute`: stops, line, distances, Best order). |
| `js/06i-3d.js` | The 3D view (deepslate renderer, game models and textures), the shared camera controls (`d3Controls`: look, turn, wheel, Z to move forward). |
| `js/07-tabs.js` | Tabs and seed changes. |
| `js/08-saved-seeds.js` | Saved seeds and `seeds.txt` (reading, writing, format). |
| `js/09-librarian.js` | Villager tab, novice librarian (Xoroshiro generator, books, position search). |
| `js/09a-jobdata.js` | Trades of every villager profession (26.x data), made by `i18n/jobs.py`: don't edit by hand. |
| `js/09b-levels.js` | The profession choice (the whole Villager tab follows it), Novice rerolls for professions other than librarian (on the left and in the big table), enchantments, dyes, potions, stews, position search from the trades seen. |
| `i18n/` | Translations (`ui.py` for the site's text, `game.json` for the game's names) and `jobs.py` / `loot.py`, which make `js/09a-jobdata.js` and `js/06a-lootdata.js` from the game data. See `i18n/README.txt`. |
| `js/10-boot.js` | Start-up, saving on refresh, starting the workers: the search one and 1 to 3 for the maps (depending on the processor). |
| `worker.js` | The search engine (Web Worker): spiral tiles, seed testing for Find seeds (`runSeeds`, `checkSpot`), distance transform for biomes, score, Nether and End maps. |
| `icons.js` | The hand-drawn icons (`ICON_ART`) and loading of the game textures (`TEX_FOR`). |
| `wasm/wrap.c` | The C interface between cubiomes and JS, plus fossils, abandoned camps, mineshafts. |
| `wasm/cubiomes-basescout.patch` | cubiomes changes for 1.21.5 to 26.3. |
| `wasm/finder.wasm` | `wrap.c` + cubiomes, compiled. |
| `wasm/build-wasm.sh` | Recompiles `finder.wasm` (only if you touch `wrap.c` or the patch). |

**Recompiling the WebAssembly** (git and wasi-sdk 25 needed):

```
WASI_SDK=/path/to/wasi-sdk-25.0-x86_64-linux sh sources/wasm/build-wasm.sh
```

The script downloads cubiomes (commit `e61f905`, its latest version), applies the patch and compiles. The result is byte-for-byte identical to `finder.wasm`.

**Functions exported by the wasm**:

- world: `set_version(mc, ext)`, `set_seed`, `alloc`, `dealloc`, `spawn`, `colors`, `biome_name`;
- biomes and structures: `gen_rows`, `find_structs`, `find_strongholds`, `strongholds_rough` (spots before the biome shift, 1.19.3+), `strongholds_near` (only those near a point), `pin_scan` (Fixed spots: 48-bit structure seeds whose placement fits), `crack_low` / `crack_high` (Crack: the lower 20 bits, then the next 28), `find_raw` (placement only, no biome test, to sort seeds quickly), `gen_rows_relief(scale, x0, z0, w, h, y, out, hout)` (the same biomes as `gen_rows`, plus the approximate surface height of each cell and of one more cell all round, in one pass, for the Seed map's relief);
- Nether and End: `set_seed_dim`, `gen_rows_dim`, `find_structs_dim`, `end_height`, `end_city_ship`, `end_gateways`, `bastion_type`.

**Versions**: `set_version(mc, ext)` takes the cubiomes version (`MC_1_18` = 22, `MC_1_19_2` = 23, `MC_1_19` = 24, `MC_1_20` = 25, `MC_1_21_1` = 26, `MC_1_21_3` = 27, `MC_1_21_WD` = 28) and `ext` for changes after 1.21.4 (0 = 1.21.4, 1 = 1.21.5+, 2 = 1.21.9+, 3 = 26.2+, 4 = 26.3+). The table is `VERSIONS` in `js/01-core.js`.

**Structure IDs for `find_structs`**:

- cubiomes: Desert pyramid 1, Jungle temple 2, Swamp hut 3, Igloo 4, Village 5, Ocean ruins 6, Shipwreck 7, Monument 8, Mansion 9, Outpost 10, Ruined portal 11, Ruined portal Nether 12, Ancient city 13, Buried treasure 14, Mineshaft 15, Desert well 16, Geode 17, Fortress 18, Bastion 19, End city 20, End gateway 21, Trail ruins 23, Trial chambers 24;
- added by Base Scout: Fossil (near the surface) 40, Abandoned camp 41, Deep fossil 42.

**Added biomes**: Dappled Forest = 187, Sulfur Caves = 188.

**Bastion types** (`bastion_type`): 0 housing, 1 hoglin, 2 treasure, 3 bridge.

**Data used**: each version's game files (misode/mcmeta mirror, including villager trades: `trade_set`, `villager_trade`, `enchantment` and their tags in 26.x), language files (InventivetalentDev/minecraft-assets), villageroll.com test vectors.

### Version history

| Version | Added |
|---|---|
| v144 | **Get the mod** under the title: Base Scout Route on GitHub (Releases) and on Modrinth |
| v143 | The repo is renamed to BaseScout: the site is now at https://ddehaas78.github.io/BaseScout/ (old links stop working; an installed app has to be installed again) |
| v142 | Route › **Mod**: more stops carry the height to reach: strongholds (the floor of the stairs down), nether fortresses (the first bridge), bastions, ocean monuments (their middle, Y 50), End cities and End ships (from the End's ground). Not the structures the ground places (villages, temples…), nor mineshafts. An End ship needs to be added to the route again (from v142) to carry it |
| v141 | Route › **Mod**: ancient cities and trial chambers carry the height to reach (the floor of the structure's first piece), for the Base Scout Route mod 1.9.0, which then counts them as reached only within 10 blocks in height too |
| v140 | Seed map: cave biomes (Dripstone caves, Lush caves, Deep dark, Sulfur caves) in **Show on map › Biomes** (outlined where they are underground) and in **Nearest**; Show on map in 3 columns like the Spot finder; double chests (bastions, abandoned camps) shown as one large chest of 6 rows, like in the game |
| v139 | Spot finder: **Ground** (any, flat, very flat) keeps only spots whose ground around the base is flat. Seed map: **Find loot** in Picked point (the 5 nearest chests holding an item). End ships: the chests window showed another city's chests (the plan was built from the ship's chunk, not its city's). Translations checked: about 130 texts that stayed in English are translated (structure notes, chest windows, saved seeds, crack, Villager, messages), structure and mob names follow the game's own words (its explorer maps and advancements, e.g. "Ancienne cité", "Pyramide du désert", "Mundo superior"), the game names follow its current language files, and two English words with two meanings no longer share one translation ("Close": the close-matches count showed "Fermer") |
| v138 | Seed map: the relief is on by default (the mountain button turns it off, and the choice is kept) |
| v137 | Memory: the world generator's engines (one for searches, up to 3 for the maps, up to 4 more for Find seeds) no longer reserve 64 MB each at start: they start at about 2 MB and grow only when a job needs it (a map engine stays near 2 MB, the search one about 26 MB after a search), so a few hundred MB less on Windows, where reserved memory counts. Map tiles keep their picture as an ImageBitmap (not a canvas each) and their biomes on one byte per cell instead of four. Same results: map tiles, Spot finder and Nearest compared with v136 |
| v136 | Seed map: the relief now costs nearly nothing: the heights come out of the same pass as the biomes, which worked out the terrain depth anyway and threw it away (a map tile: 57 → 47 ms; 46 ms without relief). Same biomes, checked on 5.3 million cells (9 versions, 3 seeds, 4 zoom levels). wasm: `gen_rows_relief` replaces `approx_heights` |
| v135 | Seed map: **Relief** and **Slime chunks** are now buttons on the map, under XZ (a mountain and a slime, yellow when on), instead of tick boxes under Show on map |
| v134 | Seed map, lighter: the relief computes the height every other cell and fills in between (a map tile with relief: 95 → 57 ms; 38 ms without); the slime chunks' picture is only made again when the chunks on screen change (2.6 → 0.6 ms per frame while moving, nothing when still) |
| v133 | Seed map: **Slime chunks** and **Relief** under Show on map (Overworld): slime chunks in green when zoomed in, the land shaded by its approximate height. **Nearest** also gives the closest rare biomes (every biome in the Nether). wasm: new export `approx_heights` |
| v132 | Fonts kept with the site (no more Google Fonts). Item icons kept from the last visit: no more downloads (37 → 6 files at the second visit). The app opens at once, offers **Reload** when a new version is out, shows **Offline** without internet. Route: Nether coordinates for each Overworld stop. Seed map: **Nearest** in Picked point, **Save the map as a picture** |
| v131 | Seed map: the link button shows a chain link; **R** turns the route on or off (both maps); the + and − buttons and the route button say their key. Top of the page: on a phone, Install the app goes under the name instead of squeezing it |
| v130 | The site as an app: Install the app, works offline once opened (`sw.js`). Route: **Waypoints** copies it for Xaero's Minimap or JourneyMap; the Seed map's link carries the route. Materials: **Copy what's left** gives a Discord message. Seed map: arrows move, + and − zoom |
| v129 | 3D, faster: the faces between two full blocks are no longer built or drawn in the structures' 3D view (an ancient city: 302,000 → 107,000 faces, built in 1 s instead of 2.3 s). Materials 3D: a tick rebuilds only the 8-block chunks it changes (a big build: about 0.1 s instead of 0.5 s for most items; the renderer reads the blocks from two live views, solid and ghost). The game's files start loading when the pointer is on a 3D button, or while the warning is read. Closing the Materials 3D frees the pale copy of the textures (32 MB) |
| v128 | Route: a route too long for the chat is pasted in the window that `/route paste` opens (Base Scout Route 1.2.0) |
| v127 | Route: **Mod** copies the whole command for the Base Scout Route mod (1.1.0), short enough for the game's chat: open the chat, Ctrl+V, Enter. A route too long for it (about 16 stops) is copied as the long code, for `/route paste` alone |
| v126 | Seed map: a link button copies a link to the seed, version, dimension and place (opening it brings you there). Materials: most left to gather first, several schematics at once (their lists add up; Add a schematic adds to the open one; side by side in 3D). The page is lighter: the world generator is in `gen.js` and each language in `lang/` (only the one in use is loaded), both kept by the browser between versions. Phones: the tabs fit the screen, the Spot finder controls no longer cover the top. Route: **Mod** copies a code for the new **Base Scout Route** mod (Fabric 26.3, its own project) |
| v125 | Seed map: tiles still waiting when the map moved are no longer dropped (parts of the map could stay blurry until the next move); unused code removed |
| v124 | Materials 3D: "Whole build" button at the bottom left shows every block solid, as if all gathered (press again to go back); the button turns green while on |
| v123 | Materials: the item's icon on the left of the "how many do you have" window |
| v122 | Materials: enter what you have as stacks + blocks; a double-click no longer ticks and unticks the item; ticking an orange item clears its count |
| v121 | Materials: double-click an item to enter how many you already have; partly gathered items show in orange with what is left |
| v120 | Materials: darker background behind each item of the list, so the rows stand out |
| v119 | Materials: Revert goes back step by step (up to 50 changes), so Tick all then Untick all can both be undone |
| v118 | Materials: Tick all / Untick all now update the 3D view too; Close replaced by Revert (undoes the last change to the ticks, e.g. a Tick all by mistake); layer slider and "This layer only" removed from the 3D view; ticking an item is instant (only its row is redrawn, the 3D view follows right after) |
| v117 | Materials: a click anywhere on an item ticks it, also with the 3D view open; the "click an item to outline its blocks" option is gone |
| v116 | Materials 3D view: blocks not ticked yet are drawn like Litematica's ghost (see-through, light blue); ticking an item in the list makes its blocks solid |
| v115 | README written in English |
| v114 | Memory on reload: it went up by about 15 MB at each F5 (Chrome kept a decoded copy of the texture image); the image is now decoded by the site (ImageBitmap) and freed when leaving the page, icons are drawn on 3 reused canvases instead of thousands, and 3D views and workers are stopped when leaving the page. Tested: stable over 15 reloads. 3D: right-click always turns around the middle of the build, without a jump |
| v113 | 3D: right-click turns around the point looked at instead of re-centring on the middle (no more jump after moving with Z); Materials: the 3D view button goes on the left under Tick all and the others, on its own full line; the view stays above the list |
| v112 | Memory: icons no longer copy the whole texture atlas for each tint (23 copies of 17 MB), only the small texture used; the 3D view reuses the atlas and models already loaded for the icons, at 2048 × 4096 instead of a 4096 square; a closed 3D view gives back its graphics memory at once. Measured with every block in the game: about 1.5 GB → 1.05 GB for the whole browser |
| v111 | Materials: **3D view** button, the schematic in 3D with the game's real models, layer by layer ("This layer only"), and clicking an item in the list outlines its blocks (with their count on the layer); the file is kept in the browser so the 3D view works after a reload. The schematic readers now keep each block's position. Icons for copper chests (every oxidation, waxed or not) and copper golem statues. The 3D camera controls are shared with the structures' view (`d3Controls`), with **Z** (W on QWERTY: the key's position counts) or the up arrow to move forward where you're looking, in both views. Flat icons tinted like in the game (vines, grass, ferns, lily pad…). Tested with a schematic of every block in the game (1,284): every icon shows except the dragon head; chests, shulker boxes, heads, banners, beds, decorated pots, conduits and golem statues now have a 3D model (`miSpecial`, shared between icons and 3D); candle cake counted as cake + candle |
| v110 | Materials: each block is drawn in 3D like the game's inventory (stairs, slabs, fences, doors, beds, chests, shulker boxes, tinted grass and leaves, glass…), from the real 26.3 models and textures (`js/13b-maticons.js`, downloaded once from misode/mcmeta); flat items keep their game image. Fixed: with a list already kept, the tab crashed on start-up and every schematic gave "could not be read" (the icon and name files now load before the list's: `13a-matnames.js`, `13b-maticons.js`) |
| v109 | New **Materials** tab next to Villager: drop a schematic (.litematic, .schem, .nbt, old .schematic) to get the list of everything you need to gather (doors, beds, double slabs, wall torches, crops… counted as items), with tick boxes, progress, search and copying what's missing; names of every block and item in the 8 languages; big icons (48 px) |
| v108 | Map: the 16 × 16 block detail level stays active up to 20,000 blocks on screen (before: 8,600), and the 64 × 64 one up to 60,000 (before: 34,500) |
| v107 | Clean-up: never-used code removed (6 constants), a dead CSS rule, and 68 translations of texts that no longer exist |
| v106 | Coral reef: only the parts of warm ocean where the game really grows coral (same calculation as the game: a fixed noise, the same in every world, above 0 in the chunk) |
| v105 | Ground textures when zoomed removed (maximum zoom back to before); "Coral reef" button in Show on map > Biomes: outlines in red the warm oceans where coral grows |
| v104 | Seed map route: "Done" button next to "Best order" to mark all its structures as done (again to undo); closer zoom (up to 32 pixels per block) and, up close, each block drawn with its biome's ground texture (grass in the biome's colour, sand, snow, water…); biome outline in red, visible even when zoomed far out |
| v103 | 3D view: left and right click swapped (left: look around in place; right: turn around the structure's centre) |
| v102 | 3D view: bigger container numbers (easier to click to see their contents) |
| v101 | 3D view: you can turn your head even when the mouse is on a container number (a click without moving still picks the container); fix: picking a container from the 3D view no longer worked |
| v100 | Filter at the bottom right of the plans: tick boxes per container kind (chest, barrel, pot, dispenser, secret chest…) with their count, to hide the ones you don't want to see (tabs, plan and 3D); right column arranged from the bottom up: the filter at the very bottom, the container's contents just above, the list of containers at the top; container list 3 per row, centred, short names (Disp., Secret, Ship) |
| v99 | The warning before the 3D view is a window in the site's colours (OK / Cancel buttons) instead of the browser's grey box |
| v98 | 3D view: the wheel moves forward more slowly; the message says the game files are loaded into the browser, nothing is saved in your folders |
| v97 | Bigger plans window (almost the whole screen); 3D view: only left-click (turn around the centre), right-click (look around in place) and wheel (move forward / back) |
| v96 | Checking chests in 3D against the plan: outpost (exact chest place in the assembled tower) and ruined portal (exact chest place from the portal file, instead of the middle) fixed; holding left-click turns around the middle of the structure; 3D view as simple rooms for strongholds, mineshafts, fortresses and jungle temples |
| v95 | 3D view: wheel to move forward or back (without stopping at the centre), hold right-click to look around without moving, chest numbers visible through blocks (x-ray), click a number to see that chest on the right |
| v94 | 3D view: the "No ceilings" box and the slider work (the plan no longer catches the 3D view's clicks); hold left-click to turn, hold right-click and drag to zoom, Shift + left-click to move |
| v93 | 3D view: ceilings and roofs removed (tick box), you only turn while holding left-click, you move while holding right-click; Go to: a red dot stays on the typed coordinates, separate from the point picked with the mouse |
| v92 | "3D" button in the plans: the structure in 3D (misode's deepslate library, game files loaded on the first click, with a warning message), mouse rotation, zoom, slider to cut above a height, chosen chest outlined; real oxidised copper chest texture on camps with a secret chest |
| v91 | Block-by-block drawing also for igloos, shipwrecks, ruined portals, end cities and outposts (whole outpost: tower, tents, cages); strongholds, mineshafts, fortresses, jungle temples and treasures in textures with walls; copper chests counted as containers (camps' secret chest: chest seeds fixed); small copper chest on the icon of camps with a secret chest |
| v90 | Structure plans drawn block by block with the game's textures (trial chambers, villages, bastions, ancient cities, camps): top view like a plan, roofs and ceilings removed, darker walls; villages and camps placed on grass, sand or snow |
| v87 | Icons coloured like in the game: leather armour, grass and ferns, potions, tipped arrows |
| v86 | Chest plans for villages (5 types, chosen by biome like the game) and trial chambers (chests, barrels, pots, dispensers, reward chests); 9-slot dispensers and 1-slot pots; village, trial chambers, ocean ruins and mansion loot tables added |
| v85 | Contribution templates: `CONTRIBUTING.md` (how to open an issue and suggest a change), Bug and Idea issue templates, pull request template (`.github` folder) |
| v84 | Seed map: "Show on map" has two tabs, Structures and Biomes; clicking a biome outlines it in yellow everywhere on the map (several at once possible, choice kept) |
| v83 | Go to: in the End, the "These are … coordinates" box is hidden but keeps its place, so the panel no longer moves when changing dimension |
| v82 | Structure icons: the real textures are kept in the browser, so on reload they show at once (no more flash of the hand-drawn icons) |
| v81 | "✓ Done" button the same height as "Done" (and "Chests") |
| v80 | Seed map: the left panel has the same width as in the Spot finder, the map starts at the same place (no more shift when switching tabs); the bar above the panels has the same fixed height in both tabs |
| v79 | Seed map: the Overworld / Nether / End buttons are above the map, in the same bar as the Spot finder's "Dimension" |
| v78 | First visit: the site opens on the Seed map (afterwards, it reopens the last tab used); "Switching between Overworld and Nether…" sentence removed under the dimensions |
| v77 | Picked point: small "Done" button next to "Chests" (for any structure); the explanation sentences under the structures are removed |
| v76 | Picked point: coordinates shown like on the map bar (white Overworld, red Nether); a click on a pair copies it; Overworld / Nether, "Find spots here" and "Mark as done" buttons removed from Picked point (right-click and double-click keep "Mark as done") |
| v75 | Done structures, also for those without chests: "Mark as done" button in Picked point (Seed map) for any structure, and double-clicking a structure without chests opens the small "Mark as done" menu (like right-click); "Hide done" is now under the structure list; "Hide done" also hides the X / Z coordinates of done structures |
| v74 | Camps: "No plan for this structure" on high camps fixed: the biome was read at Y 64, underground under a hill (dripstone caves); it is now read above the ground, where it's the surface biome (checked: the 512 camps around 0, 0 open). Messages ("No plan for this structure", "Seed saved"…) have the style of the game's notifications: top right, dark pixel frame, an icon (red barrier for what doesn't work, a book otherwise), sliding in |
| v73 | Done structures: "Mark as done" button in the chests window (next to the ×) and right-click on a map icon (Seed map and Spot finder); a done structure has its icon darkened with a green tick; "Hide done" under "Show on map" hides them, with the number of done structures; kept per seed in the browser (`js/06e-done.js`) |
| v72 | Chests: "Best" line removed under the chest (the details are in each item's tooltip) |
| v71 | Tiled maps: the map loads in 128 × 128 cell squares, requested from 60 ms after a zoom or a move, from the centre of the screen outwards, with up to 3 engines in parallel depending on the processor; squares no longer wanted are dropped before being computed, ones already seen stay in memory (instant return); a coarse pass first when nothing is shown yet. The centre gets sharp about 3 times faster |
| v70 | Villager: "Next level-ups" section removed (too random on a server, where other players also level up villagers); the rolls table takes the full width |
| v69 | New engine `js/06d-jigsaw.js`: puts "jigsaw" structures together piece by piece like the game (JigsawPlacement, same random numbers, same order). **Bastions**: every chest of each type (treasure, housing, stables, bridge), with their Y height. **Ancient cities**: plan and every chest (double-click). **Abandoned camps**: real tent and camp model (the old calculation skipped a roll and often got the camp wrong), chests at their exact X and Z, exact biome asked from the biome engine in the middle of the tent (the map was too coarse: a forest camp taken for a birch forest one), camp maps with their name ("Birch Forest Camp Map"…) and without the one for the chest's biome; secret chest mark on the map computed the same way. Checked in game on a camp (X 688 Z -2000). Loot tables redone from the 26.3 files (before: a 26.4 pre-release, with a disc in igloos and a block in ancient cities that don't exist in 26.3); bastion treasure and stables tables added |
| v68 | Plans window without a scrollbar: the plan takes the remaining space, the chest keeps its size, slots shrink on small screens, the plan follows the window size; in chests, blocks are drawn in 3D like the game's inventory (straw bed, TNT, pumpkin, gold blocks…) and recent items (copper, spears, explorer maps, nautilus armour, cushion) have their real icon (`js/06a2-looticons.js`, made by `i18n/loot_icons.py` from the 26.3 models) |
| v67 | Tooltips after 0.33 s instead of 1 s; in chests, hovering an item immediately shows a game-style tooltip: name (light blue if enchanted, yellow if rare), enchantments, the potion's or suspicious stew's effect, the goat horn's sound, count; for explorer maps, the structure it leads to and its likely coordinates (the nearest among those loaded on the maps) |
| v66 | Abandoned camp: the plan says which tent (1 to 10, depending on the biome) and which camp (1 to 49) it uses and what each contains (chests, barrels, secret chest); the secret chest has its own name in the tabs; on the map, a small chest on the icon marks camps that have a secret chest |
| v65 | Abandoned camp: the plan opens (the map's biome name is now recognised, also for shipwrecks and ruined portals); igloos with a basement (zombie villager and golden apple in the chest) have a small golden apple on their icon |
| v64 | Plan and chests also for jungle temple, igloo, shipwreck, ruined portal, Nether fortress and abandoned camp (loot tables and seeds after xpple/cubiomes, checked against its test data for the jungle temple and the camp, fortress pieces identical to cubiomes) |
| v63 | Bastions are named by their type first ("Treasure (bastion)", "Hoglin stables (bastion)"…); leaving the mouse a moment on a button or chip shows its full name in a game-style tooltip |
| v62 | Plan and chests for buried treasure, pillager outpost, bastion (starting part), end city, stronghold and mineshaft: plan of the pieces from above, each chest (or minecart) numbered with its contents; double-click also works on the Spot finder map |
| v61 | Tabs in the order Seed map, Spot finder, Villager; "Find a base" is now called **Spot finder**, and the Picked point button **Find spots here** |
| v60 | Seed map: plan and chests of desert temples (double-click or "Chests" button, except in route mode): plan from above, 4 chests, each chest's exact contents laid out as in the game, from Java 1.21.6 |
| v59 | Optimisation: maps have their own engine (a map no longer pauses the search, search 30 to 50% faster), biomes computed only at candidate spots when only structures are searched, map redrawn once per frame, text and translations no longer rewritten when unchanged, translations kept in memory, icon backgrounds drawn once per size |
| v58 | "Base on land" box removed: in the Overworld the base is always on dry land |
| v57 | Seed map and Find a base map: route (square under XZ): click structures to link them, numbers, each leg's length, list of coordinates, total, Best order (shortest path), Copy, Clear (`js/06b-route.js`) |
| v56 | Villager, clearer "Next level-ups": big card "what the next villager will get" with its buttons (+1, Undo, I don't know where I am) and what the last one got, tip to skip a row, "Level-ups already done in this world", wanted books "in N level-ups · N−1 others before", Order column (Next, 2nd, 3rd…) instead of # / In |
| v55 | README updated (Villager tab, what's kept, files), `seeds.txt` example without a real seed; `.gitignore` completed (language files, `__pycache__`, system files) and `.gitattributes` (LF line endings) |
| v54 | The whole Villager tab follows the chosen profession (top left): on the left and in the big table, that profession's Novice rerolls ("I rerolled", "Find my position"); on the right, its Apprentice to Master levels |
| v53 | The "Librarian" tab is now called "Villager" |
| v52 | Every profession in "Next level-ups", from most to least used (Librarian, Farmer, Cleric, Armorer, Toolsmith, Weaponsmith, Fletcher, Cartographer, Fisherman, Mason, Shepherd, Butcher, Leatherworker), Novice to Master levels; armour and tool enchantments, leather colours, tipped arrows, stews; villager type for the Cartographer and the Fisherman. Only the Librarian is checked in game |
| v51 | "Remove" button placed above the help sentence (This seed and Around a point) |
| v50 | Librarian: "Next level-ups" panel right of the table: Apprentice, Journeyman, Expert (one list per level, shared by everyone, drawn from the seed); next level's number, "A librarian leveled up" button, position search from the trades seen; Master: its 2 fixed trades (`js/09b-levels.js`) |
| v49 | Librarian: "New world" option removed (with no saved roll number, the table starts at roll 0) |
| v48 | Tick boxes and choices as square inventory-style boxes (pixel tick, filled square); no more small arrows in number fields, - / + buttons for the roll number; "Remove" button to take out an item clicked in the rings (clicking an item in the list removes it too) |
| v47 | "Start from", X, Z and "Base on land" on a single line; "Custom" option; the save field just says "Name"; drop-down list rows without rounded corners |
| v46 | Librarian: Roll, Rerolls, book, price (emerald + number), other columns; "Books on the left" on by default; the 3 options as site buttons. Every drop-down list drawn by the site (`js/12-mcselect.js`), in every browser; square grey scrollbars |
| v45 | Find seeds: two tabs, "Fixed spots" and "Around a point" (the rings come back to look for seeds with nearby structures and biomes). Choice of the number of cores (4 by default). Start from / X / Z / Base on land moved into the rings panel: the top bar no longer moves between modes |
| v44 | Site language (next to the title): English, French, Spanish, German, Italian, Portuguese, Polish, Dutch; game names taken from the official language files (`js/11-i18n.js`, sources in `i18n/`). Search no longer moves when changing mode or dimension. Librarian: "Books on the left", emeralds only next to books, drop-down lists in the site's style |
| v43 | Coordinate boxes empty at first (no more 0 to delete); clicking a chip then a ring / the box works on every device (help text updated); Librarian: paper / bookshelf / enchanted book choice with the real images, emerald next to each price |
| v42 | Link to Chunkbase removed (Seed map); "Add things" palette dark and in 3 columns; active button clearly visible |
| v41 | Minecraft style (`theme-mc.css`): real game textures loaded online (map on parchment, panels framed by a crafting table, dark oak plank buttons, inventory slots, item tooltips for results, dirt background), Monocraft font (OFL licence), "Not an official Minecraft product" notice |
| v40 | **Crack the exact seed** (SeedCrackerX method: lower 20 bits, the next 28, then the upper 16 through biomes); biome spots; within "same chunk"; readable Found ("1 · 1 in 117 M") and "Next seed" instead of Time left |
| v39 | Fixed spots: the biome list becomes a box where you drag one or more biomes (the structure must be in one of them) |
| v38 | Find seeds: drag a biome onto a fixed spot; Seeds found takes three quarters of the column (12 seeds shown), Starred lower down |
| v37 | Find seeds without rings (Fixed spots only); each fixed spot can ask for a biome (surface, or cave under the structure) |
| v36 | **Fixed spots** in Find seeds: structures at exact coordinates (± 16 to 250 blocks). Two-step search like SeedCrackerX (lower 48 bits for placement, then upper 16 bits for biomes): hundreds of times faster for these searches. Strongholds: only the one near the point is shifted to its biome (3× faster) |
| v35 | Shorter Find seeds status bar ("1 in …" under Found); if it doesn't fit next to the settings, it moves to its own line instead of splitting in two |
| v34 | Find seeds with a stronghold about 9× faster: strongholds' rough spots (before the shift to a good biome, 112 blocks at most) are tested first (1.19.3+), wasm export `strongholds_rough` |
| v33 | Find seeds: estimated time left in the status bar |
| v32 | "More biomes" and "Cave biomes": 27 more biomes (cave biomes are searched underground, at 4 depths: 16, −8, −32 and −56) (separate variants: sunflower plains, grove, jagged / frozen / stony peaks, stony shore, cold and deep oceans…) |
| v31 | Much faster seed change (about 0.2 s instead of 1.5 to 3 s): a coarse map shows first, and only the stronghold rings touching the area are computed |
| v30 | Find seeds: look for seeds that have what you want around spawn, 0,0 or a point (several cores, Starred, Copy / Use). Biome on the left of the Cursor bar |
| v29 | Bars `X, Z : … \| …` (Overworld in white, Nether in red), interface at 80%, Fade button removed |
| v28 | Seed map: Go to and Picked point at the top, bottom bars always visible. Find a base: compact results, no buttons, narrower column |
| v27 | The site is called `index.html` (ready for GitHub Pages), `.gitignore` for `seeds.txt` |
| v26 | Sources split by function in `sources/`, compressed wasm (file half the size), unused code removed |
| v25 | Red Start dot, X / Z always visible, 200 results, coloured frames, everything kept on refresh, ring sizes on one line |
| v24 | Real game textures for the icons |
| v23 | Librarian tab |
| v22 | Version choice (1.18 to 26.3), Dappled Forest, Sulfur Caves, small structures, fossils, abandoned camps, stronghold fix |
| v21 | Tabs next to the title, status bar in boxes |
| v20 | Fixes: Nether rings lost in `seeds.txt`, small biome patches missed, "Find a base here" in the Nether, more results |
| v19 | The page fits the window |
| v18 | Fixed-position numbers in the bars |
| v17 | Biome size |
| v16 | Results sorted from the starting point |
| v15 | Bars, Fade, XZ and zoom on the Find a base map |
| v14 | Search in the Nether |
| v13 | Picked and mouse bars (Seed map) |
| v12 | X/Z coordinates on the map |
| v11 | Bastion types |
| v10 | More visible structures, Fade |
| v9 | End gateways, including the outer islands' |
| v8 | End ships (elytra) |
| v7 | Nether and End maps |
| v6 | `seeds.txt` read and written directly |
| v5 | Seed map tab and Saved seeds |
| v1–4 | Ring search, exact and close results, icons, the same structure several times, sorting by distance, Nether coordinates |
