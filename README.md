# Orienteering Maps

Prepare an editable orienteering map. Load an OpenStreetMap extract and aerial image, align them in Zarovnávač, split and classify sections in Rozbíjač, and export an OpenOrienteering Mapper file from Vyplňovač. The default map scale is 1:4000.

## Run locally

Use the project's Node.js environment. The frontend was checked with Node.js 26.

```sh
cd client
npm ci
npm run dev
```

Open the local address printed by Vite. Run `npm run lint` and `npm run build` from `client/` to check frontend changes.

The map workflow runs in the browser. To work on the separate Express service, open a second terminal at the repository root.

```sh
cd server
npm ci
npm run dev
```

The server exposes `GET http://127.0.0.1:3001/api/health`. Run `npm run typecheck` from `server/` to check server changes.

## Guides

- Run the workflow from loading sources to opening the exported map in Mapper. [Map preparation demo](documentation/demo.md)
- Find the files responsible for each step and see where to add code or documentation. [Code and project structure](documentation/architecture.md)
