import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { useReaderStore } from '../store/useReaderStore'
import { renderShareImage, shareText, type ShareContent } from '../share/shareImage'
import { canShareImage, downloadImage, sendShare } from '../share/sendShare'
import type { BgTheme } from './Sidebar'

interface Props {
  content: ShareContent
  theme: BgTheme
  onClose: () => void
}

export default function ShareModal({ content, theme, onClose }: Props) {
  const dark = useReaderStore(s => s.theme === 'dark')
  const [image, setImage] = useState<{ blob: Blob; url: string } | null>(null)
  const [status, setStatus] = useState('')

  // a imagem fica pronta antes do clique: o navegador exige compartilhar logo após o toque
  useEffect(() => {
    let url = ''
    let cancelled = false
    renderShareImage(content, theme.id, dark)
      .then(blob => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setImage({ blob, url })
      })
      .catch(() => setStatus('Não foi possível gerar a imagem.'))
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function handleShare() {
    try {
      await sendShare(image!.blob, shareText(content))
    } catch (error) {
      const reason = error instanceof Error ? `${error.name} ${error.message}` : String(error)
      // fechar o menu sem escolher um destino não é erro
      if (!/abort|cancel/i.test(reason)) setStatus('Não foi possível compartilhar. Baixe a imagem ou copie o texto.')
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText(content))
      setStatus('Texto copiado.')
    } catch {
      setStatus('Não foi possível copiar o texto.')
    }
  }

  const muted = theme.isDark ? 'text-white/70' : 'text-stone-600'
  const secondary = `px-4 py-2 text-sm rounded-lg border disabled:opacity-40 ${theme.isDark ? 'border-white/20 text-white' : 'border-stone-300 text-stone-700'}`

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Compartilhar"
        onClick={e => e.stopPropagation()}
        className={`w-full sm:max-w-md max-h-[92vh] flex flex-col gap-3 rounded-t-2xl sm:rounded-2xl shadow-2xl p-4 ${theme.isDark ? 'bg-stone-900' : 'bg-white'}`}
      >
        <div className="flex items-center justify-between">
          <h2 className={`text-base font-semibold ${theme.isDark ? 'text-white' : 'text-stone-800'}`}>Compartilhar</h2>
          <button onClick={onClose} aria-label="Fechar" className={`px-2 text-xl leading-none ${muted}`}>×</button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto rounded-lg">
          {image
            ? <img src={image.url} alt={`Prévia: ${content.reference}`} className="w-full rounded-lg" />
            : <p className={`py-16 text-center text-sm ${muted}`}>Gerando imagem…</p>}
        </div>

        {status && <p role="status" className={`text-sm ${muted}`}>{status}</p>}

        <div className="flex flex-wrap justify-end gap-2">
          <button onClick={handleCopy} className={secondary}>Copiar texto</button>
          {/* o WebView do app não baixa arquivos; lá o menu de compartilhar permite salvar */}
          {!Capacitor.isNativePlatform() && (
            <button disabled={!image} onClick={() => downloadImage(image!.url)} className={secondary}>Baixar imagem</button>
          )}
          {canShareImage() && (
            <button disabled={!image} onClick={handleShare} className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-white disabled:opacity-40">
              Compartilhar
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
