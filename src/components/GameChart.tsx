import { useState } from 'react'
import { useChartViewport } from '../hooks/useChartViewport'
import type { GameSnapshot } from '../api/types'
import { formatCoordinate } from '../game/coordinates'
import { MapSymbol, pirateSymbol, symbolLabels } from './MapSymbol'
import type { MapSymbolKind } from './MapSymbol'
import { OceanMap } from './OceanMap'
import { MovementControls } from './MovementControls'
import type { MovementProps } from './MovementControls'

const legend: MapSymbolKind[] = ['player', 'treasure', 'island', 'hunter', 'interceptor', 'greedy', 'monster']
const stateLabels = { PLAYING: 'Exploring', WON: 'Treasure found', LOST: 'Voyage ended' }

export function GameChart({ snapshot, movement, paused = false, actions }: { snapshot: GameSnapshot; movement?: MovementProps; paused?: boolean; actions?: { busy: boolean; onReset: () => void; onNew: () => void; onUndo: () => void } }) {
  const viewport = useChartViewport(snapshot.player.x, snapshot.width)
  const [showPatrolAreas, setShowPatrolAreas] = useState(true)
  const history = snapshot.history ?? []
  const enemies = [
    ...snapshot.pirates.map(pirate => ({ id: pirate.id, kind: pirateSymbol(pirate.type), position: pirate.position })),
    ...snapshot.monsters.map(monster => ({ id: monster.id, kind: 'monster' as const, position: monster.position })),
  ]
  return (
    <section aria-labelledby="chart-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <h1 id="chart-title" tabIndex={-1} className="text-2xl font-bold">Your ocean chart</h1>
        <div className="flex gap-3 text-xs text-gray-800"><span>{snapshot.width} × {snapshot.height} ocean</span><span aria-hidden="true">·</span><span>Turn {snapshot.turnCount}</span></div>
      </div>
      {actions && <div className="mb-5 flex flex-wrap gap-3">
        <button type="button" disabled={actions.busy} onClick={actions.onReset}>Reset voyage</button>
        <button type="button" disabled={actions.busy} onClick={actions.onNew}>New voyage</button>
        <button type="button" disabled={actions.busy || paused || movement?.needsSync || history.length === 0} onClick={actions.onUndo}>Undo last move</button>
      </div>}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,calc(100dvh-16rem))_240px] lg:justify-center">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
            <p className="text-xs text-gray-800">North ↑</p>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-800">
              <input type="checkbox" checked={showPatrolAreas} onChange={event => setShowPatrolAreas(event.target.checked)} className="size-4 accent-violet-300" />
              Show monster patrol areas
            </label>
          </div>
          <div ref={viewport} tabIndex={0} role="region" aria-label="Scrollable ocean chart" className="overflow-auto rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
            <OceanMap snapshot={snapshot} showPatrolAreas={showPatrolAreas} />
          </div>
          <ul aria-label="Map legend" className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-gray-300 pt-4 sm:grid-cols-3">
            {legend.map(kind => <li key={kind} className="flex items-center gap-2 text-xs text-gray-800"><MapSymbol kind={kind} className="size-7 shrink-0" /><span>{symbolLabels[kind]}</span></li>)}
          </ul>
          <details className="mt-4 border-t border-gray-300 pt-4 text-xs text-gray-800">
            <summary className="min-h-11 cursor-pointer rounded-sm py-3 font-semibold text-gray-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">Map details</summary>
            <p className="mb-3 leading-6">Islands block movement. Monster patrol bounds include every cell between the listed corners.</p>
            <h2 className="mb-2 font-semibold text-gray-800">Islands ({snapshot.islands.length})</h2>
            {snapshot.islands.length > 0 ? <ul aria-label="Island coordinates" className="mb-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {[...snapshot.islands].sort((a, b) => a.y - b.y || a.x - b.x).map(position =>
                <li key={`${position.x}-${position.y}`} className="tabular-nums">{formatCoordinate(position)}</li>)}
            </ul> : <p className="mb-4">No islands on this chart.</p>}
            <h2 className="mb-2 font-semibold text-gray-800">Monster patrol areas</h2>
            {snapshot.monsters.length > 0 ? <ul aria-label="Monster patrol bounds" className="space-y-2 leading-6">
              {snapshot.monsters.map((monster, index) => <li key={monster.id}>
                Sea monster {index + 1}: {formatCoordinate({ x: monster.roamingArea.minX, y: monster.roamingArea.minY })} to {formatCoordinate({ x: monster.roamingArea.maxX, y: monster.roamingArea.maxY })}, inclusive
              </li>)}
            </ul> : <p>No monster patrol areas.</p>}
          </details>
        </div>
        <aside aria-label="Voyage details" className="space-y-4 lg:sticky lg:top-6">
          {movement && <MovementControls {...movement} disabled={paused || snapshot.state !== 'PLAYING' || movement.needsSync} />}
          <section >
            <h2 className="font-bold">Game status</h2>
            <dl className="mt-2 space-y-1 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-gray-800">Your position</dt><dd className="font-semibold text-gray-800">{formatCoordinate(snapshot.player)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-gray-800">Treasure</dt><dd className="font-semibold text-gray-800">{formatCoordinate(snapshot.treasure)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-gray-800">Voyage</dt><dd>{stateLabels[snapshot.state]}</dd></div>
            </dl>
          </section>
          <section >
            <h2 className="font-bold">Enemies</h2>
            <p className="mt-2 text-xs text-gray-800">{snapshot.pirates.length} pirate ships · {snapshot.monsters.length} sea monsters</p>
            <ul aria-label="Enemy positions" className="mt-2 space-y-1">
              {enemies.map(enemy => <li key={enemy.id} className="flex items-center gap-2">
                <span className="flex-1 text-xs text-gray-800">{symbolLabels[enemy.kind]}</span>
                <span className="text-xs tabular-nums text-gray-800">{formatCoordinate(enemy.position)}</span>
              </li>)}
            </ul>
            {enemies.length === 0 && <p className="mt-4 text-sm text-gray-800">No enemies in sight.</p>}
          </section>
          <section aria-labelledby="history-title" aria-live="polite">
            <h2 id="history-title" className="font-bold">Last three moves</h2>
            {history.length === 0 ? <p className="mt-2 text-xs text-gray-800">No recent moves to undo.</p> : <ol className="mt-2 space-y-2 text-xs" aria-label="Recent moves">
              {history.map(move => <li key={move.turn}>
                <span className="font-semibold">Turn {move.turn}: {move.direction.toLowerCase()}</span>
                <span className="ml-2">{formatCoordinate(move.from)} to {formatCoordinate(move.to)}</span>
              </li>)}
            </ol>}
          </section>
        </aside>
      </div>
    </section>
  )
}
