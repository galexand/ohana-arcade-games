# Kit: API contract for Ohana Arcade V4

`kit.js` is a classic script exposing one global, `Kit`. No build step, no network, works from `file://`.

Conventions
- Time is in **seconds** unless a name ends in `Ms` or the option is called `ms`. Angles are **radians**, except camera `fov` / `minHFov` (**degrees**).
- 2D coordinates are **CSS pixels**, origin top-left, y down. 3D is **right-handed, Y up, metres**.
- **Models face +Z.** For a heading `h` (`node.rotation.y = h`): forward = `[sin h, 0, cos h]`, right = `[-cos h, 0, sin h]`. Increasing `h` turns **left**. A model's own left side is +X.
- Bilingual text is `{en:'..', ro:'..'}`. Every UI option that takes text accepts a **text key**, an **{en, ro} object**, or a **function returning a string**; all three update live on language change. A plain string is treated as a key (unknown keys print as-is).
- Colours are `'#rgb'`, `'#rrggbb'`, any CSS colour, or `[r,g,b]` in 0..1.

## 1. Page template

```html
<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>Game</title><link rel="icon" href="data:,"><link rel="stylesheet" href="kit.css">
</head><body>
<script src="kit.js"></script>
<script>
'use strict';
Kit.addText({ en: { 'g.start': 'Play' }, ro: { 'g.start': 'Joacă' } });
const save = Kit.save('snake', { defaults: { level: 1 } });
const cv = Kit.canvas2d(), input = Kit.input({ target: cv.el });
const shell = Kit.shell({ id: 'snake', title: { en: 'Snake Battle', ro: 'Bătălia șerpilor' },
  onRestart: () => {}, help: [{ icon: 'left', text: { en: 'Steer', ro: 'Virează' } }] });
let x = 100, px = 100;
const loop = Kit.loop({
  update(dt) { px = x; x += input.axis('x') * 200 * dt; },
  render(alpha) { const c = cv.begin(); c.fillStyle = '#fff'; c.fillRect(Kit.math.lerp(px, x, alpha), cv.h / 2, 20, 20); },
});
</script></body></html>
```

Save ids and what the menu shows (it reads `save.bestText()`):

| Game | File | `Kit.save` id | Record with |
|---|---|---|---|
| Snake | `snake-battle.html` | `snake` | `save.submitBest(points)` |
| Karts | `ohana-karts.html` | `karts` (`{lowerIsBetter:true}`) | `save.submitBest(seconds, 'time')` |
| Goals | `goals.html` | `goals` | `save.submitBest(points)` |

For another game, append to `GAMES` in `index.html`.

## 2. Loop, pause, events

`Kit.loop({update(dt, loop), render(alpha, loop), hz=120, maxFrame=0.1, autoStart=true})` returns `loop`.
- `dt` is always `1/hz`. `alpha` (0..1) is how far between the last two updates to draw: keep previous and current state and lerp.
- At most `maxFrame` seconds are simulated per frame. Exceptions in either callback are reported and the loop carries on.
- While paused, `update` stops and `render` continues, so the scene stays visible behind menus.
- `loop.start() stop()`, fields `running time steps frames step fps frameMs workMs alpha`.

`Kit.pause(reason='game')`, `Kit.resume(reason='game')`, `Kit.paused`. Reasons stack: play resumes when all are gone. Reasons used by Kit: `menu help screen hidden blur`.
Tab hide, window blur and pagehide pause by themselves. With a shell, the pause menu opens and the player resumes.

`Kit.on(type, fn)` returns an unsubscribe function; `Kit.off`, `Kit.emit(type, data)`. Types: `pause resume away back resize(view) lang('en'|'ro') sound touch(bool) device('touch'|'mouse'|'keys'|'pad') audio(state) screens(count) padstart gllost glrestored`.
`Kit.errors` (count), `Kit.lastError`, `Kit.reportError(where, error)` (rate-limited console).

## 3. Language

- `Kit.lang`, `Kit.setLang('en'|'ro')` (stored in `ohanaLang`, shared with the older games).
- `Kit.addText({en:{k:v}, ro:{k:v}})`; `Kit.t(key, {name: value})` fills `{name}`. `Kit.L({en,ro}, params)` picks from an object; the values may also be lists, numbers or nodes (returned as they are) or functions (called with `params`).
- `Kit.plural(n, {en:['point','points'], ro:['punct','puncte']})` gives `20 points` / `20 de puncte`.
- `Kit.num(12450)`, `Kit.time(62.35)` = `1:02.35`. `Kit.textParity()` = `{missingInRo:[], missingInEn:[]}`; assert both are empty.
- In HTML use `<p data-t="key">` and `data-t-aria="key"`. Use ș ț (comma below) in Romanian.
- Canvas text: call `Kit.t` / `Kit.L` every frame, or redraw on the `lang` event.

## 4. Save

`Kit.save(id, {version=1, defaults={}, migrate(oldData, oldVersion), lowerIsBetter=false, maxScores=10})`, stored as `ohanaV4.<id>`.
- `save.get(key, fallback)`, `set(key, value)`, `update(data => {})`, `data`, `write()`, `reset()`, `reload()`. Writes are immediate: do not call them every frame.
- `submitBest(value, unit='points'|'time')` returns true for a new record; `best()` is a number or null; `bestText()`.
- `save.scores`: `list()` rows `{name, score, at, ...extra}` best first; `qualifies(score)`; `add({name, score})` returns the 0-based rank or -1; `clear()`.
- `save.recovered` is true if the stored data was corrupt (defaults are used, raw text is kept in `<key>.corrupt`). `save.persistent` is false if storage is blocked.
- `Kit.settings` is the shared save holding volumes and the last player name.

## 5. Input

`Kit.input({target=document.body, players=[{keys, pad}]})`. Default: one player with `Kit.KEYS.solo`. Two players: `players:[{keys:Kit.KEYS.p1},{keys:Kit.KEYS.p2}]`.

| Action | `solo` | `p1` | `p2` | Pad (`Kit.PAD`) |
|---|---|---|---|---|
| left right up down | arrows, WASD | arrows | WASD | d-pad, left stick |
| a | Space, Enter | Enter, Numpad0 | Space | 0 |
| b | Shift, E | Right Shift, / | Left Shift, Q | 1 |
| x | Q | . | E | 2 |
| y | F | , | F | 3 |

Pads also give `lb rb lt rt select start`. Custom map: `keys: {left:['ArrowLeft'], fire:['Space']}` (values are `event.code`), `pad: {fire:[0,7]}` (button indexes). With one player every pad controls it; with two, pad *i* is player *i*. Escape and P belong to the shell.

Read inside `update` (player index `p` defaults to 0):
- `down(action, p)`, `pressed(action, p)`, `released(action, p)`. `pressed` and `released` are true for exactly one update step, and a tap shorter than a frame is never lost.
- `axis('x', p)` -1 left..+1 right; `axis('y', p)` -1 up..**+1 down**; `axis('rx'|'ry', p)` right stick. Takes the strongest of keys, stick, joystick and steering.
- `value(action, p)` 0..1 for analogue triggers.
- `press(action, p, source)`, `release(action, p, source)` for scripted input; `releaseAll()`, `clearEdges()`, `rumble(p, strength 0..1, ms)`, `destroy()`.

Pointers (mouse and touch, px relative to `target`): `input.pointers`, and `input.on('down'|'move'|'up'|'tap'|'swipe', p => {})` (returns unsubscribe). `p`: `id type x y startX startY dx dy vx vy(px/s) t0 cancelled`; `held` seconds on up; `dir` `'left|right|up|down'` on swipe. Always handle `up` with `cancelled: true` (interrupted gesture).

Touch controls appear only on touch devices (`always:true` forces them) and hide while a screen is open. Each returns `{el, remove()}`.
- `joystick({player, side='left'|'right', radius=56, zone})`: floating stick feeding `axis('x')`, `axis('y')`.
- `steer({player, range=70, zone})`: horizontal drag feeding `axis('x')`.
- `button({action, player, icon|label, slot=0..3, side='right'|'left', size, color, right|left, bottom})`: slot 0 is under the thumb. Offsets in px, safe areas are added.
- `zone` = `{left, top, width, height}` in fractions of the screen. `setTouchVisible(bool)`, `removeWidgets()`.

**Mouse without a button:** `input.on('hover', m => {})` while the mouse moves over the target with no button down, and once when it leaves; `m` = `{x, y, dx, dy, inside}`. `input.mouse` holds the same object at any time, also during a drag. Nothing fires while a screen is open.

**Control hints:** `Kit.device` is the input used last: `'touch'|'mouse'|'keys'|'pad'` (starts as `touch` on touch screens, else `keys`; a nudged mouse does not count). Event `device`, or CSS `html[data-device="touch"] .hint-touch {}`.

`Kit.isTouch`, `Kit.pads()`, `Kit.lockPage()` (stops scroll, zoom, selection; done by `input` and `shell`).

## 6. Shell

`Kit.shell({id, title:{en,ro}, help, menuItems, onPause, onResume, onRestart, onQuit})`: pause button (top right, 48 px: keep the HUD clear of the right 68 px), pause menu, Escape / P / pad Start.
- `help`: `{en,ro}` text, or `[{icon, text:{en,ro}}]`.
- `menuItems`: array, or function returning one each time the menu opens; falsy entries are skipped. A button spec (`{label, icon, onClick}`) goes above "Back to arcade"; the menu closes and play resumes before `onClick` runs, unless `keepOpen:true`. A toggle (`{label, icon, iconOff, get, set}`) or a DOM node joins the settings.
- `onRestart` runs after the menu closes and play has resumed. Return `false` from `onQuit` to cancel leaving.
- `shell.pause() resume() showHelp() quit() setEnabled(bool) destroy() menuOpen`. The menu never opens over another screen.
- `Kit.goto(href)` leaves with a fade; `Kit.menuHref`.

## 7. UI (`Kit.ui`)

All screens are keyboard and gamepad navigable, trap focus, scroll when tall and respect safe areas.
- `screen({title, subtitle, body, buttons, onBack(screen), onClose, pause, wide, clear, className})` returns `{el, card, body, open, show(), close(), setBody(), setButtons(), focus()}`. Call `.show()`. `body`: node, node array or text. `pause:true` pauses play while open. `clear:true` removes the dimming. Escape / pad B calls `onBack`.
- Button spec: `{label, icon, kind:'primary'|'secondary'|'ghost'|'danger', onClick, small, disabled, aria, sound}`. Buttons do **not** close the screen by themselves. `button(spec)` returns an element.
- `results({title, subtitle, score, scoreLabel, unit:'points'|'time', stars:0..3, best:'text', isBest, rows:[[label, value]], extra:node, buttons, onBack, className, layout})`: shown at once, returns the screen. **Use `layout:'split'` in new games:** buttons stay visible without scrolling, and landscape phones get two columns (headline left, `rows` and `extra` right). The default layout is unchanged.
- `select({title, items:[{id,label,desc,thumb:node,locked}], value, onPick(id), onChange(id), confirm:label, onBack})`: picker, shown at once. Without `confirm`, a tap picks. With `confirm`, Enter / Space / pad A selects a cell and pressing it again on the selected cell confirms; mouse and touch use the button.
- `submitScore(save, score, extra)`: Promise of rank or -1; asks for a name only if the score is in the top 10.
- `leaderboard({save, highlight, unit})` returns an element; `showLeaderboard(same)` a screen.
- `countdown({from=3, stepMs=800, go, onStep(n)})`: Promise, true after "Go!"; freezes while paused; `promise.cancel()` resolves false.
- `banner(text, {sub, ms=1500, color, at})` big announcement. `at`: `'top'` (below the HUD row), `'middle'`, `'bottom'` (above touch buttons) or 0..1 of the screen height; default 0.27.
- `toast(text, {icon, ms=2200, at:'auto'|'top'|'bottom'})`. `auto` is at the bottom, but moves to the top when it would cover a button of an open screen. During play use `at:'top'` if you have touch buttons at the bottom, or set `Kit.ui.toastAt = 'top'` once.
- `stat({icon, label, value, side:'left'|'center'|'right'})` HUD chip: `.set(v)` (cheap to call every frame), `.bump()`, `.remove()`; `clearStats()`.
- `toggle({label, icon, iconOff, get, set})`, `segmented({options:[{value,label}], value, onChange, aria})`, `languagePicker()`, `stars(n)`.
- `el(tag, className, children|text)`, `live(el, text)`, `icon(name)` (SVG string), `closeAll()`, `active`, `top`, `navScope`.
- Icons: `pause play restart home help sound soundOff music musicOff star trophy left right up down close check lock flag bolt heart user users clock target jump drift globe`.

CSS variables: `--ink --ink-2 --cream --cream-2 --sand --night --night-2 --lagoon --hibiscus --hibiscus-d --coral --sun --sun-d --leaf --leaf-d --leaf-bright`. Layers: canvas 0, HUD canvas 10, touch 20, pause button 22, UI 30. Class `kit-scroll` allows scrolling on a locked page.

## 8. Audio (`Kit.audio`)

Unlocks on the first gesture. Every call is safe before that.
- `play(name, {vol=1, pitch=1, pan=-1..1, delay, priority})`. Built in: `hover click back coin pop jump land hit kick boom whoosh boost skid powerup error count go star tick whistle win lose cheer ooh`.
- `define(name, [layers])` or `define(name, opts => {})`. Tone layer: `{type:'sine'|'triangle'|'square'|'sawtooth', freq (Hz or 'C5'), to, sweep, dur, attack, hold, vol, delay, vibrato (cents), vibratoHz, detune, filter, cutoff, cutoffTo, q, pan, priority}`. Noise layer: `{noise:true, filter:'lowpass', cutoff:2000, cutoffTo, q, dur, attack, hold, vol}`. Also direct: `tone(layer)`, `noise(layer)`.
- `loop('engine'|'crowd'|'wind', {vol=0.25, base=52 Hz, pan})` returns `{set({level:0..1, pitch:0..1}), stop()}`. Silent while paused.
- `music(name|spec, {intensity=0.6, fade})`: `menu race match arena night`. `intensity(v)` changes layers live: 0 pad and bass, >0.1 ukulele, >0.2 kick, >0.3 melody, >0.35 congas, >0.45 full drums, >0.75 arpeggio. `stopMusic(fade=0.4)`, `duck(bool)`.
- Song spec: `{bpm, root:'C3', scale:'major'|'minor'|'dorian'|'mixolydian'|'lydian', chords:[0,3,4,0] (scale degree per bar), swing, seed, pluck, bass, drums:{kick,snare,hat,shaker,conga} (16-step 'x...'), lead:'steel'|'marimba'|'square', density}`.
- `beat()` returns `{bpm, beat, index, phase, bar, pulse}` (`pulse` is 1 on the beat, falling to 0), also when silent; `onBeat(fn(index))`.
- `setSfx(0..1) setMusic(0..1) toggleSfx(on?) toggleMusic(on?) sfxOn musicOn ready ctx sfxBus`. Voice limit 28; low priority is stolen first.

## 9. Helpers

- `Kit.math`: `TAU DEG clamp(v,lo=0,hi=1) lerp invLerp remap(v,a,b,c,d) smoothstep(a,b,v) mod approach(v,target,step) damp(a,b,lambda,dt) wrapAngle angleDiff(from,to) lerpAngle dampAngle(a,b,lambda,dt) dist(x1,y1,x2,y2)`.
- `Kit.rng(seed)` (number or string): `r()`, `r.range(a,b) int(a,b inclusive) chance(p) sign() pick(arr) gauss(mean,sd) shuffle(arr)`.
- `Kit.ease`: `linear inQuad outQuad inOutQuad inCubic outCubic inOutCubic outExpo inBack outBack outElastic outBounce`.
- `Kit.tweens()`: `to(obj, {x:1}, dur, {ease='outCubic', delay, onUpdate, onDone})` returns `{done: Promise, cancel()}`; `wait(dur, fn)`, `update(dt)`, `clear()`.
- `Kit.spring({value, target, stiffness=180, damping=18})`: `.target=`, `.update(dt)`, `.value`, `.kick(v)`.
- `Kit.shake({max=1, maxRot=0.03, decay=1.6, freq=22})`: `.add(0..1)`, `.update(dt)`, read `.x .y` (units of `max`: use about 12 for px, 0.3 for metres) and `.rot`. Reduced automatically for `Kit.reducedMotion`; also skip full-screen flashes when that is true.

## 10. Canvas 2D

- `Kit.canvas2d({parent, className, maxDpr=2, alpha=true, onResize(c)})`: full screen unless `parent` is given. Returns `{el, ctx, w, h, dpr, safe, begin(clear=true), destroy()}`. `begin()` clears, resets state and returns `ctx` scaled to CSS px.
- `Kit.view`: `{w, h, dpr, portrait, safe:{top,right,bottom,left}}`; event `resize`.
- `Kit.sprite(key, w, h, draw(ctx,w,h), dpr)`: cached pre-render. Draw with `ctx.drawImage(s, x, y, s.cssW, s.cssH)`. An empty key skips the cache.
- `Kit.draw`: `roundRect(ctx,x,y,w,h,r)` and `star(ctx,x,y,r,points,inner,rot)` build a path; `text(ctx,str,x,y,{size,color,weight,align,baseline,outline,outlineWidth,maxWidth,alpha})` (shrinks to `maxWidth`); `font(size,weight)`, `css(color,alpha)`, `mix(a,b,t)`.
- `Kit.particles2d(max)`: `emit({x,y,vx,vy,life,size,sizeEnd=0,color,alpha,gravity,drag,rot,spin,shape,additive})`, `burst(x,y,{count,speed,speedVar,angle,spread,colors,...})`, `update(dt)`, `draw(ctx)`, `clear()`, `count`. Shapes: `circle square star ring glow streak`.

## 11. 3D (`Kit.gl`)

```js
const r = Kit.gl.create({ hud: true });            // null when WebGL2 is missing: a friendly screen is already shown
if (r) {
  const scene = Kit.gl.scene('dusk'), cam = Kit.gl.camera({ fov: 55, minHFov: 50 });
  scene.add(Kit.gl.mesh(b => b.plane({ w: 80, d: 80, color: '#e9b77c' }), { castShadow: false }));
  const hero = Kit.chars3d.create('kimo'); scene.add(hero.root);
  Kit.loop({
    update(dt) { hero.play('run'); hero.update(dt); },
    render() {
      cam.pos = [0, 3, 7]; cam.target = [0, 1, 0];
      r.render(scene, cam);
      const c = r.hud.begin(); Kit.draw.text(c, 'HUD', 20, 90, { size: 24 });
    },
  });
}
```

**Renderer** `Kit.gl.create({hud=false, adaptive=true, minScale=0.5, shadows=true, shadowSize (1024 touch, 2048 desktop), maxDpr=2, antialias=true, el, parent})`
- `render(scene, camera | [cam1, cam2], {split:'auto'|'h'|'v', viewports, time})`. Call once per frame; returns false while the context is lost. `auto` stacks in portrait and goes side by side in landscape; `h` = stacked, `v` = side by side.
- `split(n, dir)` returns the rectangles `[x, y, w, h]` in 0..1 with a **top-left** origin. Use the same ones for HUD placement: `x*r.w, y*r.h`.
- `project([x,y,z], cam, rect)` returns `{x, y, depth, visible}` in CSS px. `ray(x, y, cam, rect)` returns `{origin, dir}`; `Kit.gl.rayPlane(ray, y=0)` a point or null.
- `w h scale stats{draws,tris,culled,frameMs,cpuMs} hud` (a `canvas2d`), `setScale(0.5..1)`, `shadows`, `adaptive`, `dispose(geometry|texture|instances)`, `readPixel(x,y)`, `destroy()`. Context loss is restored automatically.

**Camera** `Kit.gl.camera({pos:[0,4,10], target:[0,1,0], up, fov:50 (vertical degrees), minHFov:0, near:0.1, far:600, roll:0, shadowFocus, shadowRadius})`. Plain arrays, assign freely. Set `minHFov` (40 to 60) so portrait phones see enough width.

**Scene and light** `Kit.gl.scene(name, overrides)`: a Node with `env`. Presets `dusk day night lava`. Any field can change live: `skyTop skyHorizon skyGround sunDir (towards the sun) sunColor sunIntensity ambientSky ambientGround ambient fogColor fogStart fogEnd clouds(0..1) cloudColor stars(0..1) sunSize(rad, 0 hides) rim rimStrength toon(0..1) shadow(0..1) shadowRadius(22 m) outlineColor outlineWidth(px)`. `scene.noSky`, `scene.noShadows`. Shadows cover a square of ±`shadowRadius` around `cam.shadowFocus` (default `cam.target`): set the focus to the player, and raise the radius for a stadium.

**Nodes** `Kit.gl.node(geometry?, opts)`, `Kit.gl.mesh(b => {...}, opts)`, `new Kit.gl.Node(geometry, opts)`
- Transform: `position rotation scale`, each with `x y z` and `.set(x,y,z)` or `.set([x,y,z])`. Rotation order is yaw (Y), pitch (X), roll (Z). `quaternion = [x,y,z,w]` replaces rotation when set. Creation options: `at:[..] rot:[..] scale:n|[..]`.
- Tree: `add(...nodes)` (returns the node when given one), `remove`, `removeSelf`, `find(name)`, `traverse(fn)`, `setAll(prop, value)`, `worldPosition()`, `children parent visible name`.
- Look: `tint:[r,g,b] opacity transparent additive doubleSided unlit fog emissive(0..1+) flash(0..1) flashColor texture uvScale uvOffset outline castShadow receiveShadow cull order(transparent sorting) water sway`.
- `water:true` on a large plane gives animated sea. `sway` (about 0.2) bends vertices in the wind by their local height.

**Mesh builder** (methods chain; one builder = one draw call, so merge everything static)
- Every shape takes `at rot scale color color2 (vertical gradient to the top) colorAt((point, normal) => color) emissive(0..1) gloss(0..1) flat (faceted)`.
- Sticky defaults: `color(c) gloss(g) emissive(e)`. Nested transforms: `push(at, rot, scale) ... pop()`; a negative scale mirrors correctly.
- `box({w,h,d})`, `roundedBox({w,h,d,r=0.1,seg=3})`, `sphere({r | rx,ry,rz, seg=20, rings, bottom=0, top=1})`, `capsule({r,r2,h (total)})`, `cylinder({r,r2,h,seg,open})`, `cone({r,h})`, `torus({r,tube,arc})` (flat in XZ), `plane({w,d,seg})` (faces +Y). All centred on the origin.
- `lathe({profile:[[radius,y],...bottom to top], seg})`, `extrude({points:[[x,y]..], depth, bevel})` (along Z), `tube({path:[[x,y,z]..], radius: n|[n..one per point], seg=12, steps=5, smooth=true, caps=true})`.
- `grid(nu, nv, (u,v) => ({p:[x,y,z], n:[x,y,z]}), opts)`: custom surface; dp/du x dp/dv points outside. `geometry(g, opts)` merges a built one. `Kit.gl.geometry(b => {...})` returns reusable geometry with `min max center radius triangles`.
- UVs (for `texture`): plane, box, grid, sphere, cylinder 0..1; ribbon and sweep u across, v = metres / `uvLength` (4).

**Track** `Kit.gl.spline([{x,y,z,width,bank}], {closed=true, width=10})`. Positive `bank` lowers the right side.
- `length`, `at(s)` returns `{pos, dir, right, up, width, bank, heading, s}` (s in metres, wraps when closed). `heading` goes straight into `rotation.y`.
- `nearest(x, y, z, hintS, range=30)` returns the same plus `{lateral (+ right), height (above the surface), dist}`. Pass last frame's `s` as hint: cheap, and safe where a track crosses itself.
- `delta(a, b)`: signed shortest distance along the track. `wrap(s)`.
- `b.ribbon(spline, {width, offset, y, step=2, color, from, to})`: road surface; without `width` it uses the spline's. `b.sweep(spline, {profile:[[lateral,height]..left to right], relative (lateral in half-widths), stripes:[c1,c2], stripeLength, step, from, to})`: kerbs, walls, embankments. Visible from above; list a profile right to left to flip it.
- **Avoid flicker (z-fighting):** never stack two surfaces less than about 5 cm apart. Leave a gap under the road (sink the embankment 0.5 m below it), lift painted lines by 5 cm, and use `near: 0.3` or more in big scenes.

**Instances** `Kit.gl.instances(geometry, count, {items:[{x,y,z,rx,ry,rz,scale|sx,sy,sz,tint,phase}], bob, bobSpeed=1.5, sway, ...node options})`: one draw call. `setAt(i, item)`, `setMatrix(i, mat4, tint)`, `setCount(n)`. `bob` (metres) makes a crowd jump on the GPU; change it live with `node.instances.bob = 0.3`. Culled as a whole, so split large sets by area.

**Particles** `Kit.gl.particles({max=300, additive=false, shape:'soft'|'disc'|'star'|'square'|'ring'|'puff'})`: a node, add it to the scene. `emit({pos, vel, life, size (m), sizeEnd=0, color, colorEnd, alpha, gravity (m/s2, down), drag, spin, rot})`, `burst(pos, {count, speed, colors, vel, ...})`, `update(dt)`, `clear()`.

**Textures** `Kit.gl.texture(canvas)` or `Kit.gl.texture(256, {height, draw(ctx,w,h), repeat=true, smooth=true})`; `tex.redraw((ctx,w,h) => {})` for scoreboards.

**Maths** `Kit.gl.vec3` on arrays: `add sub scale(a,s) mad(a,b,s)=a+b*s dot cross len dist norm lerp`. `Kit.gl.quat`: `identity axis(axis,angle) mul norm euler(x,y,z) slerp rotate(q,v)`. `Kit.gl.mat4`: `create mul perspective ortho lookAt compose invert point dir`. `Kit.gl.bake(node)` flattens a posed tree into one geometry (crowds). `Kit.gl.supported()`.

## 12. Characters (`Kit.chars3d`)

An **original cast** made for V4. Heights in metres; stats 1..5 are suggestions. **Bip and Maia are the lead heroes** of the arcade; Kimo and Lehua are their best friends.

| id | Name (EN / RO) | Who | Height | Speed / power / handling | Natural role |
|---|---|---|---|---|---|
| `bip` | Bip | little berry-violet alien: one antenna, star eyes, big orange boots | 1.10 | 5 / 2 / 4 | **lead hero** |
| `maia` | Maia | girl of eight: curly hair puffs, yellow jacket, red boots, spyglass | 1.18 | 4 / 3 / 5 | **lead hero** |
| `kimo` | Kimo | green gecko, orange scarf | 1.00 | 4 / 2 / 5 | best friend, quick |
| `lehua` | Lehua | scarlet honeycreeper | 1.25 | 5 / 1 / 4 | best friend, fast |
| `nalu` | Nalu | monk seal with goggles | 1.07 | 3 / 4 / 3 | keeper, all-rounder |
| `momi` | Momi | coral octopus with pearls | 1.02 | 3 / 3 / 4 | friendly rival |
| `tilly` | Tilly / Tili | turtle with glasses | 1.04 | 2 / 4 / 5 | technical |
| `mango` | Mango | mongoose mechanic | 1.19 | 4 / 3 / 4 | trickster |
| `pueo` | Professor / Profesorul Pueo | owl in a lab coat | 1.40 | 3 / 3 / 4 | inventor, referee |
| `koa` | Koa | wild boar, headband | 1.53 | 3 / 5 / 2 | bruiser, defender |
| `pinch` | Captain Pinch / Căpitanul Clește | crab with a captain's cap | 1.00 | 4 / 3 / 3 | villain |
| `pohaku` | Pohaku | lava-rock giant | 2.02 | 2 / 5 / 1 | giant, boss |

- `create(id, {anim='idle', scale, at, outline=true})` returns `c`. Add `c.root` to the scene and call `c.update(dt)` once per step or frame.
- `c.play(name, {speed, restart})`: `idle walk run sit drive jump ready dive kick cheer wave sad hit dance`. Poses blend by themselves, so calling it every frame is fine. `kick` lasts 0.42 s (contact at about 0.2 s): replay with `{restart:true}`. `dive` is the stretched pose: move and roll `c.root` yourself.
- `c.steer` (-1 left..+1 right) for `drive`. `c.speed` scales `walk` and `run`. `c.look = [yaw, pitch]` adds to the head, `null` to clear.
- `c.setFace('auto'|'happy'|'open'|'sad'|'focus'|'angry'|'wow')`, `c.flash(0..1, color)`, `c.snap()` (jump to the pose without blending).
- Origin is between the feet. For `sit` and `drive` the origin is the **seat surface**: put `c.root` at the seat height.
- `c.parts`: `rig body head armL armR foreL foreR legL legR shinL shinR eyeL eyeR tail? smile? frown? open? browL? browR?` (Bip also `antenna antennaTop bulb`, Maia `puffL puffR`: moved by `update`), all Nodes (attach props: `c.parts.foreR.add(node)`). `update` rewrites the rotation of joints, so change them after it. `?` = not on every character.
- Bip and Maia have their own `idle` and `cheer`. Bip's antenna follows his face: it droops and dims when `sad`, waves and flashes when `open` or `wow`. Nothing to call.
- An unknown id reports an error and gives Kimo. `ids` lists the heroes first; name the ids you want instead of relying on order or length.
- `info(id)` = `{id, name, desc, color, accent, height, stats}`; `ids`, `anims`, `faces`.
- `portrait(id, {size=160, pose='idle', angle=0.42, crop='full'|'head', bg, dpr})` returns a fresh transparent `<canvas>` for 2D games, pickers and HUD. Rendered once, then cached; create them on a loading screen, not in the loop. Falls back to a coloured badge without WebGL.
- Crowd: `Kit.gl.instances(Kit.gl.bake(Kit.chars3d.create('nalu', {anim:'cheer'}).root), 40, {bob: 0.2, items})`. A baked character is 5k to 19k triangles: use simpler figures for hundreds.

## 13. Performance budget (iPhone)

Up to about 250 draw calls and 500k triangles per frame, both views together. Each character costs about 17 draws, plus about 11 for outlines and about 11 for shadows (Bip 19 + 13 + 13, 16k triangles; Maia 17 + 12 + 12, 19k); pass `outline:false` for distant ones. Merge static scenery into one mesh per area, set `castShadow:false` on ground and sea, and avoid allocating in `update`.

## 14. Testing

Open `kit-test.html`: the title becomes `PASS n/n` or `FAIL k/n`. Demo: `kit-test.html?demo=1&view=race|split|lineup|cards|perf&env=dusk|day|night|lava&anim=run&char=kimo&ui=pause|items|help|results|split|select|board|banner|touch&lang=ro`.

## 15. Platformer module (`kit-platform.js`, `Kit.platform`)

Load it after `kit.js`. Pure logic: no drawing, no randomness, same inputs give the same run. **Units are tiles and seconds, y down.** Every body has `x` = centre, `y` = feet (bottom edge), `w`, `h`, `vx`, `vy`, and `px`, `py` from the previous step.

```js
const PF = Kit.platform;
const map = PF.map([
  '....................',
  '.........C..........',
  '........===.....G...',
  '.P.../##......####..',
  '####################',
], { legend: { P: { spawn: 'player' }, G: { spawn: 'goal' }, C: { spawn: 'coin' } } });
const world = PF.world(map), at = map.named('player')[0];
const hero = PF.player(world, { x: at.x, y: at.y, config: { airJumps: 1 } });
PF.platform(world, { w: 2, path: [[12, 3], [12, 1]], speed: 2 });
const foe = PF.body(world, { kind: 'walker', x: 14, y: 4, speed: 1.5 });
world.on('jump', () => Kit.audio.play('jump'));
world.on('land', e => { if (e.fall > 2) Kit.audio.play('land'); });
const cv = Kit.canvas2d(), input = Kit.input(), cam = PF.camera({ level: map }).size(cv.w, cv.h).snap([hero]);
Kit.on('resize', v => cam.size(v.w, v.h));
Kit.loop({
  update(dt) {
    world.step(dt, [PF.read(input, 0)]);
    if (!foe.dead && PF.overlap(hero, foe)) { if (hero.stomp(foe)) foe.kill(); else hero.hurt({ x: foe.x }); }
    cam.step(dt, [hero]);
  },
  render(alpha) {
    const c = cv.begin(), v = cam.view(alpha), s = v.scale;
    c.fillStyle = '#1d8a5f';
    map.each(v.left, v.top, v.left + v.w, v.top + v.h, (d, x, y) => { if (d.block || d.oneWay) c.fillRect((x - v.left) * s, (y - v.top) * s, s + 1, d.oneWay ? s / 4 : s + 1); });
    c.fillStyle = '#ffbe3c';
    for (const b of [hero, foe, ...world.solids]) { if (b.dead) continue; const p = PF.lerp(b, alpha); c.fillRect((p.x - b.w / 2 - v.left) * s, (p.y - b.h - v.top) * s, b.w * s, b.h * s); }
  },
});
```

**Map** `PF.map(rows | string, {legend, outside})`. Legend values: a tile name, `{spawn:'coin', ...any data, tile}`, or a new tile `{name, like:'solid', spring:9, ...}`.
- Default characters: `.` or space empty, `#` solid, `=` oneWay, `/` `\` 45° slopes, `1` `2` rising 1:2 slope (low, high half), `3` `4` falling 1:2 slope (high, low half), `H` ladder, `~` water, `^` hazard, `X` spikes (solid), `<` `>` conveyors, `I` ice, `S` spring, `B` breakable, `?` bump. Your legend overrides these. The gentle slope is 1:2, which is 26.6°.
- Tile fields: `solid oneWay slope:[left,right] ladder water hazard conveyor friction spring(height) breakable bump block name id`.
- `outside` = `{left:'solid', right:'solid', top:'empty', bottom:'empty'}`.
- `at(tx,ty)`, `atPoint(x,y)`, `set(tx,ty,name|char)`, `reset()`, `takeChanges()` (list of `[tx,ty]` for cached drawings), `version`, `clone()`, `each(left,top,right,bottom, (def,tx,ty)=>{})`, `ray(x0,y0,x1,y1,{oneWay})` returns `{hit,x,y,tx,ty,nx,ny,t,tile}`, `spawns`, `named(name)` returns `[{name,x,y,tx,ty,...}]` with x, y at the bottom centre of the cell, `w`, `h`.

**World** `PF.world(map, {gravity:40})` (gravity is for simple bodies). `step(dt, inputs[])` with one `{x,y,jump,dash}` per player; `PF.read(input, player, {jump:'a', dash:'b'})` builds it from `Kit.input`. Also `players bodies solids time after(s, fn) on(type, fn)` (returns unsubscribe; `'*'` = all).

**Player** `PF.player(world, {x, y, w=0.7, h=1.3, config})`. State for animation: `state` = `idle run jump fall wall climb swim crouch dash hurt`, plus `facing ground invulnT airTime crouching swimming`.
- `teleport(x,y)`, `bounce(height)`, `hurt({x, vx, vy, lock, invuln})` (false while invulnerable), `stomp(enemy, height=1.7)` (true when landing on it; test it **before** treating the touch as damage), `snapshot()`, `restore(s)`, `dead = true` freezes.
- Events `{type, body, ...}`: `jump{kind:'ground|air|wall|ladder|water|swim'} land{speed,fall,tile,platform} head{tx,ty,tile} bump{tx,ty} break{tx,ty} spring wall wallSlide dash crouch drop climb splashIn splashOut hazard{tx,ty} hurt stomp{target} fell platformShake platformFall platformBack`. `hazard` and `fell` only report: call `hurt`, respawn or `teleport` yourself.

Feel numbers (`PF.CONFIG`; pass only what you change):

| Key | Default | Meaning |
|---|---|---|
| `run accel decel turn` | 8.5, 75, 85, 130 | ground speed (tiles/s) and accelerations |
| `airAccel airDecel airTurn` | 55, 24, 85 | the same in the air |
| `jumpHeight jumpTime` | 3.3, 0.38 | tiles when held, seconds to the top. A tap gives about 1.3 tiles |
| `fallGravity cutGravity maxFall` | 1.55, 2.8, 17 | falling, early release, fall speed cap |
| `apexSpeed apexGravity` | 1.8, 0.55 | short hang at the top while held |
| `coyote buffer corner` | 0.1, 0.12, 0.34 | late jump (s), early jump (s), corner slide (tiles) |
| `airJumps airJumpHeight` | 0, 2.6 | set 1 for a double jump |
| `wall` ... | false | `wallSlide 3.5, wallJumpHeight 2.9, wallJumpX 9, wallLock 0.15, wallCoyote 0.09` |
| `dash` ... | false | `dashSpeed 21, dashTime 0.15, dashCooldown 0.3, airDashes 1` |
| `crouch` ... | false | `crouchHeight 0.6, crouchSpeed 2.8` |
| `dropWith` | `'jump'` | `'down'` = drop through thin floors with down alone |
| `climb ladderSnap` | 5, 12 | ladder speed, pull to its centre |
| `swimGravity swimFall swimStroke swimRun` | 0.22, 3.2, 6.5, 0.7 | water: each jump press is a stroke |
| `hurtX hurtY hurtLock invuln` | 7, 9, 0.32, 1.4 | knockback |
| `hazardInset inherit` | 0.14, 1 | forgiving hazards, share of the platform's speed kept in a jump |

**Moving platforms** `PF.platform(world, {x, y, w=3, h=0.5, oneWay=true, path:[[x,y]..], speed=2, pause=0.5, mode:'pingpong'|'loop'|'once', start:0..1, fall:{delay=0.5, respawn=3}, conveyor, friction, active})`. Path points are the platform's bottom centre. Riders are carried exactly. `oneWay:false` makes a solid block that pushes; if a body has no room it waits (`blocked`) and never squashes. `fall.respawn: 0` = never returns. Fields `state:'move|shaking|falling|gone' off top() riders() reset()`.

**Simple bodies** `PF.body(world, {kind, x, y, w=0.8, h=0.8, ...})`, removed when `dead`; `kill()`.
- `walker {speed, dir, edges=true}` turns at walls and edges; `bouncer {speed, hop}`; `item` falls and rests; `flyer {path, speed, mode}` or `{ax, ay, period, phase}`; `shot {vx, vy, gravity=0, bounces, restitution, life, pierce}`.
- Events: `turn{edge} hop bodyLand bodyFell shotHit{tx,ty,tile} ricochet expire`.
- `PF.grid(cell=2).fill(list).hits(body, filter)` for many overlaps; `PF.overlap(a, b, pad)`; `PF.fits(world, x, y, w, h)`.

**Camera** `PF.camera({tiles=11 (visible height), maxTiles=18, minWidth=14, deadX, deadY, lookX=2.4, margin=2.2, up=0.8, level:{w,h}, splitDelay=0.6})`: `.size(px, px)`, `.snap(targets)`, `.step(dt, targets)`, `.view(alpha)` returns `{scale (px per tile), left, top, x, y, w, h}`. One target gets a dead zone and look-ahead, two are framed by zooming. `cam.out` = `[{index, body, dx, dy}]` for players outside the picture (bubble rescue); `cam.wantSplit` turns true when they stay too far apart for `maxTiles` and false once they are close again (then use one camera each).

**Validator** `PF.validate(map, {config, start, targets, platforms:[options], player:{w,h}, phases=7, maxNodes=6000})` plays the level with the real controller and returns `{ok, targets:[{name,x,y,reached}], missing, places, full, exact, ms, route(name), cells}`. Default start: spawn `player` or `start`; default targets: spawns `goal coin secret key gem`.
- What it reaches is reachable; it can miss very hard routes, so `missing` means "make it easier or check by hand".
- `PF.replay(map, result, name, {config})` proves a route in a fresh world. This is exact only without moving platforms (`exact:true`); with them, each platform is tried standing still at `phases` places along its path, so timing is assumed, not proven.
- It ignores enemies and falling platforms' timers. Breakable tiles it hits count as solid again for the next move. Use the same `config` as the game, and run it in your tests, not at start-up.
