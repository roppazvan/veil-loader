# veil-loader

**The loading state for AI-generated images in a chat interface.**

[![The veil shimmers, then a photo of a cow on a mountain pasture surfaces through it](https://raw.githubusercontent.com/roppazvan/veil-loader/main/site/preview.gif)](https://veil-loader.vercel.app)

When someone asks an assistant or agent for a picture, generation takes several seconds. `<veil-loader>` holds the picture's place in the conversation for that wait: bands of light sweep over a dark field of red, green and blue dots on a five second loop. When the picture arrives it surfaces brightest areas first, with a bloom of light and small white dots along the advancing edge.

Inspired by the veil Gemini shows while it generates an image. This is an independent implementation, not affiliated with or endorsed by Google.

- One framework-free web component, no dependencies, about 19 kB unminified
- Works in plain HTML and in any framework that renders to the DOM
- Drawn with WebGL; falls back to a simple band where WebGL is missing
- Pauses when off screen or in a hidden tab, and respects `prefers-reduced-motion`

## When to use it

Use it for one thing: the slot where a generated picture is about to appear.

- An assistant message whose image tool call is still running
- A regenerate or edit request that replaces a picture already in the conversation
- A set of variations, one loader per picture

It is not a general image loader. For ordinary `<img>` loading, page skeletons or text replies, use something lighter: this runs a WebGL shader and is styled for dark chat surfaces.

### Lifecycle in a chat UI

| In the conversation | What to do |
|---|---|
| The agent starts an image tool call | Render `<veil-loader>` with an empty `<img>` in the assistant message. Set its `aspect-ratio` to the size that was requested. |
| The image URL or bytes arrive | Set the `<img>` `src`, then call `reveal()` or set `phase="done"`. |
| The user regenerates | Set `phase="loading"`, then repeat the step above. |
| Generation fails or is stopped | Remove the loader and show your own message. The component has no error state. |

A complete, dependency-free chat page is in [`examples/chat.html`](./examples/chat.html), and a React message part in [`examples/chat-message.jsx`](./examples/chat-message.jsx).

## Quick reference

```js
import 'veil-loader'; // registers <veil-loader>; import once, in the browser
```

```html
<veil-loader id="loader" style="width: 400px">
  <img src="result.png" alt="">
</veil-loader>
```

```js
await document.getElementById('loader').reveal(); // or setAttribute('phase', 'done')
```

1. Put exactly one `<img>` inside. The loader hides it until the reveal has finished.
2. Give the loader a width. It is a square block unless you set `aspect-ratio` or a height.
3. Reveal with `phase="done"`, `loader.phase = 'done'` or `loader.reveal()`. They are equivalent.
4. You can reveal before the image has loaded; the loader waits for it.
5. A picture from another origin needs `crossorigin="anonymous"` and CORS headers, or it appears without the animated reveal.
6. Browser only. Importing on a server is safe and does nothing.

The same reference, written for coding agents, ships as [`llms.txt`](./llms.txt). A [Custom Elements Manifest](./custom-elements.json) describes the tag for editors and tooling.

## Hand it to your coding agent

Paste this into your coding agent to have it wire the loader into your chat UI:

````text
Add veil-loader to this project. It is a web component that holds the place of an AI-generated image in a chat UI while the image is being generated, then reveals the picture brightest areas first.

1. Install it: npm install veil-loader
2. Import it once, in client-side code: import 'veil-loader';
3. Wherever an assistant message will contain a generated image, render this in place of the image:

   <veil-loader keep-ratio style="width: min(100%, 420px); aspect-ratio: 1 / 1">
     <img alt="">
   </veil-loader>

   Set aspect-ratio to the size requested from the image model.
4. Drive it from the image tool call:
   - call starts: render the loader with an empty <img>
   - image URL or bytes arrive: set the <img> src, then call loader.reveal() or set phase="done"
   - user regenerates: set phase="loading", change the src, reveal again
   - call fails or is stopped: remove the loader and show an error message (it has no error state)
5. loader.reveal() returns a promise that resolves when the picture is fully shown. A "veil-revealed" event fires at the same moment.

Rules:
- Exactly one <img> inside the tag. Do not hide, fade or animate that image yourself.
- Browser only. With server rendering (Next.js and similar), import the package from a client component, inside useEffect.
- A picture from another origin needs crossorigin="anonymous" on the <img> and CORS headers from its host, otherwise it appears without the animated reveal. blob: and data: URLs always work.
- It is dark by design. Place it on a dark or neutral surface and do not restyle its colours.
- React with TypeScript: declare 'veil-loader' in JSX.IntrinsicElements. Vue: mark it as a custom element with compilerOptions.isCustomElement. Angular: add CUSTOM_ELEMENTS_SCHEMA.

Before writing code, read node_modules/veil-loader/llms.txt. Working examples are in node_modules/veil-loader/examples/ (chat.html and chat-message.jsx are the closest to this task).
````

## Install

```sh
npm install veil-loader
```

Without a bundler, load it from a CDN:

```html
<script type="module" src="https://unpkg.com/veil-loader"></script>
```

## API

### Attributes

| Attribute | Default | What it does |
|---|---|---|
| `phase` | `loading` | `loading` runs the loop. `done` reveals the picture. Set it back to `loading` to start over. |
| `radius` | `14%` | Corner radius of the loading shape. |
| `feather` | `3.4%` | Width of the soft edge. |
| `result-radius` | `5.6%` | Corner radius of the revealed picture. |
| `speed` | `1` | Loop speed multiplier. |
| `keep-ratio` | off | Keep the loader's own shape on reveal and crop the picture to fill it. |

Lengths are a share of the loader's width when written with a percent sign (`14%`) and pixels otherwise (`99`).

### Property, method and event

| | |
|---|---|
| `loader.phase` | `'loading'` or `'done'`. Mirrors the attribute. |
| `loader.reveal()` | Starts the reveal. Returns a promise that resolves once the picture is fully shown. |
| `veil-revealed` | Event fired on the element once the picture is fully shown. It bubbles. |

The reveal takes about 1.2 seconds once the image has decoded.

```js
loader.addEventListener('veil-revealed', () => showCaption());
```

### Showing another picture

```js
loader.phase = 'loading';
img.src = await generate(prompt);
await loader.reveal();
```

## Size and shape

Size the loader with ordinary CSS:

```css
veil-loader { width: 100%; max-width: 560px; aspect-ratio: 16 / 9; }
```

On reveal it takes the picture's own aspect ratio, which can move the content below it. To avoid that, either give the loader the picture's ratio from the start or add `keep-ratio`.

## Pictures from other sites

The reveal reads the picture's pixels, which browsers only allow for pictures from your own origin or served with CORS headers. For a picture on another host, add `crossorigin` to the image and make sure the host sends `Access-Control-Allow-Origin`:

```html
<img src="https://cdn.example.com/result.png" crossorigin="anonymous" alt="">
```

`blob:` and `data:` URLs always work. If the pixels cannot be read, the loader shows the picture without the animated reveal and logs a warning.

## Frameworks

Ready-to-copy files are in [`examples/`](./examples):

| File | For |
|---|---|
| `chat.html` | A whole chat page: prompt, assistant message, loader, reveal, stop |
| `chat-message.jsx` | React message part driven by an image tool call's status |
| `plain.html` | Smallest possible page, loads from a CDN |
| `react.jsx` | React 18 and 19 |
| `react-types.d.ts` | JSX typing for React + TypeScript |
| `next-client.tsx` | Next.js App Router |
| `vue.vue` | Vue 3 |
| `angular.component.ts` | Angular standalone component |

**React**

```jsx
import 'veil-loader';

export function Generated({ src }) {
  return (
    <veil-loader phase={src ? 'done' : 'loading'}>
      <img src={src || undefined} alt="" />
    </veil-loader>
  );
}
```

**Vue** — tell the compiler the tag is a custom element: `compilerOptions.isCustomElement = (tag) => tag === 'veil-loader'`.

**Angular** — add `CUSTOM_ELEMENTS_SCHEMA` to the component's `schemas`.

**Server rendering** — importing the module on a server is safe and does nothing. The element upgrades once the module runs in the browser, so import it from client-side code.

## Demo

Live at **[veil-loader.vercel.app](https://veil-loader.vercel.app)**. The page in [`site/`](./site) is a single static page with three photos beside it. It carries the component inline, so there is nothing to build: serve the folder as it is. After changing `src/veil-loader.js`, run `npm run demo` to copy the new code into the page.

The photos are CC0, from Wikimedia Commons: "Velika planina 2014 (3)" and "Velika planina 2014 (4)" by Aleš Krivec, and "Smiling cow in the Brazilian Northeast" by Wilfredo Rodríguez, cropped.

## Notes

- The loader is dark by design: the coloured dots are added light on a near-black surface.
- Reduced motion: the loop is shown as a still frame and the picture appears without the animated reveal.

## License

MIT
