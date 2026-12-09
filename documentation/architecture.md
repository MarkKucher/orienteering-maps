# Code and project structure

## Where to start reading

| What you want to understand | File to read |
| --- | --- |
| The routes and how they share loaded maps | [`App.tsx`](../client/src/App.tsx) |
| How a user loads files or picks an area | [`SourcesPage.tsx`](../client/src/features/sources/SourcesPage.tsx) |
| How coordinates and scale determine the rectangle | [`mapArea.ts`](../client/src/features/sources/mapArea.ts) |
| Where the browser requests OSM data and the orthophoto | [`onlineSources.ts`](../client/src/features/sources/onlineSources.ts) |
| How the layer controls update the overlay | [`AlignmentPage.tsx`](../client/src/features/alignment/AlignmentPage.tsx) |
| How a layer is moved, rotated and scaled | [`alignment.ts`](../client/src/features/alignment/alignment.ts) |
| How alignment settings are saved and restored | [`alignmentConfig.ts`](../client/src/features/alignment/alignmentConfig.ts) |
| How Rozbíjač selects, cuts and classifies sections | [`SeparatorPage.tsx`](../client/src/features/separator/SeparatorPage.tsx) |
| How OSM ways and relations become editable polygons | [`osmAreas.ts`](../client/src/shared/map/osmAreas.ts) |
| How two clicks divide a polygon | [`sectionCut.ts`](../client/src/features/separator/sectionCut.ts) |
| How edited polygons become geographic vectors | [`sectionsGeoJson.ts`](../client/src/features/separator/sectionsGeoJson.ts) |
| How Vyplňovač loads sections and controls the preview | [`CompletionPage.tsx`](../client/src/features/completion/CompletionPage.tsx) |
| How the preview and exporter get their area and line objects | [`draftMap.ts`](../client/src/features/completion/draftMap.ts) |
| How the editable Mapper file is written | [`xmap.ts`](../client/src/features/completion/xmap.ts) |
| How the shared canvas pans and zooms | [`MapViewport.tsx`](../client/src/shared/map/MapViewport.tsx) |
| The Express service and its health endpoint | [`server/src/index.ts`](../server/src/index.ts) |

For an initial read, follow `App.tsx`, then `SourcesPage.tsx`, `AlignmentPage.tsx`, `SeparatorPage.tsx` and `CompletionPage.tsx`. Open the math and file-format code when you reach the corresponding calls.

## How data flows

1. The Sources page loads files or requests an online pair using the same geographic rectangle for both. Both paths go through `loadMapSources`, which parses the OSM XML and prepares the photo and its object URL. [Shared source loader](../client/src/shared/map/mapSources.ts)
2. `App.tsx` stores the loaded layers, alignment and section history in React state. They remain available while navigating between pages. Loading new sources or refreshing the browser starts a new editing session. [App state](../client/src/App.tsx)
3. The shared map code projects longitude and latitude to local metres. Zarovnávač applies a separate transform to each layer. The canvas holds its own view state for pan and zoom. [Map coordinates](../client/src/shared/map/mapCoordinates.ts)
4. The versioned JSON stores each layer's offsets, rotation, scale multiplier and opacity. Reopen it with the same inputs to restore the alignment. [JSON reader and writer](../client/src/features/alignment/alignmentConfig.ts)
5. Rozbíjač starts from the OSM polygons clipped to the source map extent. It stores cuts in the OSM layer's local coordinates so edits follow that layer if you adjust its alignment later. The export applies the alignment once and writes WGS84 longitude and latitude. Each GeoJSON polygon carries its selected `kind`, source ID and OSM tags. [Section creation](../client/src/features/separator/sections.ts) · [GeoJSON export](../client/src/features/separator/sectionsGeoJson.ts)
6. Vyplňovač converts current sections into aligned map coordinates. For a saved file, the imported geographic coordinates already include the alignment. The current section export carries polygons, so the draft gets roads, paths and watercourses from the original OSM extract. A prototype GeoJSON that also contains lines supplies its own line geometry. [GeoJSON import](../client/src/features/completion/importSections.ts) · [Draft assembly](../client/src/features/completion/draftMap.ts)
7. The SVG preview and XMAP exporter share the draft geometry and symbol palette. XMAP writes version 9, with georeferencing based on the source-area centre and the map scale selected in Sources. The reference layers and opacity sliders belong to the browser preview. [Shared symbols](../client/src/features/completion/mapperSymbols.ts) · [Mapper XML format](https://www.openorienteering.org/api-docs/mapper/file_format.html)

## Where to put changes

- Keep each page and its logic in its folder under `client/src/features/`. Use `client/src/shared/map/` for the canvas and map logic used by multiple features. Use `client/src/shared/ui/` for shared React components.
- Keep each stylesheet beside its page or shared component. Use `.module.scss` and `@use` when you need the shared Sass styles. The controls partial contains the common field label, field border and pressed button styles. Vite compiles the modules with the frontend's `sass` dependency. [Controls partial](../client/src/shared/ui/_controls.scss) · [Vite CSS preprocessors](https://vite.dev/guide/features.html#css-pre-processors)
- Keep setup commands and links in the root README, workflows and design decisions in `documentation/`, and short explanations of local behavior beside the relevant code. Update the guide in the same change when a command, file format or demo step changes.

## Planned modules

| Module | Intended responsibility |
| --- | --- |
| Zarovnávač | Align the aerial image and OSM layers. The current version supports manual rotation. Magnetic declination support is a future addition. |
