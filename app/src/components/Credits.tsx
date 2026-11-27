import { useState } from 'react'
import { createPortal } from 'react-dom'

interface Props {
  className?: string
}

// Link de direitos autorais que abre um pop-up com os créditos e o contato do desenvolvedor
export default function Credits({ className = '' }: Props) {
  const [open, setOpen] = useState(false)
  // o pop-up é sempre branco, em qualquer tema de fundo
  const muted = 'text-stone-500'
  const link = 'block rounded-lg px-3 py-2 text-sm font-semibold text-center border border-amber-500 text-amber-600 hover:bg-amber-500/10'

  return (
    <>
      <button onClick={() => setOpen(true)} className={`text-sm leading-snug underline hover:text-amber-500 ${className}`}>
        © 2026 Bruno Gaspar Romeiro Barbosa — Todos os direitos reservados
      </button>

      {open && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-label="Direitos do aplicativo"
            onClick={e => e.stopPropagation()}
            className={`relative w-full max-w-xs rounded-2xl shadow-2xl p-5 flex flex-col gap-3 text-center bg-white text-stone-800`}
          >
            <button onClick={() => setOpen(false)} aria-label="Fechar" className={`absolute top-2 right-3 text-xl leading-none ${muted}`}>×</button>
            <p className="text-lg font-bold text-amber-500">✝ Bíblia Sagrada</p>
            <p className={`text-xs ${muted}`}>© 2026 Todos os direitos reservados</p>
            <p className="text-sm">
              Desenvolvido por<br />
              <strong>Bruno Gaspar Romeiro Barbosa</strong>
            </p>
            <a href="https://wa.me/5524988549631" target="_blank" rel="noreferrer" className={link}>
              WhatsApp (24) 98854-9631
            </a>
            <a href="mailto:bgrbarbosa.dev@gmail.com" className={`${link} break-all`}>
              bgrbarbosa.dev@gmail.com
            </a>
          </div>
        </div>,
        document.body,
      )}
    </>
  )
}
