# Windows launcher

Since v0.14.0 the portable launcher is a native WPF window with embedded XAML templates using the same dark design tokens as the web app. The existing .NET Framework 4.8 and Node dependencies are unchanged; the browser Liquid Glass engine remains separate.

# Lecture Studio · Liquid Glass UI

v0.14.0 preserves the original lecture engine, content, popup protocol, LAN server and v1 data keys. The functional home opens directly to the course list without a promotional hero. The home layout and shared theme cover the teacher workspace, notes/content/source dialogs, login, roster, student controls and whiteboard menu. The teaching canvas uses the reference dark stage; STEP 01 SVG diagrams use authored dark colors on a transparent surface; actual grayscale input pixels and other courses' embedded images are preserved. The reference dark site tokens from upstream src/styles.css replace the earlier pastel palette. The native Windows launcher uses the same palette with native controls.

## Official components

See the official [AI guide](https://liquidglass.onemorethink.dev/docs/ai), [installation](https://liquidglass.onemorethink.dev/docs/installation), and [GlassLayer source](https://github.com/bilalgursen/liquid-glass/blob/main/src/components/liquid-glass/glass-layer.tsx).

`vendor/liquid-glass/` contains the exact original Git blobs from MIT-licensed upstream commit `288d8fcf9eb53ad73dccf5593eaea914e9b6b156`. `vendor/SOURCE.json` pins every file's SHA-256; the build rejects changes. Customize `src/glass.tsx` through documented props/classes and `../assets/studio.css`. Do not edit the engine or shaders.

React 19 portals mount official GlassLayer into selected native buttons without replacing their DOM, handlers or focus. The dashboard uses official GlassCard and GlassButton. Buttons whose label is replaced with `textContent` use CSS surfaces so existing code cannot remove React-owned canvases. Notes, code and lists use plain reading surfaces as recommended by the Card documentation.

## Offline build

```sh
cd physical-ai/ui
npm ci
npm run build
node test/browser.mjs
```

Dependencies and tools are pinned in `package-lock.json`. Checked-in `../assets/` contains React, UI SDK, the original engine, utilities, integration and license notices. No runtime CDN, web font, package install or external image is needed. Portable copies only compiled assets and serves an exact path allowlist. Source, vendor files, node_modules and data are never served.

The browser test uses installed Windows Chrome. Set `LECTURE_BROWSER` to another Chromium executable and `LECTURE_SCREENSHOTS` to a desired output directory. Test accounts and notes use a new temporary directory, separate from user data.

## Rendering modes

- Automatic: WebGL2 when available; lightweight mode for reported memory ≤4 GB, ≤4 logical CPUs, or reduced motion.
- Liquid Glass: manual full rendering when WebGL2 is available.
- Lightweight: readable CSS surfaces and no React glass views; same actions and layout.

The choice uses its own browser key, `lecture-studio-glass-quality-v1`, without changing Portable data schemas. GPU context loss switches to lightweight mode immediately. At most 14 native controls have glass views; they share one official engine, and no Card uses `live`. The original teaching canvas and pen remain independent of WebGL.

## Compatibility fix

Restoring nonempty Portable data previously assigned the IIFE-local `notesMode` from live-client.js, causing ReferenceError and blocking login. A narrow `lectureRestoreNotesMode` callback now restores that preference in its owning scope. Existing account hashes, teacher JSON, stable source indices, retired notes and backup formats are unchanged.

See [validation](../PORTABLE-VALIDATION.md) for evidence and remaining physical-PC checks.
