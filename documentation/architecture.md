# Code and project structure

## Where to start reading

| What you want to understand | File to read |
| --- | --- |
| The two routes and how they share loaded maps | [`App.tsx`](../client/src/App.tsx) |
| How a user loads files or picks an area | [`SourcesPage.tsx`](../client/src/features/sources/SourcesPage.tsx) |
| How coordinates and scale determine the rectangle | [`mapArea.ts`](../client/src/features/sources/mapArea.ts) |
| Where the browser requests OSM data and the orthophoto | [`onlineSources.ts`](../client/src/features/sources/onlineSources.ts) |
| How the layer controls update the overlay | [`AlignmentPage.tsx`](../client/src/features/alignment/AlignmentPage.tsx) |
| How a layer is moved, rotated and scaled | [`alignment.ts`](../client/src/features/alignment/alignment.ts) |
| How alignment settings are saved and restored | [`alignmentConfig.ts`](../client/src/features/alignment/alignmentConfig.ts) |
| How the shared canvas pans and zooms | [`MapViewport.tsx`](../client/src/shared/map/MapViewport.tsx) |
| The Express service and its health endpoint | [`server/src/index.ts`](../server/src/index.ts) |

For an initial read, follow `App.tsx`, then `SourcesPage.tsx`, then `AlignmentPage.tsx`. Open the math and config files when you reach the corresponding calls.

## How data flows

1. The Sources page loads files or requests an online pair using the same geographic rectangle for both. Both paths go through `loadMapSources`, which parses the OSM XML and prepares the photo and its object URL. [Shared source loader](../client/src/shared/map/mapSources.ts)
2. `App.tsx` stores the loaded layers and their alignment in React state. Both remain available while navigating between the two pages. Refreshing the browser starts a new session. [App state](../client/src/App.tsx)
3. The shared map code projects longitude and latitude to local metres. Zarovnávač applies a separate transform to each layer. The canvas holds its own view state for pan and zoom. [Map coordinates](../client/src/shared/map/mapCoordinates.ts)
4. The versioned JSON stores each layer's offsets, rotation, scale multiplier and opacity. Reopen it with the same inputs to restore the alignment. [JSON reader and writer](../client/src/features/alignment/alignmentConfig.ts)

## Where to put changes

- Keep each page and its logic in its folder under `client/src/features/`. Use `client/src/shared/map/` for the canvas and map logic used by multiple features. Use `client/src/shared/ui/` for shared React components.
- Keep each stylesheet beside its page or shared component. Use `.module.scss` and `@use` when you need the shared Sass styles. The controls partial contains the common field label, field border and pressed button styles. Vite compiles the modules with the frontend's `sass` dependency. [Controls partial](../client/src/shared/ui/_controls.scss) · [Vite CSS preprocessors](https://vite.dev/guide/features.html#css-pre-processors)
- Keep setup commands and links in the root README, workflows and design decisions in `documentation/`, and short explanations of local behavior beside the relevant code. Update the guide in the same change when a command, file format or demo step changes.

## Planned modules

| Module | Intended responsibility |
| --- | --- |
| Zarovnávač | Align the aerial image and OSM layers. The current version supports manual rotation. Magnetic declination support is a future addition. |
| Rozbíjač | Split sections by drawing cuts against the aligned layers and preserve the edited sections as vectors. |
| Vyplňovač | Use the aligned inputs and edited sections to prepare a map that can be opened in OpenOrienteering Mapper. |
