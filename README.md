# 🌺 Ohana Arcade

A little collection of *Lilo & Stitch* inspired browser games, each built as a single HTML file so
they run beautifully in Safari on **iPhone and iPad** (with big on-screen touch buttons) as well as
on any desktop browser. All graphics are drawn in code (original, "inspired-by" characters — no
copyrighted assets), and all sounds are generated with WebAudio, so there is nothing to download.

**`index.html` is the home page** — it lists every game in alphabetical order. To add a new game,
drop a new `.html` file in the folder and add one entry to the `GAMES` array in `index.html`.

## 🕹 The games

| Game | File | What it is |
|---|---|---|
| **Goals** | `v1/goals.html` | Beach stadium penalty shootout: drag from the ball to aim and shoot, curve it around the defensive wall, and score past the diving keeper across 12 rising-difficulty levels |
| **Heroes of Earth** | `heroes-of-earth/index.html` | Ground-up modular HOMM2-inspired strategy RPG starring the *Lilo & Stitch* cast: 4 factions, 16 heroes, 24+24 creatures, animated interactive Town Panoramas, Garrison/Split/Upgrade/Tavern/Marketplace, true `11×9` hex tactical combat with sieges & 20 spells, smart AI, 2-player hot-seat, save slots, obelisk/crown hunt, and a 6-mission Story Campaign |
| **Jazz Jackrabbit** | `jazz-jackrabbit/index.html` | Ground-up modular platform shooter: 3 playable rabbits (Jazz ear-glide/uppercut, Spaz double-jump/karate dash, Lori high-jump/spin-kick), 6 switchable weapons (incl. Freezer ice-blocks & Seeker missiles), slopes/conveyors/ice/springs/secret walls, Sugar Rush & 3 shields, 6 handcrafted worlds & bosses, 1P Adventure / 2P Co-Op / 2P Gem Rush modes, and chiptune soundtrack |
| **Ohana Karts** | `ohana-karts/index.html` | Ground-up modular Mario-Kart-style pseudo-3D racer: 6 drivers, 2 cups × 6 looping tracks (incl. Rainbow Ohana), momentum steering, 3-tier Drift Mini-Turbo, coins, moving obstacles, slipstream drafting, 7 power-ups, 1P Grand Prix & 2P Split-Screen |
| **Ohana Sumo** | `v1/ohana-sumo.html` | Beach sumo duel: Stitch vs Experiment 625, push your opponent out of the shrinking ring, best of 3 rounds |
| **Snake Battle** | `snake-battle/index.html` | Ground-up modular neon multi-snake arena: 6 skins, 4 animated biomes, 4 power-ups (Magnet, Plasma Shield, Turbo, 2× Points), Feast Combos, Mecha-Viper Boss Hunt & 2P Split-Screen |
| **SpaceShip Racers** | `spaceship-racers/index.html` | Ground-up modular synthwave pseudo-3D starfighter racer: 4 pilots, 5 cosmic circuits, Warp Rings, Shield Recharge pads, 360° Barrel Roll shot deflection, Plasma Lasers, Leroy boss chase & 2P Split-Screen |
| **Super Batter** | `v1/super-batter.html` | Timing-based batting game: play Experiment 608, swing at the right moment to smash back balls from a pitching machine, across 12 levels |
| **Super Cooking** | `v1/super-cooking.html` | Cook with Capy: mix, boil and fry 6 recipes for the Ohana, one step at a time |
| **Super Jumper** | `super-jumper/index.html` | Ground-up modular 12-world platform adventure: play Stitch, Lilo, or 2P Co-Op across 12 parallax biomes with 6 Ohana friend powers, Plasma Pistol, Rideable Galactic Spacecraft, 3 Act Bosses & Golden Medal Ceremony |
| **Super Rings** | `v1/super-rings.html` | 20-level behind-the-ball 3D platformer: roll and jump a ball across floating platforms, through rings and over checkpoints, unlock ball skins |
| **Super Roll** | `v1/super-roll.html` | 20-level rolling-ball platformer: steer Stitch-the-ball with your finger, jump through the rings, reach the goal |
| **Shopping with Coco** | `v1/shopping-with-coco.html` | Isometric 2.5D supermarket shopping adventure (Lidl & Kaufland quest): push your cart down aisles of 3D shelves, grab products into the cart, scan items at the checkout across 10 progressive levels |
| **Shopping with Coco 3D** | `shopping-with-coco-3d/index.html` | Ground-up modular behind-the-cart 3D hypermarket quest: play Bunicul, Coco, or Stitch across 10 branching Lidl & Kaufland levels with Golden Promo deals, streaks, barcode laser checkout & 3-star progress |
| **Whack Hämsterviel** | `v1/whack-hamsterviel.html` | Whack-a-mole: bonk Hämsterviel with your finger, spare the friends, beat the clock |

---

# 🌍 Heroes of Earth

A ground-up, modular **Heroes of Might and Magic II**-inspired turn-based strategy RPG starring
original Canvas-drawn characters inspired by *Lilo & Stitch*. Zero build step (native ES modules)
and fully bilingual (EN/RO).

- **4 Factions, 16 Heroes & 24+24 Creatures**: *Ohana Haven*, *Jumba's Experiments*, *Galactic Federation*, and *Hämsterviel's Empire*, each with 6 unit tiers plus upgraded forms.
- **Adventure & Castle Management**: 4 skirmish maps (`28×28` to `48×48`), 6 resources, two-tap A* pathing, permanent fog of war with live line-of-sight, interactive faction Town Panoramas, 26 buildings, Garrison swap/split/merge/upgrade/disband, Tavern hiring (up to 6 heroes), Marketplace trading, Mage Guild, Obelisks & buried *Aloha Crown* digging, and Hero-to-Hero Trade.
- **True `11×9` Hex Combat & Sieges**: Initiative queue with Wait/Defend, creature traits, 20 spells (19 combat + `townPortal`), Castle siege walls/gate/moat/turrets/catapult, Flee/Surrender, and tactical Auto-Battle.
- **3 Game Modes + Saves**: **Skirmish vs AI** (non-cheating utility-scored AI), **2-Player Hot-Seat** (with Pass-the-Device curtain), and the **6-Mission Story Campaign** (*The Battle for Earth*) with pre-mission bonus picker, hero carry-over, and animated Victory/Defeat ceremonies. Auto-save + 3 manual save slots in `localStorage`.

---

# 🏎 Ohana Karts

Pick **Lilo or Stitch** — the other becomes your rival — and race along a two-lane road. Auto-
accelerate; your only job is **switching lanes** to dodge trouble.

### Five tracks, one picker

Before the race, pick from **five tracks** on the track-select screen: 🏖 **Beach**, 🏝 **Island**,
🏠 **House**, 🪐 **Planet** and 🌌 **Space**. Each track **reskins the hazards and scenery** to fit
its theme (e.g. Hämsterviel's roadblock and Reuben's sandwiches look and behave a little
differently from track to track), and the rival's look changes too:

- On most tracks your rival is **Mertle** (or Leroy, depending on the pair racing), taunting you
  with a **speech-bubble** when she pulls ahead.
- Finish **Track 5 (Space)** and a **medal ceremony** plays for the winner.

### Hazards

- 🦈 **Gantu** guards a lane and **fires plasma bolts** down the road (bolt or crash = kart damage).
- 🐹 **Hämsterviel** putters along as a rolling roadblock — stuck behind him you crawl at his pace.
- 🥪 **Reuben (625)** lobs sandwiches onto the road from his beach mat — drive into one and it's a
  sticky slowdown.
- ⚡ **Boost pads** give a burst of speed; the kart has **3 hearts**, and losing them all means a
  costly pit-repair stop while the race runs on.
- 💗 **Comeback heart** — if you fall behind, a heart pickup appears to help you catch back up.

### The rival

The rival AI is **hazard-aware**: it dodges roadblocks and bolts too, so races stay close, and it
**taunts** you with a speech bubble on the lead change.

Best time is saved **per character, per track**, on the device. Controls: **⬆⬇ buttons** (or tap
the top/bottom half of the road), keyboard **↑ ↓** or `W`/`S`; on the picker `1` = Stitch,
`2` = Lilo.

---

# 🤼 Ohana Sumo

**Stitch** takes on **Experiment 625 (Reuben)** in a beach sumo ring. Push each other out of the
ring to win a round — best **2 out of 3** rounds takes the match.

- Each round has a **45-second timer**; when it runs out the **ring starts shrinking**, forcing a
  faster finish.
- Hold the charge button to **wind up a dash** — the longer you hold, the harder the shove, but a
  whiffed dash leaves you briefly staggered.
- Controls: **on-screen joystick** (touch) or `WASD` / arrow keys to move; hold `Space` or
  `Shift` (or double-tap-and-hold the joystick) to charge a dash. On the picker `1` = Stitch,
  `2` = Reuben.

---

# 🔨 Whack Hämsterviel

A classic whack-a-mole. **Hämsterviel** keeps popping out of burrows on the beach — **tap him on
the head** to bonk him for points (chain hits for a combo bonus). But friends pop up too — hit
**Stitch, Lilo or Angel** by mistake and you lose points *and* time. The game speeds up as the
**45-second** clock runs down. Best score is saved on the device. Just tap — no other controls.

- ✨ **Golden Hämsterviel** — a rare golden pop-up worth **3× points**.
- ❄️ **Freeze flower** — bonk it to **pause the clock for 3 seconds**.
- 🔥 **Combo streaks** — hit Hämsterviel 5 or 10 times in a row without missing for a bonus.
- 👨‍👩‍👧 **Ohana bonus** — spare all the friends down to **zero misses** and earn an extra bonus at
  the end.

---

# 🚀 SpaceShip Racers

Pick **Lilo or Stitch** and race through **five themed tracks** in a pseudo-3D spaceship racer
inspired by classic arcade racers. Steer left and right to follow the curves — go off-road and
you'll slow to a crawl.

- **Level 1 – Beach Cruise**: gentle curves, dodge Hämsterviel and Reuben's sandwiches.
- **Level 2 – Mountain Pass**: tighter turns, Gantu guards the road and shoots plasma bolts. Hills
  add rolling elevation changes along the way.
- **Level 3 – Space Launch**: neon road among the stars. **Laser gun** pickups let you shoot
  obstacles — and now **enemy bolts too** — and **Leroy** appears in a red spaceship behind you,
  firing bolts you must dodge.
- **Level 4 – Alien Planet**: crystal spires, two moons, sharper curves, Leroy fires faster.
- **Level 5 – Final Championship**: nebula sky, golden road, everything at maximum difficulty,
  with **close, final-sprint finishes**. Win 1st place to become **Champion!**

Leroy now **telegraphs** his shots before firing, and if you shoot down **2 of his bolts** he
**retreats** for a moment before pressing the attack again.

Beat each track in **1st place** to unlock the next. Best time per level per character is saved.

Controls: **◀ ▶ buttons** or ← → / `A` / `D` to steer; **✦ button** or `F` / `X` to fire the
laser (levels 3–5, after picking up the green gun). Tap left/right half of the screen as a
shortcut.

---

# ⚾ Super Batter

You are **Experiment 608**, a fuzzy orange-and-red experiment with big koala ears, standing at
the plate with a bat. A cartoon **pitching machine** on the right launches balls toward you along
a gentle arc — **tap anywhere on the screen** (or press `Space` / `↑`) at the right moment to
**swing** and smash the ball back for points.

- **Timing is everything**: swing while the ball is in the hit zone in front of 608 for a normal
  **HIT**; catch it dead-center for a **HOME RUN!** — bigger points, a particle burst and a
  screen-shake. The hit window is kept generous and kid-friendly throughout.
- **Missed balls** (ones that reach 608 without a swing connecting) cost one of **3 hearts**; lose
  them all and the level ends with a friendly "Încearcă din nou!" retry screen — no going back
  several levels, just try the same one again.
- Each level has a **hit target** (shown as `hits/target` in the HUD) — reach it to clear the
  level and earn **1-3 stars** based on how clean your run was.
- **12 levels**, rising difficulty: slow single pitches at first, then faster balls, quicker
  succession, curveballs and floaters from the middle levels, and **golden bonus balls** (worth
  3× points, sparkling) from level 10 onward. The scenery rotates through four arcade lands —
  Hawaii beach, green hills, an alien planet and a sunset arcade — as you progress.
- Levels unlock **sequentially** as you clear them; the level-select grid shows 🔒 for locked
  levels and your best star rating for cleared ones.

Progress is saved in `localStorage`: `superBatterUnlocked` (how many levels are open) and
`superBatterStars0` through `superBatterStars11` (best stars per level).

---

# 🍳 Super Cooking

**Capy the capybara** is the chef in a sunny Hawaiian kitchen. A family member drops by with a speech-bubble
order — pick the recipe card and cook it, step by step. There is no shopping and no fail state:
every ingredient you need is already waiting on the counter.

### The flow

1. **Pick a recipe** from 6 cards, unlocked one at a time (finishing a recipe unlocks the next).
   Each card shows the best star rating earned so far; locked cards show 🔒.
2. The **customer** (rotating through **Lilo, Pleakley, Jumba and Nani**) orders the dish in a
   speech bubble.
3. The recipe plays as a **sequence of steps**, one at a time, shown in a big banner:
   - **Ingredient steps** — tap the correct ingredient among several on the counter to drop it
     into the bowl/pot/pan (or stack it on the plate for the sandwich). A wrong tap just wobbles
     with a soft buzz — no penalty beyond a small precision dip.
   - **Action steps** — one of three minigames:
     - 🥣 **AMESTECI / MIX** — drag in a circle around the bowl (or hold `Space`) to fill the mix
       meter; the spoon spins and the ingredients swirl.
     - 🍲 **FIERBI / BOIL** — tap when the moving needle sits in the green zone on the gauge; miss
       badly and the pot boils over (funny, not punishing) — retry once with a wider zone.
     - 🍳 **PRĂJEȘTI / FRY** — the food browns from raw to golden to burnt over ~6 seconds; tap to
       flip at golden, twice per step (both sides). Burn it and retry that side once, slower.
4. Each step earns a **precision score (0-100)**; the recipe's average becomes **1-3 stars**
   (≥85 = 3⭐, ≥60 = 2⭐, else 1⭐, always generous). The customer reacts — jumping with hearts on a
   3⭐ result. Finishing recipe 6 shows an Ohana feast celebration, and earning 3⭐ on *all six*
   recipes unlocks a golden **MASTER CHEF** screen.

### The six recipes (progressive difficulty)

1. **Suc de ananas / Pineapple Juice** — 2 ingredients + MIX
2. **Clătite hawaiiene / Hawaiian Pancakes** — 3 ingredients + MIX + FRY
3. **Sandvișul lui Reuben / Reuben's Sandwich** — 4 ingredients (stacked on the plate!) + FRY
4. **Supă de legume / Veggie Soup** — 4 ingredients + MIX + BOIL
5. **Spaghete / Spaghetti** — 4 ingredients + BOIL + MIX (sauce)
6. **Festinul Ohana / Ohana Feast** — 5 ingredients + MIX + BOIL + FRY (all three!)

Controls: tap/click everywhere (ingredients, gauge, flip); drag in a circle for MIX, or hold
`Space` as a keyboard alternative for MIX, BOIL and FRY taps.

Progress is saved in `localStorage`: `superCookingUnlocked` (how many recipes are open) and
`superCookingStars0` through `superCookingStars5` (best stars per recipe).

---

# 🎯 Super Rings

A **behind-the-ball** pseudo-3D **3D platformer** across **20 levels** — the camera sits behind and
above your ball as you roll and jump it across floating platforms, hop through airborne rings, and
roll over turquoise checkpoint squares. There's no auto-scroll: the ball only moves when you do.

### Controls

- **Touch (primary)**: drag your finger — **left/right** rolls the ball sideways, **up/down**
  drives it forward/back in depth (drag up = forward, into the screen). A big **⬆ jump button**
  (bottom-right) makes the ball hop.
- **Keyboard**: ← → / `A` `D` to move sideways, ↑ / `W` forward and ↓ / `S` back, `Space` to jump.
- The ball rolls with momentum and eases toward your input; jumping has coyote-time and a jump
  buffer so timing is forgiving for younger players.

### The core loop

- **Platforms** float in space with **gaps** between them — roll and jump across. Miss a jump and
  fall into a gap: you lose one of **3 hearts** and respawn at the **last checkpoint** (turquoise
  square) you rolled over; hearts refill if they hit zero, so it's never a hard game over.
- **Rings** float in the air, often bridging a gap — jump **through** one for a sparkle burst, a
  chime, and it lights up green. Rings are a bonus/skill target, not fatal to miss.
- **Checkpoints** are flat turquoise squares sitting on platform tops; rolling over one (while
  grounded) lights it up and becomes the new respawn point.
- Reach the big glowing **goal portal** at the end of the platform path to clear the level.
- From level 8, some platforms **move** back and forth; gaps widen, platforms shrink, and heights
  vary more as levels progress, while the backdrop rotates through four themes — space, sky, neon
  and sunset — staying beatable throughout.

### Level select, progression & ball skins

20 levels unlock **one at a time** as you clear them, shown on a level-select grid (🔒 for locked
levels, up to 3 stars per cleared level based on how many rings you kept clean). A **skin picker**
(reachable from the level-select screen) offers **8 ball skins** — Classic, Beach Ball, Soccer,
Watermelon, Planet, Galaxy, Gold and a Stitch-face ball — all drawn in code and unlocked as you
progress through the levels; locked skins show 🔒 with the level needed to unlock them. Your
chosen skin is used for the ball in every level. Finish level 20 for a confetti **Champion**
screen.

Progress is saved in `localStorage`: `superRingsUnlocked` (how many levels are open),
`superRingsStars{n}` (best stars per level), `superRingsSkin` (the equipped skin) and
`superRingsSkinsUnlocked` (the set of unlocked skins).

---

# 🌀 Super Roll

Stitch curls up into a **rolling ball** for a side-view physics platformer across **20 levels**.

### Controls

- **Touch (primary)**: drag your finger left/right anywhere on the screen to roll the ball that
  direction — the ball steers toward your finger with real rolling momentum, spinning as it goes.
  A quick **swipe up** makes it jump — a faster flick jumps higher (capped, so it always stays fair).
- **Keyboard**: ← → or `A`/`D` to roll, ↑, `Space` or `W` to jump — hold for a higher jump, with
  coyote-time and jump-buffering forgiveness like a good kid platformer.

### The path forward

- 🔘 **Rings** float over the mandatory path — jumping through one lights it up with a sparkle and
  a chime. Later levels (from level 12) have rings that slowly drift up and down.
- **Gaps** between platforms mean a missed jump drops the ball into a pit — no harsh penalty, it
  just fades and respawns at the **last checkpoint** touched.
- **Checkpoint squares** glow and chime when rolled over, becoming the new respawn point. The very
  first checkpoint is always the level start.
- Reach the glowing **house at the end** of the level to finish it.

### Progression

20 levels unlock **one at a time** as you finish each one, across five rotating scenic themes
(Hawaii hills, sunny beach, Jumba's alien planet, sunset cliffs, deep space). Difficulty ramps up
gradually — wider gaps, taller jumps, longer levels and moving rings — while every jump stays
provably clearable. Each completed level earns up to **3 stars** (finishing it, collecting every
ring, and beating a target time), shown on the level-select grid; locked levels show 🔒. Finish
level 20 for a confetti **Champion** screen.

Progress is saved in `localStorage`: `superRollUnlocked` (how many levels are open),
`superRollStars{n}` (best stars per level) and `superRollBestTime{n}` (best time per level).

---

# 🛒 Shopping with Coco 3D

A ground-up modular behind-the-cart pseudo-3D hypermarket game built with native ES modules,
procedural Canvas 2D rendering, WebAudio chimes, and bilingual (EN/RO) UI.

- **3 Playable Shoppers**: **Bunicul** (classic ribbed cardigan), **Coco** (teal hoodie & backpack), and **Stitch**.
- **10 Branching Levels**: Alternating **Lidl** & **Kaufland** store themes, single aisles (L1–L3) escalating into multi-branch corridor mazes (L4–L10) with glowing junction signboards & schematic mini-map.
- **Deals & Checkout**: Golden **PROMO** deals (`+150` bonus + `+5s` on timed levels), grab streaks, animated red-laser barcode checkout scan, collapsible paper shopping list, and `1–3⭐` ratings per level.
- Progress & Top 10 high scores persist in `localStorage` (`supermarket3dLeaderboard`, `supermarket3dProgress`).

---

# 🐍 Snake Battle

A ground-up modular neon multi-snake arena built with native ES modules, procedural Canvas 2D
graphics, WebAudio synth SFX, and full bilingual (EN/RO) UI.

- **3 Modes**: **Endless**, **Boss Hunt** (face recurring armored *Mecha-Viper* bosses), and **2P Split-Screen** (`WASD + Space` vs `Arrows + Enter`).
- **6 Skins & 4 Arenas**: *Stitch*, *Lilo*, *Viper*, *Galaxy*, *Dragon*, and *Cyber* across *Neon Jungle*, *Coral Lagoon*, *Galactic Grid*, and *Volcano Caldera*.
- **Power-Ups & Combos**: *Magnet*, *Plasma Shield* (deflects one body/head hit), *Turbo* (free boost without shedding length), and *2× Points*, plus Feast Combo multipliers and live Arena Top 5 leaderboard.
- Progress & Top 10 high scores persist in `localStorage` (`snakeBattleBest`, `snakeBattleLeaderboard`, `snakeBattlePrefs`).

---

# 🌺 Super Jumper

---

## 🚀 How to start the arcade

### Online — the easiest way

The arcade is published with **GitHub Pages**, so it is already live: open the repository's Pages
URL (**Settings → Pages** shows it) on any phone, tablet or computer — no setup, nothing to install.
Every push updates the live site automatically.

On iPhone or iPad, open that URL in Safari and tap **Share → Add to Home Screen**: the arcade then
launches full-screen, exactly like a native app.

### Locally, from the repository

```bash
cd ohana-arcade-games
python3 serve.py
```

Then open <http://localhost:8642> — the home page lists all the games. Press `Ctrl+C` to stop.

`serve.py` is a tiny wrapper around Python's built-in web server that adds **no-cache headers**, so
after any change a plain page reload always gets the newest version (no stale copies).

### Locally, on an iPhone / iPad on the same Wi-Fi

1. Start the local server on your computer (see above) and leave it running.
2. Find the computer's IP address (macOS: **System Settings → Wi-Fi → Details**), e.g. `192.168.1.23`.
3. On the iPad or iPhone, open Safari and go to `http://YOUR-IP:8642`.
4. Tap **Share → Add to Home Screen** for the full-screen app experience.

---

## 🎮 Controls (Super Jumper)

| Action | Touch (iPad/iPhone) | Keyboard |
|---|---|---|
| Run left / right | ◀ ▶ buttons | ← → or `A` / `D` |
| Jump (hold = higher) | ⬆ button | ↑, `Space`, or `W` |
| Fire the pistol | green ✦ button (appears once found) | `F` or `X` |
| Switch to the next world | small 🌍 button next to ▶ | `N` |
| Pause / resume | tap the screen | `P` |

Stitch fires in the direction he is facing. Jumps have hidden kid-friendly forgiveness
(coyote time + jump buffering).

---

## 🗺 The adventure — everything that was asked for

### The worlds (12 levels, five lands)

| Worlds | Scenery |
|---|---|
| 1 – 3 | **Hawaii** — volcanic mountains, green hills, palm trees with coconuts |
| 4 – 7 | **The beach** — ocean horizon with waves, sand dunes, beach umbrellas, sandy ground |
| 8 – 10 | **Alien planet** (Jumba's homeworld vibes) — purple night sky, stars, two moons, crystal spires |
| 11 | **Inside Lilo's house** — warm wooden walls, night windows with curtains, family photos, couch, lamp and bookshelf |
| 12 | **Lilo's school** — ALOHA chalkboards, sunny windows, desks with books — and **you play as Lilo!** |

Difficulty ramps up steadily: wider gaps, more villains, and armed enemies in the later worlds.
Levels also grow **longer**: +10% per level from World 4, +20% per level from World 7
(World 12 is 2.5× its base length). From **World 9 onward**, stretched levels add a **mid-level
checkpoint** (a lit torch) — reach it once and a retry after a lost life respawns you there
instead of the level start. A **world-intro banner** fades in at the start of every world to
announce it.

Finish World 12 and the **Grand Councilwoman's ship lands** for the grand finale: she steps out
and awards Lilo & Stitch a **golden medal**. (Tap to skip the ceremony.)

### The heroes

- **Stitch-inspired blue alien** — big floppy ears, four arms once Lilo joins the team.
- **Lilo herself is the playable character in World 12**, red leaf dress, flower and all.
- 3 hearts (up to 5 with Nani), score, coins, and **Lilo & Stitch's house** waiting at the end
  of every world — reach it to finish the level.
- **Coins turn into hearts**: every **100 coins** collected buys Stitch an extra heart, up to
  his current max.

### Power-ups

- 🥪 **Panini blocks** — bump the sandwich block and a walking panini pops out — or, half the
  time, an **ice cream cone** (same power, more points). Eating one makes Stitch **grow bigger**;
  while big, a hit only shrinks him back (no heart lost).
- 🔫 **Plasma pistol** (Worlds 7–10) — a floating ray-gun pickup. One bolt defeats most villains;
  Gantu takes two (first knocks him into his shell). Bolts can shoot enemy bolts out of the air.
- 🛸 **Rideable spacecraft** (World 5) — walk into the parked saucer to board it and **fly**:
  hold jump to rise, release to sink. Enemy contact crashes the ship instead of hurting Stitch.

### Friends to discover (touch them for their gift — gifts survive lost hearts)

| World | Friend | Gift |
|---|---|---|
| 2 | **Pleakley** | Coin magnet — nearby coins fly to you |
| 3 | **David** | Surf jump — permanently higher jumps |
| 4 | **Lilo** | Speed boost + Stitch's second pair of arms |
| 5 & 8 | **Nani** | +1 max heart (up to 5) |
| 6 | **Jumba** | Shield bubble that absorbs one hit |
| 7 & 9 | **Angel** | Refills all hearts |

### Villains

- 🐹 **Hamster villain** (Hämsterviel-style) — quick, caped; **cries a fountain of tears** when stomped.
- 🦈 **Big gray bruiser** (Gantu-style) — first stomp tucks him into his **shell like a turtle**
  (harmless while hiding, pops back out after ~5 s); stomp the shell to defeat him.
  From World 7 he carries a **blaster and shoots back**.
- 🔴 **Leroy, the red clone** — fast and hops; from World 5 he **drops out of a flying saucer**
  when you approach. From World 9 he's armed too.
- 🥪 **Reuben (X-625)** (Worlds 3–8) — the lazy golden clone who stands around and **throws
  sandwiches** at you. His sandwiches never hurt: they only shrink a big Stitch.
- 😤 **Mertle Edmonds** (Worlds 2, 4, 11 and 12) — Lilo's rival: she plants her feet and
  **screams**, and touching her puts you **to sleep for 5 seconds** (💤) — tapping fast wakes
  Stitch up sooner. She's just a kid, so she can't be stomped or shot — go around her.
- 💗 **From World 10, Gantu and Reuben turn good** — hearts overhead, no more shooting, and
  friendly Reuben's sandwich throws become **snacks that make you grow** (+100).
- 🧪 **The experiments** (they shoot, except Babyfier):
  - **Babyfier (151)** in World 6 — pink fluffball, behaves like the hamster (and cries when stomped).
  - **Amnesio (303)** in World 7 — touch or bolt wipes Stitch's memory: **back to World 3!**
  - **Sample (258)** in World 8 — his beat curse **doubles your runs and jumps** for a while (🎵 in the HUD).
  - **Fibber (032)** in World 9 — the dangerous one: costs **two hearts** (Jumba's shield still saves you).
  - **Dupe (344)**, from World 10 on — his split ray **halves your runs and jumps** for a while
    (½ in the HUD), no heart lost. Jumba's shield absorbs it, and stomping Dupe ends the debuff early.
  - All five **experiments appear together** in the final showdown in World 11.

### High scores

- At the end of every run a dialog pops up to **type your name** (native keyboard on iPad)
  and save the score.
- The **top 10 scores with names** are kept in the browser's localStorage (they survive closing
  the app); the best 3 are shown on the title screen. Your name is remembered for next time.

---

# 🐰 Jazz Jackrabbit

A ground-up modular run-and-gun platform shooter inspired by the 1990s *Jazz Jackrabbit* classics. Play solo or with a friend on the same keyboard or iPad across 6 handcrafted multi-route worlds, 6 bosses, and a competitive arena mode!

### Characters & Weapons

- **3 Playable Rabbits**: **Jazz** (Ear-Glide + Uppercut), **Spaz** (Double Jump + Karate Dash), and **Lori** (High Jump + Spin-Kick).
- **6 Switchable Weapons**: **Blaster** (infinite), **Bouncer**, **Freezer** (turns enemies into ice blocks), **RF Missiles**, **Toaster**, and **Seeker** (homing missiles).
- **3 Game Modes**: **1P Adventure**, **2P Co-Op** (smart zoom-to-fit camera & partner warp), and **2P Gem Rush** (60-second competitive arena).

### Controls

- **Player 1**: **Arrow Keys** to move/jump (**↓** to stomp/drop), **`.` / Right Shift / Enter / M** to fire, **`/`** to switch weapon.
- **Player 2**: **WASD** to move/jump (**S** to stomp/drop), **F / Space / Left Shift** to fire, **Q** to switch weapon.
- **General**: **P** to pause.
- **Touch**: Full multi-touch on-screen controls on iPhone and iPad.

### 6 Themed Worlds & Bosses

1. **Carrotus Meadow** — Boss: **Robo-Turtle Mk.I**
2. **Diamondus Caverns** — Boss: **Crystal Arachno-Mech**
3. **Tubeopolis City** — Boss: **Cyber-Bouncer Sentinel**
4. **Jungleville Ruins** — Boss: **Ancient Tiki Golem**
5. **Medivo Frozen Keep** — Boss: **Frost Knight Tortoise**
6. **Devan Fortress** — Boss: **Devan Shell Mecha** (3-phase finale)

---

## 🌍 Language

The whole arcade is **bilingual, English and Romanian**. The **EN / RO switch** on the home page
(`index.html`) sets the language for **every game** — it's saved on the device under the
`ohanaLang` key in `localStorage`, so once you pick a language it sticks the next time you open
any game, without having to choose again.

---

## 📁 Project files

| File | Purpose |
|---|---|
| `index.html` | The Tropical Sunset Arcade Hub — procedural game covers, spotlight, category filters, favorites, sky-mood & EN/RO language switch, plus link to `v1/`. |
| `v1/` | Archive of the original classic single-file arcade — `v1/index.html` plus all 15 original single-file HTML games (incl. legacy Heroes, Jazz, Ohana Karts & Super Jumper). |
| `heroes-of-earth/` | Modular ES-module HOMM2 strategy RPG ("Heroes of Earth") — `js/data/`, `js/engine/` (hex combat, A*, AI, campaign, castle), `js/render/` (portraits, creatures, map, town panoramas, hex battle, ceremony), `js/ui/`, `tests.html`. |
| `jazz-jackrabbit/` | Modular ES-module platform shooter ("Jazz Jackrabbit") — `js/data/`, `js/engine/` (60Hz physics, 6 weapons, 8 enemies, 6 bosses), `js/render/` (parallax, sprites), `js/ui/`, chiptune `audio.js`, `tests.html`. |
| `ohana-karts/` | Modular ES-module pseudo-3D kart racer ("Ohana Karts") — `js/data/`, `js/engine/` (drift physics, coins, obstacles, slipstream, 7 items, AI), `js/render/` (OutRun road, sprites, minimaps), `js/ui/`, `tests.html`. |
| `super-jumper/` | Modular ES-module 12-world platformer ("Super Jumper") — `js/data/`, `js/engine/` (coyote jump, friends, pistol, spacecraft, bosses), `js/render/` (12 parallax biomes, sprites, ceremony), `js/ui/`, `tests.html`. |
| `spaceship-racers/` | Modular ES-module synthwave starfighter racer ("SpaceShip Racers") — `js/data/`, `js/engine/` (flight, Barrel Roll deflect, Leroy chase), `js/render/` (pseudo-3D synthwave skies, ships, Warp Rings), `js/ui/`, `tests.html`. |
| `serve.py` | Dev server with no-cache headers on port 8642. |
| `REFERENCES.md` | Character/scene reference links and the rules for adding new content. |
| `.claude/launch.json` | Preview-server config for Claude Code. |

Built with ❤️ by Claude Code for a young platforming fan and his ohana.
*Ohana means family — family means nobody gets left behind.*
