import { useEffect, useState } from 'react'
import { BarChart3Icon, XIcon, FlameIcon, CpuIcon, UsersIcon, GlobeIcon, Trash2Icon } from 'lucide-react'
import { DIFFICULTY, TURNS } from '../constants'
import { loadStats, resetStats } from '../stats'
import { formatDuration } from '../stopwatch'
import { useI18n } from '../i18n/i18n'
import Mark from './Mark'
import ConfirmDialog from './ConfirmDialog'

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
      <div className="mt-0.5 text-xs text-gray-400 leading-tight">{label}</div>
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
      <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-400 tabular-nums">
        <span>{record.played} {t(record.played === 1 ? 'stats.game' : 'stats.games')}</span>
        <span>{record.wins}{t('stats.winsShort')} · {record.losses}{t('stats.lossesShort')} · {record.draws}{t('stats.drawsShort')}</span>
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

export default function StatsModal({ onClose }) {
  const { t } = useI18n()
  const [stats, setStats] = useState(loadStats)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    const onKeyDown = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const aiRecords = Object.values(stats.ai)
  const totalPlayed = aiRecords.reduce((n, r) => n + r.played, 0) + stats.local.played + stats.online.played
  const bestStreak = Math.max(stats.online.bestStreak, ...aiRecords.map((r) => r.bestStreak))

  return (
    <div
      className="fixed inset-0 z-50 flex justify-center items-center bg-black/60 overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-title"
        className="winner-modal w-full max-w-md max-h-full overflow-y-auto p-4 sm:p-5 rounded-2xl bg-[#2b2b2b] border border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="flex items-center justify-between">
          <h2 id="stats-title" className="flex items-center gap-2 text-lg font-semibold text-white">
            <BarChart3Icon className="h-5 w-5 text-yellow-500" />
            {t('stats.title')}
          </h2>
          <button
            className="p-2 -mr-2 rounded-full bg-transparent border-0 text-gray-300 hover:text-white hover:bg-white/10 transition duration-200"
            onClick={onClose}
            aria-label={t('common.close')}
          >
            <XIcon className="h-5 w-5" />
          </button>
        </header>

        {totalPlayed === 0 ? (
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
                    <span className="text-xs text-gray-400">{t('result.draws')}</span>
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
              className="mt-6 mx-auto flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-transparent border-0 text-xs text-gray-500 hover:text-red-400 transition-colors"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2Icon className="h-3.5 w-3.5" />
              {t('stats.reset')}
            </button>
          </>
        )}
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
