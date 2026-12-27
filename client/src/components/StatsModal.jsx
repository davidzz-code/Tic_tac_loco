import { useEffect, useRef, useState } from 'react'
import { BarChart3Icon, XIcon, FlameIcon, CpuIcon, UsersIcon, GlobeIcon, Trash2Icon, TrophyIcon } from 'lucide-react'
import { DIFFICULTY, TURNS } from '../constants'
import { loadStats, resetStats } from '../stats'
import { formatDuration } from '../stopwatch'
import { useI18n } from '../i18n/i18n'
import Mark from './Mark'
import ConfirmDialog from './ConfirmDialog'
import AchievementsList from './AchievementsList'
import IconButton from './IconButton'
import { totalPlayed as countPlayed, syncAchievementsFromStats } from '../achievements'

function formatPlayTime(ms) {
  const minutes = Math.floor(ms / 60000)
  if (minutes < 1) return '< 1 min'
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

const winRate = (record) => (record.played ? Math.round((record.wins / record.played) * 100) : 0)

function Tile({ label, value }) {
  return (
    <div className="flex-1 min-w-0 rounded-xl bg-white/[0.04] px-3 py-3 text-center">
      <div className="text-xl font-semibold text-white tabular-nums truncate">{value}</div>
      <div className="mt-0.5 text-[13px] text-gray-400 leading-tight">{label}</div>
    </div>
  )
}

function Section({ icon: Icon, title, children }) {
  return (
    <section className="mt-5">
      <h3 className="flex items-center gap-2 mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
        <Icon className="h-4 w-4 text-yellow-500" />
        {title}
      </h3>
      {children}
    </section>
  )
}

// Win/loss/draw record with win rate and streaks (vs AI per difficulty, and online).
function RecordRow({ label, record }) {
  const { t } = useI18n()
  const plural = (n, one, many) => `${n} ${t(n === 1 ? one : many)}`
  const rate = winRate(record)
  return (
    <div className="rounded-xl bg-white/[0.04] px-3 py-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-gray-100">{label}</span>
        <span className="text-lg font-semibold text-white tabular-nums">{record.played ? `${rate}%` : '—'}</span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-white/10 overflow-hidden" role="presentation">
        <div className="h-full rounded-full bg-yellow-600 transition-[width] duration-500" style={{ width: `${rate}%` }} />
      </div>
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-gray-400 tabular-nums">
        <span>{record.played} {t(record.played === 1 ? 'stats.game' : 'stats.games')}</span>
        <span>{plural(record.wins, 'stats.win', 'stats.winsWord')} · {plural(record.losses, 'stats.loss', 'stats.lossesWord')} · {plural(record.draws, 'stats.draw', 'stats.drawsWord')}</span>
        {record.bestStreak > 0 && (
          <span className="inline-flex items-center gap-1">
            <FlameIcon className="h-3.5 w-3.5 text-orange-400" />
            {record.streak} ({t('stats.best')} {record.bestStreak})
          </span>
        )}
        {record.fastestWinMs !== null && <span>{t('stats.fastestWin')} {formatDuration(record.fastestWinMs)}</span>}
      </div>
    </div>
  )
}

const TABS = [['stats', BarChart3Icon, 'stats.title'], ['achievements', TrophyIcon, 'achievements.title']]
const SWIPE_MIN_PX = 50

export default function StatsModal({ initialTab = 'stats', onClose }) {
  const { t } = useI18n()
  const [stats, setStats] = useState(() => {
    const saved = loadStats()
    syncAchievementsFromStats(saved)
    return saved
  })
  const [confirmReset, setConfirmReset] = useState(false)
  const [tab, setTab] = useState(initialTab)
  const tabIndex = TABS.findIndex(([id]) => id === tab)
  const touchStart = useRef(null)

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  function selectTab(id) {
    if (id !== tab) setTab(id)
  }

  // Horizontal swipe on touch screens switches tabs.
  function onTouchStart(e) {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  function onTouchEnd(e) {
    if (!touchStart.current) return
    const dx = e.changedTouches[0].clientX - touchStart.current.x
    const dy = e.changedTouches[0].clientY - touchStart.current.y
    touchStart.current = null
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < Math.abs(dy) * 1.5) return
    const next = TABS[tabIndex + (dx < 0 ? 1 : -1)]
    if (next) selectTab(next[0])
  }

  const aiRecords = Object.values(stats.ai)
  const totalPlayed = countPlayed(stats)
  const bestStreak = Math.max(stats.online.bestStreak, ...aiRecords.map((r) => r.bestStreak))

  const statsPanel = totalPlayed === 0 ? (
    <p className="py-10 text-center text-sm text-gray-400">{t('stats.empty')}</p>
  ) : (
    <>
      <div className="mt-4 flex gap-2">
        <Tile label={t('stats.played')} value={totalPlayed} />
        <Tile label={t('stats.timePlayed')} value={formatPlayTime(stats.totalTimeMs)} />
        <Tile label={t('stats.bestStreak')} value={bestStreak} />
      </div>

      <Section icon={CpuIcon} title={t('stats.vsAi')}>
        <div className="flex flex-col gap-2">
          {Object.values(DIFFICULTY).map((level) => (
            <RecordRow key={level} label={t(`difficulty.${level}`)} record={stats.ai[level]} />
          ))}
        </div>
      </Section>

      {stats.local.played > 0 && (
        <Section icon={UsersIcon} title={t('stats.local')}>
          <div className="rounded-xl bg-white/[0.04] px-3 py-3 flex items-center justify-around text-white tabular-nums">
            <span className="flex items-center gap-2"><span className="w-5 h-5 flex"><Mark value={TURNS.X} /></span>{stats.local.xWins}</span>
            <span className="flex flex-col items-center leading-tight">
              <span>{stats.local.draws}</span>
              <span className="text-[13px] text-gray-400">{t('result.draws')}</span>
            </span>
            <span className="flex items-center gap-2">{stats.local.oWins}<span className="w-5 h-5 flex"><Mark value={TURNS.O} /></span></span>
          </div>
        </Section>
      )}

      {stats.online.played > 0 && (
        <Section icon={GlobeIcon} title={t('stats.online')}>
          <RecordRow label={t('stats.onlineGames')} record={stats.online} />
        </Section>
      )}

      <button
        className="mt-6 mx-auto flex items-center gap-1.5 min-h-11 px-3 rounded-lg bg-transparent border-0 text-[13px] text-gray-400 [@media(hover:hover)]:hover:text-red-300 transition-colors"
        onClick={() => setConfirmReset(true)}
      >
        <Trash2Icon className="h-4 w-4" />
        {t('stats.reset')}
      </button>
    </>
  )

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center items-center bg-black/60 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t(tab === 'stats' ? 'stats.title' : 'achievements.title')}
        className="winner-modal flex flex-col w-full max-w-md h-full max-h-[42rem] p-4 sm:p-5 rounded-2xl bg-[#2b2b2b] border border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <header className="shrink-0 flex items-center justify-between">
          <div className="relative grid grid-cols-2 p-1 rounded-xl bg-white/[0.06]" role="tablist">
            {/* Highlight that slides under the selected tab */}
            <span
              aria-hidden="true"
              className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg bg-[#3a3a3a] shadow transition-transform duration-300 ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${tabIndex * 100}%)` }}
            />
            {TABS.map(([id, Icon, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => selectTab(id)}
                className={`relative flex items-center justify-center gap-1.5 min-h-11 px-3 rounded-lg border-0 bg-transparent text-sm font-medium transition-colors duration-300 ${
                  tab === id ? 'text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Icon className={`h-4 w-4 transition-colors duration-300 ${tab === id ? 'text-yellow-500' : ''}`} />
                {t(label)}
              </button>
            ))}
          </div>
          <IconButton label={t('common.close')} className="-mr-2" onClick={onClose}>
            <XIcon className="h-6 w-6" />
          </IconButton>
        </header>

        {/* Fixed-height viewport: the panels sit side by side, slide, and each scrolls on its own. */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <div
            className="flex h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
            style={{ transform: `translateX(-${tabIndex * 100}%)` }}
          >
            {[statsPanel, <AchievementsList key="achievements" stats={stats} />].map((panel, i) => (
              <div
                key={TABS[i][0]}
                role="tabpanel"
                aria-hidden={i !== tabIndex}
                className="w-full shrink-0 h-full overflow-y-auto overscroll-contain pb-2"
              >
                {panel}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        <ConfirmDialog
          open={confirmReset}
          title={t('stats.resetTitle')}
          message={t('stats.resetMsg')}
          confirmLabel={t('stats.resetConfirm')}
          cancelLabel={t('common.cancel')}
          danger
          onConfirm={() => { resetStats(); setStats(loadStats()); setConfirmReset(false) }}
          onCancel={() => setConfirmReset(false)}
        />
      </div>
    </div>
  )
}
