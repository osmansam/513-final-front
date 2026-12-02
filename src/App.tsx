import { useEffect, useRef, useState } from 'react'
import { Dialog } from './components/Dialog'
import { GameChart } from './components/GameChart'
import { WelcomeScreen } from './components/WelcomeScreen'
import { useGameChart } from './hooks/useGameChart'
import { useServerConnection } from './hooks/useServerConnection'

export default function App() {
  const connection = useServerConnection()
  const chart = useGameChart()
  const { status } = connection
  const gameId = chart.game?.id ?? null
  const previousGameId = useRef<string | null>(null)
  useEffect(() => {
    if (previousGameId.current !== gameId) document.querySelector<HTMLElement>('main h1')?.focus()
    previousGameId.current = gameId
  }, [gameId])
  const [confirmation, setConfirmation] = useState<'reset' | 'new' | null>(null)
  const [dismissedResult, setDismissedResult] = useState<string | null>(null)
  useEffect(() => {
    // A refreshed snapshot can confirm undo even when the original response was lost.
    if (chart.game?.snapshot.state === 'PLAYING') setDismissedResult(null)
  }, [chart.game?.snapshot.state])
  const resultKey = chart.game ? `${chart.game.id}:${chart.game.snapshot.state}:${chart.game.snapshot.turnCount}` : null
  const resultOpen = Boolean(chart.game && chart.game.snapshot.state !== 'PLAYING' && dismissedResult !== resultKey && !confirmation)
  const modalOpen = Boolean(chart.game && confirmation) || resultOpen
  const reset = async () => { await chart.resetVoyage(); setConfirmation(null); setDismissedResult(null) }
  const leave = () => { chart.leaveVoyage(); setConfirmation(null); setDismissedResult(null) }
  const undo = async () => { if (await chart.undoMove()) setDismissedResult(null) }
  return (
    <>
    <div inert={modalOpen} className="min-h-screen text-gray-800">
      <a href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus() }}
        className="sr-only z-50 rounded-sm bg-gray-200 px-4 py-3 text-gray-900 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to main content</a>
      <header className="border-b border-gray-300">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <p>CS 513 Final Project</p>
          </div>
          <div role="status" aria-live="polite" className="flex items-center gap-2 px-2 py-1 text-xs text-gray-800">
            {status === 'connected' ? 'Connected' : status === 'checking' ? 'Connecting' : 'Unavailable'}
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {chart.game ? <GameChart snapshot={chart.game.snapshot} paused={modalOpen}
          actions={{ busy: chart.acting, onReset: () => setConfirmation('reset'), onNew: () => setConfirmation('new'), onUndo: () => { void undo() } }} movement={{
          onMove: chart.move, onRefresh: chart.refreshChart, busy: chart.acting,
          needsSync: chart.needsSync, feedback: chart.feedback, error: chart.moveError,
        }} /> : <WelcomeScreen connection={connection}
          onOpenChart={seed => { void chart.openChart(seed) }} opening={chart.loading} chartError={chart.error} />}
      </main>
      <footer className="border-t border-gray-300">
        <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-4 py-4 text-xs text-gray-800 sm:px-6">
          <p>Columbus Adventure</p>
        </div>
      </footer>
    </div>
    {confirmation && chart.game && <Dialog title={confirmation === 'reset' ? 'Reset this voyage?' : 'Leave this voyage?'}
      description={confirmation === 'reset' ? 'This clears your progress. If you entered a seed, the same map will be used. Otherwise, you get a new map.' : 'This ends your current game and takes you back to the start screen.'}
      onClose={() => { if (!chart.acting) setConfirmation(null) }}>
      <div className="mt-6 flex flex-wrap gap-3">
        <button data-autofocus type="button" disabled={chart.acting} onClick={() => setConfirmation(null)}>Keep playing</button>
        <button type="button" disabled={chart.acting} onClick={() => { if (confirmation === 'reset') void reset(); else leave() }}>
          {chart.acting ? 'Resetting…' : confirmation === 'reset' ? 'Confirm reset' : 'Back to start'}
        </button>
      </div>
    </Dialog>}
    {resultOpen && chart.game && <Dialog title={chart.game.snapshot.state === 'WON' ? 'Treasure found!' : 'Caught at sea'}
      description={chart.game.snapshot.state === 'WON' ? `You reached the treasure after ${chart.game.snapshot.turnCount} turns. You won!` : `Your voyage ended after ${chart.game.snapshot.turnCount} turns. Try again with a new game.`}
      onClose={() => { if (!chart.acting) setDismissedResult(resultKey) }}>
      {chart.moveError && <p role="alert" className="mt-4 text-sm text-red-700">{chart.moveError}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button type="button" disabled={chart.acting || chart.needsSync || !chart.game.snapshot.history?.length} className="sm:col-span-2" onClick={() => { void undo() }}>Undo last move</button>
        <button type="button" disabled={chart.acting} onClick={() => { void reset() }}>{chart.acting ? 'Preparing…' : 'Play again'}</button>
        <button type="button" disabled={chart.acting} onClick={leave}>New voyage</button>
        <button data-autofocus type="button" disabled={chart.acting} className="sm:col-span-2" onClick={() => setDismissedResult(resultKey)}>View chart</button>
      </div>
    </Dialog>}
    </>
  )
}
