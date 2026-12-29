import { useEffect, useState, lazy, Suspense, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import {
  Play,
  Waves,
  Trophy,
  UserRound,
  Settings,
  Volume2,
  VolumeX,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  MapPin,
  Sun,
  Wind,
  Keyboard,
  Info,
  X,
  Pause,
  Lock,
  Check,
  Medal,
  LoaderCircle,
} from 'lucide-react'
import type { Ride } from './game/session'
import { modes, boards, surfers, spots, clear, keys } from './game/data'
import { audio } from './game/audio'
import { Touch } from './ui/Touch'
import './style.css'
const Scene = lazy(() => import('./game/Scene'))
let physics: Promise<void> | undefined
const defaults = {
  id: 0,
  board: 0,
  spot: 0,
  xp: 0,
  best: [0, 0, 0, 0, 0],
  volume: 0.62,
  mute: false,
  quality: matchMedia('(pointer:coarse)').matches ? 1 : 2,
  air: false,
  tube: false,
}
const initial = () => {
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.breakline || '{}'),
    } as typeof defaults
  } catch {
    return defaults
  }
}
const goals = [
  'Unlimited waves and practice',
  'Land 5 tricks and ride 3 seconds in a barrel',
  'Score as much as you can in 90 seconds',
  'One life in a growing swell',
  '60 seconds of trick scoring only',
]
const locked = [0, 1000, 4000],
  places = ['Tahiti', 'Hawaii', 'Bali'],
  full = ['Kai Reyes', 'Malia Cruz', 'Finn Reed']
const fmt = (n: number) => Math.floor(n).toLocaleString('en-US')
function BoardIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M3 21C2 14 10 3 21 2c0 10-10 20-18 19Z M4 20 19 4M4 14l6 6" />
    </svg>
  )
}
function App() {
  const [p, setP] = useState(initial),
    [panel, open] = useState(''),
    [s, setS] = useState<Ride>(),
    [, tick] = useState(0),
    [busy, loading] = useState(false)
  const saved = useRef(false)
  const change = (data: Partial<typeof p>) =>
    setP((old) => ({ ...old, ...data }))
  useEffect(() => {
    try {
      localStorage.breakline = JSON.stringify(p)
    } catch {}
  }, [p])
  useEffect(() => {
    if (!s)
      gsap.fromTo(
        '.home',
        { opacity: 0 },
        { opacity: 1, duration: 0.48, ease: 'power3.out' },
      )
  }, [!!s])
  useEffect(
    () => () => {
      s?.world.free()
    },
    [s],
  )
  const level = 1 + Math.floor(p.xp / 2000)
  async function start(mode: number) {
    if (busy) return
    loading(true)
    audio.start()
    clear()
    try {
      await (physics ??= import('./game/session').then((r) => r.initialize()))
      const { Ride } = await import('./game/session')
      setS(new Ride(mode, p.board, p.spot))
      saved.current = false
      open('')
    } catch (e) {
      console.error(e)
      open('Launch error')
    } finally {
      loading(false)
    }
  }
  function finish() {
    if (!s || saved.current) return
    saved.current = true
    s.done = true
    audio.stop()
    clear()
    change({
      best: p.best.map((v, i) =>
        i === s.mode ? Math.max(v, Math.floor(s.score)) : v,
      ),
      xp: p.xp + Math.floor(s.score),
      tube: p.tube || s.tubeTime >= 3,
      air: p.air || s.airLanded,
    })
    open('Results')
  }

  function pause() {
    clear()
    audio.stop()
    open('Paused')
  }
  function close() {
    open(s && panel !== 'Paused' ? 'Paused' : '')
  }
  useEffect(() => {
    function down(e: KeyboardEvent) {
      if (busy) return
      if (e.code === 'Escape') {
        if (panel === 'Results') return
        panel ? close() : s && pause()
        return
      }
      if (panel) return
      if (!s) {
        if (e.code === 'Enter' && document.activeElement === document.body)
          open('Play')
        return
      }
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'KeyR') {
        void start(s.mode)
        return
      }
      keys.add(e.code)
      s.press(e.code)
    }
    function up(e: KeyboardEvent) {
      keys.delete(e.code)
    }
    function blur() {
      if (s && !panel && !s.done) pause()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [panel, s, busy, p])
  const time = s
    ? Math.max(0, Math.ceil(s.duration ? s.duration - s.elapsed : s.elapsed))
    : 0
  const volume = p.mute ? 0 : p.volume
  const sound = (
    <button
      className="round"
      aria-label={volume ? 'Mute' : 'Enable sound'}
      onClick={() => change({ mute: !p.mute, volume: p.volume || 0.62 })}
    >
      {volume ? <Volume2 /> : <VolumeX />}
    </button>
  )
  const score = s ? Math.floor(s.score) : 0
  const loc = p.spot
  return (
    <main>
      {!s ? (
        <div className="landing">
          <header>
            <button className="profile" onClick={() => open('Profile')}>
              <span className={'portrait face' + p.id} />
              <span>
                <strong>{full[p.id]}</strong>
                <small>
                  LVL {String(level).padStart(2, '0')}{' '}
                  <i>
                    <b style={{ width: (p.xp % 2000) / 20 + '%' }} />
                  </i>
                </small>
              </span>
            </button>
            <nav>
              {sound}
              <button
                aria-label="Settings"
                className="round"
                onClick={() => open('Settings')}
              >
                <Settings />
              </button>
            </nav>
          </header>
          <section className="home">
            <h1>
              BREAK<em>LINE</em>
            </h1>
            <div className="menu">
              <button className="launch" onClick={() => open('Play')}>
                <Play fill="currentColor" />
                Play
                <ChevronsRight />
              </button>
              <button onClick={() => start(0)}>
                <Waves />
                Free Surf
              </button>
              <button onClick={() => open('Challenges')}>
                <Trophy />
                Challenges
              </button>
              <button onClick={() => open('Surfer')}>
                <UserRound />
                Surfer
              </button>
              <button onClick={() => open('Board')}>
                <BoardIcon />
                Board
              </button>
            </div>
          </section>
          <footer>
            <nav>
              <button onClick={() => open('Controls')}>
                <Keyboard />
                Controls
              </button>
              <button onClick={() => open('About')}>
                <Info />
                About
              </button>
            </nav>
            <button className="location" onClick={() => open('Location')}>
              <div>
                <strong>
                  <MapPin />
                  {spots[loc]}, {places[loc]}
                </strong>
                <small>
                  <Waves />
                  {['2 – 5', '3 – 6', '1 – 4'][loc]} m <Wind />
                  {[12, 16, 9][loc]} km/h <Sun />
                  {[28, 26, 30][loc]}°C
                </small>
              </div>
              <ChevronRight />
            </button>
          </footer>
        </div>
      ) : (
        <>
          <Suspense fallback={<div className="loading">Loading swell…</div>}>
            <Scene
              key={s.id}
              s={s}
              q={p.quality}
              id={p.id}
              volume={volume}
              paused={!!panel || busy}
              refresh={() => {
                if (s.done) finish()
                else tick((t) => t + 1)
              }}
            />
          </Suspense>
          {!panel && (
            <div className="hud">
              <header>
                <div>
                  <small>Score</small>
                  <strong>
                    {fmt(score)} <em>{s.combo > 1 && '×' + s.combo}</em>
                  </strong>
                </div>
                <div className="objective">
                  <small>
                    {modes[s.mode]} · {Math.floor(time / 60)}:
                    {String(time % 60).padStart(2, '0')}
                  </small>
                  {s.target}
                </div>
                <nav>
                  {sound}
                  <button aria-label="Pause" className="round" onClick={pause}>
                    <Pause fill="currentColor" />
                  </button>
                </nav>
              </header>
              <div className="readout">
                {Math.round(s.speed * 3.6)} <small>km/h</small>　<Waves />{' '}
                {s.height.toFixed(1)} <small>m</small>
              </div>
              <div className="status">
                {s.message > 0 && (
                  <strong>
                    {s.label} {s.points > 0 && <em>+{fmt(s.points)}</em>}
                  </strong>
                )}
                <small>
                  {s.fall
                    ? 'Recovering…'
                    : !s.stand
                      ? 'Pop up'
                      : s.danger > 0.18
                        ? s.face > 4
                          ? 'Steer left'
                          : s.speed < 3
                            ? 'Accelerate'
                            : 'Steer right'
                        : s.barrel
                          ? 'Inside the barrel'
                          : s.air
                            ? 'Q / E · Rotate'
                            : s.elapsed < 9
                              ? 'Steer along the wave face'
                              : ''}
                </small>
                {!s.stand && !s.fall ? (
                  <button className="action" onClick={() => s.press('Space')}>
                    Space / Tap to stand
                  </button>
                ) : null}
              </div>
              <Touch s={s} />
            </div>
          )}
        </>
      )}
      {panel && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && panel !== 'Results') close()
          }}
        >
          <article role="dialog" aria-label={panel}>
            <div className="title">
              <h2>{panel}</h2>
              {panel !== 'Results' && (
                <button className="round" aria-label="Close" onClick={close}>
                  <X />
                </button>
              )}
            </div>
            {panel === 'Play' &&
              modes.map((m, i) => (
                <button className="row" key={m} onClick={() => start(i)}>
                  <span>
                    {m}
                    <small>{goals[i]}</small>
                  </span>
                  <ChevronRight />
                </button>
              ))}
            {panel === 'Challenges' && (
              <>
                <p>
                  Land five tricks and spend three seconds inside the barrel in
                  two minutes. Steer under the curling lip and stay clear of the
                  falling water.
                </p>
                <button className="action" onClick={() => start(1)}>
                  Start challenge
                </button>
              </>
            )}
            {panel === 'Board' &&
              boards.map((b, i) => (
                <button
                  className="row"
                  key={i}
                  onClick={() => change({ board: i })}
                >
                  <em style={{ color: b.color }}>
                    <BoardIcon />
                  </em>
                  <span>
                    {b.name}
                    <small>
                      Speed {b.speed} · Turn {b.turn} · Grip {b.grip}
                    </small>
                  </span>
                  {i === p.board && <Check />}
                </button>
              ))}
            {panel === 'Surfer' &&
              full.map((n, i) => (
                <button
                  className="row"
                  key={i}
                  onClick={() => change({ id: i })}
                >
                  <i
                    className="jersey"
                    style={{
                      background: surfers[i][2],
                      borderBottomColor: surfers[i][3],
                    }}
                  />
                  {n}
                  {p.id === i && <Check />}
                </button>
              ))}
            {panel === 'Location' &&
              spots.map((n, i) => (
                <button
                  key={i}
                  disabled={p.xp < locked[i]}
                  className="row"
                  onClick={() => {
                    change({ spot: i })
                    close()
                  }}
                >
                  {n}, {places[i]}{' '}
                  {p.xp < locked[i] ? (
                    <>
                      <small>{fmt(locked[i])} XP</small>
                      <Lock />
                    </>
                  ) : (
                    i === loc && <Check />
                  )}
                </button>
              ))}
            {panel === 'Settings' && (
              <>
                <label>
                  Graphics
                  <select
                    value={p.quality}
                    onChange={(e) => change({ quality: +e.target.value })}
                  >
                    {['Low', 'Medium', 'High', 'Ultra'].map((n, i) => (
                      <option key={n} value={i}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>Sound {sound}</label>
                <label>
                  Volume
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={p.volume}
                    onChange={(e) =>
                      change({ volume: +e.target.value, mute: false })
                    }
                  />
                </label>
                <button className="action" onClick={close}>
                  Done
                </button>
              </>
            )}
            {panel === 'Profile' && (
              <>
                <p>
                  {full[p.id]} · Level {level} · {fmt(p.xp)} XP
                </p>
                {modes.map((m, i) => (
                  <label key={m}>
                    {m}
                    <em>{fmt(p.best[i])}</em>
                  </label>
                ))}
                <p>
                  <Medal /> {p.air ? 'Air specialist' : 'Land an air'} ·{' '}
                  {p.tube ? 'Tube rider' : 'Ride a barrel for 3s'}
                </p>
              </>
            )}
            {panel === 'About' && (
              <>
                <p>
                  Breakline is a single-player surfing game. Each point earns
                  one XP when you finish a session. Unlock Pipeline at 1,000 XP
                  and Uluwatu at 4,000 XP.
                </p>
                <p>Records are saved in this browser.</p>
                <p>
                  Head adapted from Infinite, 3D Head Scan by Lee Perry-Smith
                  via Three.js. Cropped and recolored under CC BY 3.0.{' '}
                  <a
                    style={{ color: 'white' }}
                    href="/head-license.txt"
                    target="_blank"
                  >
                    Credits
                  </a>
                </p>
              </>
            )}
            {panel === 'Controls' && (
              <>
                {[
                  'W / ↑|Accelerate',
                  'S / ↓|Brake or duck dive',
                  'A D / ← →|Steer',
                  'Shift|Power carve',
                  'Space|Pop up or jump',
                  'Q / E|Snap, cutback or air spin',
                  'C|Cycle camera',
                  'R|Restart',
                  'Esc|Pause',
                ].map((v) => (
                  <label key={v}>
                    <em>{v.split('|')[0]}</em>
                    {v.split('|')[1]}
                  </label>
                ))}
                <p>
                  On touchscreens use the stick, hold Carve to dig in, and tap ↑
                  to jump.
                </p>
              </>
            )}
            {panel === 'Paused' && s && (
              <>
                <button className="action" onClick={close}>
                  Resume
                </button>
                {['Controls', 'Settings'].map((v) => (
                  <button key={v} className="row" onClick={() => open(v)}>
                    {v}
                    <ChevronRight />
                  </button>
                ))}
                <button className="row" onClick={() => start(s.mode)}>
                  Restart
                </button>
                <button className="row" onClick={finish}>
                  End session
                </button>
              </>
            )}
            {panel === 'Results' && s && (
              <>
                <p>
                  {s.mode === 1
                    ? s.tricks >= 5 && s.tubeTime >= 3
                      ? 'Challenge complete'
                      : 'Challenge incomplete'
                    : modes[s.mode]}{' '}
                  · {Math.floor(s.elapsed)} s
                </p>
                <h2>
                  <em>{fmt(score)}</em> pts
                </h2>
                <label>
                  Best combo ×{s.best}
                  <span>{s.tricks} tricks</span>
                </label>
                <label>
                  Biggest wave {s.maxWave.toFixed(1)} m
                  <span>{s.tubeTime.toFixed(1)} s in tube</span>
                </label>
                <label>
                  {fmt(s.distance)} m ridden<span>{s.strikes} wipeouts</span>
                </label>
                <button className="action" onClick={() => start(s.mode)}>
                  Replay
                </button>
                <button
                  className="row"
                  onClick={() => {
                    setS(undefined)
                    open('')
                  }}
                >
                  <ChevronLeft />
                  Main menu
                </button>
              </>
            )}
            {panel === 'Launch error' && (
              <p>
                Couldn’t load the physics engine. Reload the page and try again.
              </p>
            )}
          </article>
        </div>
      )}
      {busy && (
        <div className="loading">
          <LoaderCircle /> Loading swell…
        </div>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
