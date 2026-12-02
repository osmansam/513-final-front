# Columbus Adventure frontend

The frontend is a React and TypeScript web application. It displays the
backend's game snapshot, sends movement and lifecycle requests over HTTP, and
renders the ocean chart and game results. The backend remains authoritative for
movement, enemy behavior, and win/loss outcomes.

## Run in Windows PowerShell

Start the backend separately and leave it running at `http://127.0.0.1:8080`.
From this directory, install dependencies and start Vite:

```powershell
$env:Path = "C:\Program Files\nodejs;$env:Path"
npm ci
npm run dev
```

If Node.js is installed in another directory, substitute that directory in the
`PATH` command. If dependencies are already installed, skip the install
command. Open `http://127.0.0.1:5173`.

The Vite development server proxies `/api` requests to
`http://127.0.0.1:8080`. `API_PROXY_TARGET` can override that target.
`VITE_API_BASE_URL` configures the API client's base URL for direct connections;
both example settings are in `.env.example`.

## Functional requirements

- Render the authoritative map snapshot with three distinguishable pirate types: red hunter H, orange interceptor I, and dark greedy G, plus their legend and coordinates.
- Show the latest three successful moves, newest first, with each move's turn, direction, starting cell, and destination.
- Send Undo through `POST /api/games/{id}/undo`; redraw the entire restored snapshot. Enable Undo only when a retained move exists and no request or synchronization is pending.
- Offer Undo after either result dialog so a player can return to the previous active turn. Each click reverses one retained move, up to three moves.
- Keep history in sync with the server after movement and undo. Reset and a new voyage start with empty history.
- Keep the full map visible within the available screen height. Provide movement buttons, arrow keys, WASD, reset, and new-voyage controls.

## Non-functional requirements and constraints

React and TypeScript display server data without calculating game rules. Pending actions block duplicate moves and undos. If an action response is interrupted, read the current snapshot before continuing; never retry the action automatically. The chart uses labels as well as colors, and dialogs retain keyboard focus. The frontend has no automated test suite.

## Commands

| Command                 | Purpose                                                            |
| ----------------------- | ------------------------------------------------------------------ |
| `npm.cmd ci`            | Install the exact dependencies from `package-lock.json`.           |
| `npm.cmd run dev`       | Start the development server on `127.0.0.1:5173`.                  |
| `npm.cmd run build`     | Type-check with TypeScript and create production assets in `dist`. |
| `npm.cmd run preview`   | Preview the production build on `127.0.0.1:4173`.                  |
| `npx.cmd tsc --version` | Print the project's locally installed TypeScript version.          |

## How to play and chart legend

Start a game from the welcome screen. An optional integer seed makes the map
reproducible; leaving it blank creates a random map. Move one cell at a time
with the arrow keys, WASD, or the on-screen controls. Blocked movement does not
advance a turn. Reach the treasure without colliding with an enemy.

The default chart is 20 columns by 20 rows. Columns use letters from west to
east, and rows use numbers from north to south; for example, `A1` is the
top-left cell. The chart scales to the available screen height so all rows remain visible.

| Symbol                       | Appearance                                | Meaning                                                                             |
| ---------------------------- | ----------------------------------------- | ----------------------------------------------------------------------------------- |
| Your ship                    | Blue ship on a blue cell, labeled **YOU** | The player-controlled Columbus ship.                                                |
| Treasure                     | Amber chest                               | Reach this cell safely to win.                                                      |
| Island                       | Green island on land                      | Blocks movement.                                                                    |
| Hunter pirate                | Red pirate ship labeled **H**             | Pursues the player by a shortest navigable route.                                   |
| Interceptor pirate           | Orange pirate ship labeled **I**          | Predicts the player's recent direction and heads toward a point ahead.              |
| Greedy pirate | Dark ship labeled **G** | Chases along the larger distance axis and tries the other axis if blocked. |
| Standard pirate (if present) | Red pirate ship without a letter          | Standard pirate symbol; generated games use hunter, interceptor, and greedy types.       |
| Sea monster                  | Purple creature with tentacles            | Moves within its patrol rectangle and can catch the player.                         |
| Patrol area                  | Dashed, translucent purple rectangle      | Inclusive monster movement bounds. Toggle these with **Show monster patrol areas**. |
| Ocean                        | Pale blue grid                            | Water cells that ships can navigate unless blocked by the map edge.                 |

Undo reverses the most recent successful turn, including enemy positions and game status. Up to three saved turns can be undone one by one; blocked moves do not enter history. The last-three-moves panel uses the history returned by the backend. Reset clears it.

The legend is repeated below the chart. The voyage details also show entity
positions, island coordinates, and monster patrol bounds. Symbols have visible
labels and accessible text equivalents; color is not the only distinction.

## Frontend packages

Declared in `package.json`:

**Runtime**

| Package     | Version | Purpose                              |
| ----------- | ------- | ------------------------------------ |
| `react`     | 19.3.1  | UI components and application state. |
| `react-dom` | 19.3.1  | Mounts React into the browser DOM.   |

**Development and build**

| Package                | Version | Purpose                                    |
| ---------------------- | ------- | ------------------------------------------ |
| `typescript`           | 7.0.2   | Static type checking.                      |
| `vite`                 | 8.3.8   | Development server and production bundler. |
| `@vitejs/plugin-react` | 6.3.0   | React support for Vite.                    |
| `tailwindcss`          | 4.3.5   | Utility CSS framework.                     |
| `@tailwindcss/vite`    | 4.3.5   | Tailwind integration for Vite.             |
| `@types/react`         | 19.3.0  | React TypeScript declarations.             |
| `@types/react-dom`     | 19.3.0  | React DOM TypeScript declarations.         |
| `@types/node`          | 26.6.6  | Node.js TypeScript declarations.           |

## Frontend source guide

Application code is under `src/`.

### Application, API, and styling

| File                | Responsibility                                                                                       |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `src/main.tsx`      | React entry point; mounts `App` and loads global CSS.                                                |
| `src/App.tsx`       | Chooses the welcome/chart screen and manages dialogs and game actions.                               |
| `src/index.css`     | Tailwind import and global base, button, focus, and reduced-motion styles.                           |
| `src/api/client.ts` | HTTP methods for health, create, retrieve, move, undo, reset, and delete; handles timeouts and API errors. |
| `src/api/types.ts`  | TypeScript API types for positions, snapshots, entities, move history, actions, and states.                        |

### Components (`src/components/`)

| File                   | Responsibility                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------- |
| `WelcomeScreen.tsx`    | Connection status, seed form, start/reconnect actions, and instructions.            |
| `GameChart.tsx`        | Chart page, legend, status, enemy positions, patrol details, three-move history, and Undo controls. |
| `OceanMap.tsx`         | Accessible SVG ocean grid, coordinates, island/entity markers, and patrol overlays. |
| `MapSymbol.tsx`        | Entity artwork, text labels, colors, and pirate-symbol mapping.                     |
| `MovementControls.tsx` | Arrow/WASD movement, direction buttons, feedback, and chart refresh.                |
| `Dialog.tsx`           | Accessible modal for confirmations and game results.                                |

### Hooks (`src/hooks/`)

| File                     | Responsibility                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `useGameChart.ts`        | Creates and updates the game, synchronizes interrupted requests, and cleans up sessions. |
| `useServerConnection.ts` | Checks backend health and handles reconnect attempts.                                    |
| `useMovementKeys.ts`     | Maps arrow keys and WASD to moves while avoiding inputs inside forms/dialogs.            |
| `useChartViewport.ts`    | Scrolls the chart to keep the player's column visible.                                   |

### Helpers (`src/game/`)

| File               | Responsibility                                             |
| ------------------ | ---------------------------------------------------------- |
| `chartGeometry.ts` | SVG cell and chart margin dimensions.                      |
| `coordinates.ts`   | Formats coordinates as lettered columns and numbered rows. |
| `seed.ts`          | Validates an optional integer game seed.                   |

### Configuration

| File                | Responsibility                                                      |
| ------------------- | ------------------------------------------------------------------- |
| `index.html`        | Browser document shell and React entry script.                      |
| `package.json`      | Dependency declarations and npm scripts.                            |
| `package-lock.json` | Exact dependency tree for reproducible installs.                    |
| `tsconfig.json`     | Strict TypeScript compiler settings.                                |
| `vite.config.ts`    | Vite plugins and API proxy configuration.                           |
| `.env.example`      | Example API base URL and proxy target.                              |
| `.gitignore`        | Excludes dependencies, build output, coverage, and local env files. |

## Testing

The required JUnit tests for `Ship` and `GameSession` are in the backend project.
This frontend contains no automated test suite.
