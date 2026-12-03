/** The Arki logo on a white tile, with the wordmark. Used in the sidebar, login page and loader. */
export function BrandMark({ sub = "Operations Console", showText = true }: { sub?: string; showText?: boolean }) {
  return (
    <>
      <span className="ax-brand-mark">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image optimisation */}
        <img src="/arki-logo.png" alt="Arki logo" />
      </span>
      {showText && (
        <span>
          <span className="ax-brand-name">ARKI</span>
          <span className="ax-brand-sub">{sub}</span>
        </span>
      )}
    </>
  )
}

export function Splash({ label = "Loading" }: { label?: string }) {
  return (
    <div className="ax ax-splash" role="status" aria-live="polite">
      <div className="ax-splash-inner">
        <span className="ax-splash-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/arki-logo.png" alt="" />
        </span>
        {label}
      </div>
    </div>
  )
}
