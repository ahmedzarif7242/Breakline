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
  Award,
  LoaderCircle,
} from 'lucide-react'
import type { Ride } from './game/session'
import { modes, boards, surfers, spots, clear, keys } from './game/data'
import { audio } from './game/audio'
import { Touch } from './ui/Touch'
import { BoardShape, Keys, Meter, Swell } from './ui/parts'
import './style.css'
const Scene = lazy(() => import('./game/Scene'))
let physics: Promise<void> | undefined
const coarse = matchMedia('(pointer:coarse)').matches
const defaults = {
  id: 0,
  board: 0,
  spot: 0,
  xp: 0,
  best: [0, 0, 0, 0, 0],
  volume: 0.62,
  mute: false,
  quality: coarse ? 1 : 2,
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
const forecast = [
  { low: 2, high: 5, wind: 12, air: 28 },
  { low: 3, high: 6, wind: 16, air: 26 },
  { low: 1, high: 4, wind: 9, air: 30 },
]
const keyboard = [
  ['W up', 'Accelerate'],
  ['S down', 'Brake, or duck dive while paddling'],
  ['A D left right', 'Steer'],
  ['Shift', 'Power carve'],
  ['Space', 'Stand up, then jump'],
  ['Q', 'Snap, or backside spin in the air'],
  ['E', 'Cutback, or frontside spin in the air'],
  ['C', 'Change camera'],
  ['R', 'Restart'],
  ['Esc', 'Pause'],
]
const touch = [
  ['Stick', 'Steer, accelerate and brake'],
  ['Carve', 'Hold while steering to dig in'],
  ['Snap', 'Snap, or backside spin in the air'],
  ['Cut', 'Cutback, or frontside spin in the air'],
  ['up', 'Stand up, then jump'],
]
const fmt = (n: number) => Math.floor(n).toLocaleString('en-US')
const clock = (n: number) =>
  Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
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
  const before = useRef({ best: 0, xp: 0 })
  const dialog = useRef<HTMLElement>(null)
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
  // Move focus into each panel so keyboard and screen reader users land in it.
  useEffect(() => {
    if (panel) dialog.current?.focus({ preventScroll: true })
  }, [panel])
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
    before.current = { best: p.best[s.mode], xp: p.xp }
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
  const loader = (
    <div className="loading" role="status">
      <LoaderCircle /> Loading swell…
    </div>
  )
  const score = s ? Math.floor(s.score) : 0
  const loc = p.spot
  const rushed = !!s?.duration && time <= 10
  const next = locked.findIndex((v) => v > p.xp)
  const opened = locked.findIndex((v) => v > before.current.xp && v <= p.xp)
  const hint = !s
    ? ''
    : s.fall
      ? 'Recovering…'
      : !s.stand
        ? ''
        : s.danger > 0.18
          ? s.face > 4
            ? 'Steer left'
            : s.speed < 3
              ? 'Accelerate'
              : 'Steer right'
          : s.barrel
            ? 'Inside the barrel'
            : s.air
              ? coarse
                ? 'Snap or Cut to spin'
                : 'Q or E to spin'
              : s.elapsed < 9
                ? 'Steer along the wave face'
                : ''
  return (
    <main className={panel ? 'docked' : ''}>
      {!s ? (
        <div className="landing">
          <header>
            <button className="profile" onClick={() => open('Profile')}>
              <span className={'portrait face' + p.id} />
              <span>
                <strong>{full[p.id]}</strong>
                <small>
                  Level {level}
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
                  {forecast[loc].low}–{forecast[loc].high} m <Wind />
                  {forecast[loc].wind} km/h <Sun />
                  {forecast[loc].air}°C
                </small>
              </div>
              <ChevronRight />
            </button>
          </footer>
        </div>
      ) : (
        <>
          <Suspense fallback={loader}>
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
                <div className="tally">
                  <small>Score</small>
                  <strong>
                    {fmt(score)} <em>{s.combo > 1 && '×' + s.combo}</em>
                  </strong>
                  {s.combo > 1 && (
                    <i className="chain">
                      <b style={{ width: Math.max(0, s.chain) * 25 + '%' }} />
                    </i>
                  )}
                </div>
                <div className={'objective' + (rushed ? ' rushed' : '')}>
                  <small>{modes[s.mode]}</small>
                  <strong>{clock(time)}</strong>
                  <span>{s.target}</span>
                </div>
                <nav>
                  {sound}
                  <button aria-label="Pause" className="round" onClick={pause}>
                    <Pause fill="currentColor" />
                  </button>
                </nav>
              </header>
              <div className="readout">
                <span>
                  {Math.round(s.speed * 3.6)} <small>km/h</small>
                </span>
                <span>
                  <Waves /> {s.height.toFixed(1)} <small>m</small>
                </span>
              </div>
              <div className="status">
                {s.message > 0 && (
                  <strong
                    key={s.tricks + '/' + s.strikes}
                    className={s.fall ? 'trick wiped' : 'trick'}
                  >
                    {s.label} {s.points > 0 && <em>+{fmt(s.points)}</em>}
                  </strong>
                )}
                {hint && (
                  <span className={'hint' + (s.danger > 0.18 ? ' warn' : '')}>
                    {hint}
                  </span>
                )}
                {!s.stand && !s.fall ? (
                  <button className="action" onClick={() => s.press('Space')}>
                    {coarse ? 'Tap to stand' : 'Space to stand'}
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
          <article
            role="dialog"
            aria-modal="true"
            aria-label={panel}
            tabIndex={-1}
            ref={dialog}
            key={panel}
          >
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
                  {p.best[i] > 0 && (
                    <span className="record">
                      <small>Best</small>
                      {fmt(p.best[i])}
                    </span>
                  )}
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
                  className="row pick"
                  key={i}
                  aria-pressed={i === p.board}
                  onClick={() => change({ board: i })}
                >
                  <BoardShape color={b.color} width={0.55 + b.turn * 0.42} />
                  <span>
                    {b.name}
                    <span className="meters">
                      <Meter label="Speed" value={b.speed} min={6} max={14} />
                      <Meter label="Turn" value={b.turn} min={0.5} max={1.32} />
                      <Meter label="Grip" value={b.grip} min={0.4} max={1.18} />
                    </span>
                  </span>
                  {/* Always there, so the meters keep one length and compare. */}
                  <Check className={i === p.board ? '' : 'off'} />
                </button>
              ))}
            {panel === 'Surfer' &&
              full.map((n, i) => (
                <button
                  className="row pick"
                  key={i}
                  aria-pressed={i === p.id}
                  onClick={() => change({ id: i })}
                >
                  <span className="kit">
                    <i
                      className="jersey"
                      style={{
                        background: surfers[i][2],
                        borderBottomColor: surfers[i][3],
                      }}
                    />
                  </span>
                  {n}
                  {p.id === i && <Check />}
                </button>
              ))}
            {panel === 'Location' &&
              spots.map((n, i) => (
                <button
                  key={i}
                  disabled={p.xp < locked[i]}
                  className="row pick"
                  aria-pressed={i === loc}
                  onClick={() => {
                    change({ spot: i })
                    close()
                  }}
                >
                  <Swell height={forecast[i].high} />
                  <span>
                    {n}, {places[i]}
                    <small>
                      {p.xp < locked[i]
                        ? `Unlocks at ${fmt(locked[i])} XP, ${fmt(locked[i] - p.xp)} to go`
                        : `${forecast[i].low}–${forecast[i].high} m waves, ${forecast[i].wind} km/h wind`}
                    </small>
                  </span>
                  {p.xp < locked[i] ? <Lock /> : i === loc && <Check />}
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
                  {full[p.id]} is level {level} with {fmt(p.xp)} XP.
                </p>
                <h3>Best scores</h3>
                {modes.map((m, i) => (
                  <label key={m}>
                    {m}
                    {p.best[i] ? (
                      <em className="figure">{fmt(p.best[i])}</em>
                    ) : (
                      <small>Not ridden yet</small>
                    )}
                  </label>
                ))}
                <h3>Achievements</h3>
                {[
                  [p.air, 'Air specialist', 'Land a jump'],
                  [p.tube, 'Tube rider', 'Spend 3 seconds in the barrel'],
                ].map(([done, name, how]) => (
                  <div
                    key={name as string}
                    className={'medal' + (done ? ' won' : '')}
                  >
                    {done ? <Award /> : <Lock />}
                    <span>
                      {name}
                      <small>{done ? 'Earned' : how}</small>
                    </span>
                  </div>
                ))}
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
                    href={import.meta.env.BASE_URL + 'head-license.txt'}
                    target="_blank"
                  >
                    Credits
                  </a>
                </p>
              </>
            )}
            {panel === 'Controls' &&
              (coarse ? [touch, keyboard] : [keyboard, touch]).map((list) => (
                <section key={list[0][0]}>
                  <h3>{list === touch ? 'Touch' : 'Keyboard'}</h3>
                  {list.map(([k, what]) => (
                    <div className="control" key={k}>
                      <Keys of={k} />
                      {what}
                    </div>
                  ))}
                </section>
              ))}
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
                    : modes[s.mode]}
                  , {clock(Math.floor(s.elapsed))} on the water
                </p>
                <div className="final">
                  <strong>{fmt(score)}</strong>
                  <span>
                    {score > before.current.best
                      ? 'New best score'
                      : 'Best ' + fmt(before.current.best)}
                  </span>
                </div>
                <dl>
                  {[
                    ['Tricks', s.tricks],
                    ['Best combo', '×' + s.best],
                    ['Wipeouts', s.strikes],
                    ['Biggest wave', s.maxWave.toFixed(1) + ' m'],
                    ['In the barrel', s.tubeTime.toFixed(1) + ' s'],
                    ['Distance', fmt(s.distance) + ' m'],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="gain">
                  <span>
                    Level {level}
                    <em>+{fmt(score)} XP</em>
                  </span>
                  <i>
                    <b style={{ width: (p.xp % 2000) / 20 + '%' }} />
                  </i>
                  {opened > 0 ? (
                    <small>{spots[opened]} unlocked</small>
                  ) : (
                    next > 0 && (
                      <small>
                        {fmt(locked[next] - p.xp)} XP to unlock {spots[next]}
                      </small>
                    )
                  )}
                </div>
                <button className="action" onClick={() => start(s.mode)}>
                  Replay
                </button>
                <button
                  className="row back"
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
      {busy && loader}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
