import { LockIcon } from 'lucide-react'
import { ACHIEVEMENTS, loadUnlocked } from '../achievements'
import { useI18n } from '../i18n/i18n'

// Catalog of achievements: unlocked ones in gold, locked ones dimmed with a lock
// (and their progress when they are count-based).
export default function AchievementsList({ stats }) {
  const { t } = useI18n()
  const unlocked = loadUnlocked()
  const unlockedCount = ACHIEVEMENTS.filter((a) => unlocked[a.id]).length
  const percent = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100)

  return (
    <div className="mt-4">
      <div className="rounded-xl bg-white/[0.04] px-3 py-3">
        <div className="flex items-baseline justify-between">
          <span className="text-2xl font-semibold text-white tabular-nums">
            {unlockedCount}<span className="text-base text-gray-400"> / {ACHIEVEMENTS.length}</span>
          </span>
          <span className="text-[13px] text-gray-400">{t('achievements.unlocked')}</span>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-white/10 overflow-hidden" role="presentation">
          <div className="h-full rounded-full bg-yellow-600 transition-[width] duration-500" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <ul className="mt-3 flex flex-col gap-2">
        {ACHIEVEMENTS.map(({ id, icon: Icon, progress }) => {
          const done = Boolean(unlocked[id])
          const [current, goal] = progress && !done ? progress({ stats }) : []
          return (
            <li key={id} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${done ? 'bg-yellow-600/10' : 'bg-white/[0.04]'}`}>
              <span
                className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  done ? 'bg-yellow-600/20 text-yellow-400' : 'bg-white/5 text-gray-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                {!done && <LockIcon className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-[#2b2b2b] p-0.5 text-gray-400" />}
              </span>
              <span className="flex-1 min-w-0">
                <span className={`block text-sm font-medium ${done ? 'text-white' : 'text-gray-300'}`}>{t(`achievement.${id}.name`)}</span>
                <span className="block text-[13px] text-gray-400 leading-snug">{t(`achievement.${id}.desc`)}</span>
                {goal !== undefined && (
                  <span className="mt-1.5 flex items-center gap-2">
                    <span className="flex-1 h-1 rounded-full bg-white/10 overflow-hidden" role="presentation">
                      <span className="block h-full rounded-full bg-gray-400" style={{ width: `${Math.min(100, (current / goal) * 100)}%` }} />
                    </span>
                    <span className="text-[13px] text-gray-400 tabular-nums">{Math.min(current, goal)}/{goal}</span>
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
