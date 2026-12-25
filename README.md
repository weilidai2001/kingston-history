# Kingston upon Thames, told in thread

A thousand years of Kingston as one long animated embroidery. The illustrations from the *Ancient Market Place* history panel are cut into jointed puppets and moved in the style of the British Museum's film [How is the Bayeux Tapestry still here after 1000 years?](https://www.youtube.com/watch?v=NPYXkP1Fb1I).

**See it live: <https://weilidai2001.github.io/kingston-history/>**

It is a static site: no build step, no dependencies, no tracking.

## Run it locally

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>. Opening `index.html` straight from disk will not work, because browsers block JavaScript modules on `file://`.

## Publishing

GitHub Pages serves the `main` branch from the root folder, so every push to `main` updates the site. Every path is relative, apart from the link-preview tags (`og:image` and `og:url`) in `index.html`, which need changing if the address changes.

## How it is put together

| File | What it does |
| --- | --- |
| `index.html` | All the history text, one `<section>` per scene |
| `js/scenes.js` | The choreography: one `draw(S, t)` function per scene |
| `js/engine.js` | Puppets, stitches, lettering, maps, and the WebGL pass that weaves the linen |
| `js/letters.js` | The stitched alphabet |
| `js/main.js` | Scrolling, timeline, rolling year, playback, image loading |
| `js/art.js` | Where each cut-out sat on the panel |
| `assets/art/` | The cut-outs (WebP) |

To change a caption, edit `index.html`. To change a scene, edit its `draw` function. In the browser console, `kingston.pose('storm', 4.2)` freezes a scene at a given second.

## Accessibility

Visitors who ask their system for reduced motion get still scenes. Anyone can press **Stop moving**. The text is ordinary HTML, and the arrow keys, Home, End and Space all work.

## Credits

The artwork comes from photographs of the *Ancient Market Place* panel, installed in Kingston in 2002. The panel credits John Richards as artist and Burnham Signs for production. Where the panel hides part of a figure, the missing part (legs, hems, hooves, hindquarters) was rebuilt from similar figures nearby, so it is a guess and not the artist's drawing. The illustrations belong to their owners; nothing here grants a licence to reuse them.
