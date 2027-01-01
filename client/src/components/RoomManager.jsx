import { useEffect, useState } from 'react'
import { ArrowLeftIcon, CheckIcon, ChevronRightIcon, CpuIcon, LoaderCircleIcon, PlusIcon, SearchIcon, Share2Icon, XIcon } from 'lucide-react'
import Button from './Button'
import Mark from './Mark'
import AvatarArt from './AvatarArt'
import { useI18n } from '../i18n/i18n'
import { loadProfile } from '../profile'
import { COLORS, mainColorFor } from '../colors'
import { useMarkColors } from '../markColorsContext'
import { TURNS } from '../constants'
import { MATCH_INTRO_MS } from '../hooks/useOnlineRoom'

// After this long without an opponent, offer to invite a friend or play the AI (the search goes on).
const SEARCH_HELP_AFTER_S = 30
// Search board: cells filled in play order (✕ opens in the centre, like a real first move).
const SEARCH_CELLS = [4, 0, 8, 2, 6, 3]

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}

const formatElapsed = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

// Seconds since the component mounted, ticking once a second.
function useSecondsSince() {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const started = Date.now()
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(id)
  }, [])
  return seconds
}

// A small gold board whose marks appear one by one while we look for an opponent.
function SearchBoard() {
  return (
    <div className="relative h-[204px] w-[204px]" aria-hidden="true">
      <span className="absolute left-[66px] top-0 h-full w-1.5 bg-gold" />
      <span className="absolute left-[132px] top-0 h-full w-1.5 bg-gold" />
      <span className="absolute top-[66px] left-0 w-full h-1.5 bg-gold" />
      <span className="absolute top-[132px] left-0 w-full h-1.5 bg-gold" />
      {SEARCH_CELLS.map((cell, i) => (
        <span
          key={cell}
          className="search-mark absolute flex h-11 w-11 items-center justify-center"
          style={{ left: (cell % 3) * 69 + 11, top: Math.floor(cell / 3) * 69 + 11, animationDelay: `${i * 0.7}s` }}
        >
          <Mark value={i % 2 === 0 ? TURNS.X : TURNS.O} />
        </span>
      ))}
    </div>
  )
}

function Searching({ onCancel, onInvite, onPlayAi }) {
  const { t } = useI18n()
  const seconds = useSecondsSince()
  const { avatar, colors } = loadProfile()
  const stuck = seconds >= SEARCH_HELP_AFTER_S

  return (
    <div className="flex flex-1 flex-col items-center w-full max-w-sm">
      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        <SearchBoard />
        <div className="flex items-start gap-4">
          <div className="flex w-16 flex-col items-center gap-1.5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-surface border-2 border-white/10">
              <AvatarArt avatar={avatar} color={COLORS[mainColorFor(colors, TURNS.X)].hex} size={44} />
            </span>
            <span className="text-[13px] text-gray-300">{t('online.you')}</span>
          </div>
          <span className="flex h-14 items-center text-sm font-medium tracking-[2px] text-gray-500">VS</span>
          <div className="flex w-16 flex-col items-center gap-1.5">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-white/30 text-2xl font-medium text-gray-400">?</span>
            <span className="text-[13px] text-gray-400">{t('online.rival')}</span>
          </div>
        </div>
        <p className="text-5xl font-medium tabular-nums tracking-wide" aria-label={t('online.searchTime')}>
          {formatElapsed(seconds)}
        </p>
        {!stuck && <p className="max-w-[280px] text-center text-sm leading-relaxed text-gray-400">{t('online.searchHint')}</p>}
      </div>

      {stuck && (
        <div className="mb-4 flex w-full flex-col gap-2 rounded-[20px] bg-surface border border-white/[0.07] p-3.5">
          <div className="px-1 pb-1">
            <p className="text-[15px] font-bold">{t('online.nobodyYet')}</p>
            <p className="mt-0.5 text-[13px] text-gray-400">{t('online.keepSearching')}</p>
          </div>
          <SearchOption icon={Share2Icon} tile="bg-o" title={t('online.inviteFriend')} sub={t('online.inviteFriendSub')} onClick={onInvite} />
          <SearchOption icon={CpuIcon} tile="bg-x" title={t('online.playAi')} sub={t('online.playAiSub')} onClick={onPlayAi} />
        </div>
      )}

      <Button variant="secondary" size="lg" className="w-full text-base" onClick={onCancel}>
        <XIcon className="h-5 w-5" />
        {t('online.cancelSearch')}
      </Button>
    </div>
  )
}

function SearchOption({ icon: Icon, tile, title, sub, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 items-center gap-3 rounded-[14px] bg-surface-2 px-3 py-2.5 text-left transition duration-100 active:scale-[0.98] motion-reduce:transform-none [@media(hover:hover)]:hover:bg-[#2e2e2e]"
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] ${tile}`}>
        <Icon className="h-5 w-5 text-white" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">{title}</span>
        <span className="mt-0.5 block text-[13px] text-gray-400">{sub}</span>
      </span>
    </button>
  )
}

function PlayerCard({ avatar, name, label, mark, side }) {
  const colors = useMarkColors()
  return (
    <div className={`${side === 'left' ? 'slide-in-left' : 'slide-in-right'} flex w-[150px] flex-col items-center gap-2.5 rounded-[20px] bg-surface border border-white/[0.07] px-2.5 pt-[18px] pb-4`}>
      <AvatarArt avatar={avatar} color={colors[mark].hex} size={88} />
      <div className="w-full text-center">
        <p className="truncate text-[15px] font-bold">{name}</p>
        <p className="mt-0.5 text-[13px] text-gray-400">{label}</p>
      </div>
      <span className="flex h-8 w-8 items-center justify-center">
        <Mark value={mark} />
      </span>
    </div>
  )
}

// "Rival encontrado": both players and their marks, then the game starts by itself.
function Matched({ playerSymbol, opponent }) {
  const { t } = useI18n()
  const seconds = useSecondsSince()
  const me = loadProfile()
  const rivalMark = playerSymbol === TURNS.X ? TURNS.O : TURNS.X
  const countdown = Math.max(1, Math.ceil(MATCH_INTRO_MS / 1000) - seconds)

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 w-full max-w-sm">
      <div className="flex items-center gap-2">
        <PlayerCard avatar={me.avatar} name={me.name} label={t('online.you')} mark={playerSymbol} side="left" />
        <span className="w-7 text-center text-sm font-medium tracking-[2px] text-gray-500">VS</span>
        <PlayerCard avatar={opponent?.avatar} name={opponent?.name || t('online.rival')} label={t('online.rival')} mark={rivalMark} side="right" />
      </div>
      <div className="flex w-60 flex-col items-center gap-3.5">
        <p className="text-xl font-semibold">{t(playerSymbol === TURNS.X ? 'online.youStart' : 'online.rivalStarts')}</p>
        <p className="text-[15px] text-gray-400">{t('online.startsIn').replace('{n}', countdown)}</p>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div className="h-full rounded-full bg-gold transition-[width] duration-1000 ease-linear motion-reduce:transition-none" style={{ width: `${(countdown / Math.ceil(MATCH_INTRO_MS / 1000)) * 100}%` }} />
        </div>
      </div>
    </div>
  )
}

export default function RoomManager({ onlineStatus, roomId, message, opponent, playerSymbol, onCreate, onJoin, onFindMatch, onCancelSearch, onPlayAi, onBack }) {
  const { t } = useI18n()
  const [inputRoomId, setInputRoomId] = useState('')
  const [copied, setCopied] = useState(false)

  function handleCreate() {
    onCreate(generateRoomCode())
  }

  function handleJoin() {
    const code = inputRoomId.trim().toUpperCase()
    if (code) onJoin(code)
  }

  async function shareCode() {
    const text = `${t('online.shareText')} ${roomId}`
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(roomId)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      // Share sheet dismissed / clipboard blocked: nothing to do.
    }
  }

  const title = onlineStatus === 'searching' ? t('online.findMatch') : onlineStatus === 'matched' ? t('online.matchFound') : t('online.title')
  const inMatchFlow = onlineStatus === 'searching' || onlineStatus === 'matched'

  return (
    <div className={`min-h-full w-full shrink-0 flex flex-col items-center bg-app text-white px-5 ${inMatchFlow ? 'pt-14 pb-8' : 'justify-center py-8'}`}>
      <h1 className={`font-medium uppercase text-center ${onlineStatus === 'matched' ? 'text-2xl tracking-[3px]' : 'text-3xl md:text-4xl tracking-[5px]'} ${inMatchFlow ? '' : 'mb-8'}`}>{title}</h1>

      {onlineStatus === 'connecting' && (
        <div className="flex flex-col items-center gap-3 text-gray-300">
          <LoaderCircleIcon className="h-8 w-8 animate-spin motion-reduce:animate-none text-gold" />
          <p className="text-[15px]">{t('online.connecting')}</p>
          {message && <p className="text-red-300 text-sm text-center">{message}</p>}
        </div>
      )}

      {onlineStatus === 'waiting' && (
        <div className="flex flex-col items-center gap-4 w-full max-w-sm">
          <p className="text-gray-300 text-[15px]">{t('online.shareCode')}</p>
          <div className="w-full text-center text-4xl font-bold tracking-[0.3em] pl-[0.3em] py-5 rounded-2xl bg-surface border border-white/10">
            {roomId}
          </div>
          <Button variant="secondary" className="w-full" onClick={shareCode}>
            {copied ? <CheckIcon className="h-5 w-5 text-gold" /> : <Share2Icon className="h-5 w-5" />}
            {t(copied ? 'online.copied' : 'online.share')}
          </Button>
          <p className="flex items-center gap-2 text-gray-400 text-[15px] mt-2">
            <LoaderCircleIcon className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            {t('online.waiting')}
          </p>
        </div>
      )}

      {onlineStatus === 'searching' && <Searching onCancel={onCancelSearch} onInvite={handleCreate} onPlayAi={onPlayAi} />}

      {onlineStatus === 'matched' && <Matched playerSymbol={playerSymbol} opponent={opponent} />}

      {onlineStatus === 'menu' && (
        <div className="flex flex-col gap-[22px] w-full max-w-sm">
          <Button variant="primary" size="lg" className="w-full h-[60px]" onClick={onFindMatch}>
            <SearchIcon className="h-[22px] w-[22px]" strokeWidth={2.4} />
            {t('online.findMatch')}
          </Button>

          <div className="flex items-center w-full gap-3 text-gray-400 text-[13px] uppercase tracking-[1.5px]">
            <span className="flex-1 h-px bg-white/10" /> {t('online.withFriend')} <span className="flex-1 h-px bg-white/10" />
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="flex min-h-[72px] items-center gap-3.5 rounded-2xl bg-surface border border-white/[0.07] px-3.5 py-3 text-left transition duration-100 active:scale-[0.98] motion-reduce:transform-none [@media(hover:hover)]:hover:bg-surface-2"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-o">
              <PlusIcon className="h-[22px] w-[22px] text-white" strokeWidth={2.2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base font-bold">{t('online.createRoom')}</span>
              <span className="mt-0.5 block text-[13px] text-gray-400">{t('online.createRoomSub')}</span>
            </span>
            <ChevronRightIcon className="h-5 w-5 text-gray-500" />
          </button>

          <div className="flex w-full gap-2">
            <input
              value={inputRoomId}
              onChange={(e) => setInputRoomId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              placeholder={t('online.roomCodePlaceholder')}
              aria-label={t('online.roomCodePlaceholder')}
              maxLength={5}
              autoCapitalize="characters"
              autoComplete="off"
              className="flex-1 min-w-0 h-12 px-4 rounded-xl bg-white/5 border border-white/10 focus:border-gold outline-none uppercase tracking-widest text-center text-lg placeholder:normal-case placeholder:tracking-normal placeholder:text-base placeholder:text-gray-400"
            />
            <Button variant="secondary" className="h-12" onClick={handleJoin}>
              {t('online.join')}
            </Button>
          </div>

          {message && <p className="text-red-300 text-sm text-center">{message}</p>}
        </div>
      )}

      {!inMatchFlow && (
        <Button variant="ghost" className="mt-10" onClick={onBack}>
          <ArrowLeftIcon className="h-5 w-5" />
          {t('game.exitToMenu')}
        </Button>
      )}
    </div>
  )
}
