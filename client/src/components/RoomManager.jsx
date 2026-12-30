import { useState } from 'react'
import { ArrowLeftIcon, CheckIcon, LoaderCircleIcon, Share2Icon } from 'lucide-react'
import Button from './Button'
import { useI18n } from '../i18n/i18n'

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)]
  return code
}

export default function RoomManager({ onlineStatus, roomId, message, onCreate, onJoin, onBack }) {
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

  return (
    <div className="min-h-full w-full shrink-0 flex flex-col items-center justify-center bg-app text-white px-4 py-8">
      <h1 className="text-3xl md:text-4xl font-medium uppercase tracking-[5px] mb-8">{t('online.title')}</h1>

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

      {onlineStatus === 'menu' && (
        <div className="flex flex-col items-center gap-5 w-full max-w-sm">
          <Button variant="primary" size="lg" className="w-full" onClick={handleCreate}>
            {t('online.createRoom')}
          </Button>

          <div className="flex items-center w-full gap-3 text-gray-400 text-sm">
            <span className="flex-1 h-px bg-white/10" /> {t('common.or')} <span className="flex-1 h-px bg-white/10" />
          </div>

          <div className="flex w-full gap-2">
            <input
              value={inputRoomId}
              onChange={(e) => setInputRoomId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              placeholder={t('online.roomCodePlaceholder')}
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

      <Button variant="ghost" className="mt-10" onClick={onBack}>
        <ArrowLeftIcon className="h-5 w-5" />
        {t('game.exitToMenu')}
      </Button>
    </div>
  )
}
