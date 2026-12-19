import { SecretLab } from './SecretLab'
import { useRef } from 'react'

export function Passport({
  names,
  done,
  open,
}: {
  names: string[]
  done: boolean[]
  open: (i: number) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const completed = done.filter(Boolean).length

  const showModal = () => {
    const d = dialogRef.current
    if (!d) return
    if (!d.open) d.showModal()
  }

  const close = () => {
    dialogRef.current?.close()
  }

  const enter = (i: number) => {
    close()
    open(i)
  }

  const icons = [
    <svg viewBox="0 0 24 24" key="0" aria-hidden="true">
      <path d="M2 8h3v2h4V3h3v3h2v4h6v1h2v2h-2v1h-6v4h-2v3H9v-7H5v2H2z" />
    </svg>,
    <svg viewBox="0 0 24 24" key="1" aria-hidden="true">
      <path d="M3 16h4v3H3zM7 13h4v3H7zM11 10h4v3h-4zM15 7h4v3h-4zM19 4h2v3h-2zM6 8h2v2H6zM10 6h2v2h-2z" />
    </svg>,
    <svg viewBox="0 0 24 24" key="2" aria-hidden="true">
      <path d="M4 4h2v2H4zM4 8h2v2H4zM4 12h2v2H4zM4 16h2v2H4zM8 20h2v2H8zM12 18h2v2h-2zM16 14h2v2h-2zM18 10h2v2h-2zM20 6h2v2h-2z" />
    </svg>,
    <svg viewBox="0 0 24 24" key="3" aria-hidden="true">
      <path d="M2 10h6v2H2zM8 8h4v2H8zM12 6h2v2h-2zM14 4h2v2h-2zM14 8h2v2h-2zM14 12h2v2h-2zM14 16h2v2h-2zM16 18h2v2h-2zM18 14h2v2h-2zM20 12h2v2h-2z" />
    </svg>,
    <svg viewBox="0 0 24 24" key="4" aria-hidden="true">
      <path d="M4 18h16v2H4zM6 16h2v2H6zM16 16h2v2h-2zM8 8h2v8H8zM14 8h2v8h-2zM10 6h4v2h-4zM10 12h4v2h-4z" />
    </svg>,
    <svg viewBox="0 0 24 24" key="5" aria-hidden="true">
      <path d="M10 4h4v4h-4zM8 8h8v2H8zM6 10h12v2H6zM4 12h16v2H4zM8 14h8v2H8zM10 16h4v4h-4z" />
    </svg>,
  ]

  const medals = ['起飞先锋', '迎角舵手', '失速守卫', '空速领航', '升阻能手', '翼载大师']

  return (
    <>
      <button type="button" className="passport-trigger" onClick={showModal}>
        学习护照 {completed}/6
      </button>

      <dialog aria-label="学习护照" ref={dialogRef} className="passport-book">
        <div className="passport-header">
          <h2>飞行学员 · 学习护照</h2>
          <button type="button" onClick={close}>
            关闭
          </button>
        </div>

        <div className="stamps">
          {names.slice(0, 6).map((name, i) => {
            const earned = !!done[i]
            return (
              <button
                key={i}
                type="button"
                className="stamp"
                data-earned={earned}
                onClick={() => enter(i)}
                aria-label={`${i + 1} ${name} ${earned ? medals[i] : '待挑战'}`}
              >
                <span className="stamp-icon">{icons[i]}</span>
                <span className="stamp-no">{String(i + 1).padStart(2, '0')}</span>
                <span className="stamp-name">{name}</span>
                <span className="stamp-state">{earned ? `${medals[i]}` : '待挑战'}</span>
              </button>
            )
          })}
        </div>
        {completed === names.length ? (
          <SecretLab />
        ) : (
          <p className="unlock">再收集 {names.length - completed} 枚勋章，解锁隐藏实验室</p>
        )}
      </dialog>
    </>
  )
}
