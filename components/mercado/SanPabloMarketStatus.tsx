import { useEffect, useState } from 'react'
import { useMercadoSitePublic } from './useMercadoSitePublic'
import { marketOpenStatus, type MarketOpenStatus } from '../../lib/mercado/market-hours'
import styles from './mercado.module.css'

/** Whether the San Pablo market is open. The page is static, so only the browser knows the time. */
export default function SanPabloMarketStatus() {
  const { forceClosed, hours } = useMercadoSitePublic()
  const [status, setStatus] = useState<MarketOpenStatus | null>(null)

  useEffect(() => {
    const update = () => setStatus(marketOpenStatus(new Date(), { forceClosed, hours }))
    update()
    const id = window.setInterval(update, 60_000)
    return () => window.clearInterval(id)
  }, [forceClosed, hours])

  return (
    <p className={styles.marketStatus}>
      {status && (
        <>
          <span
            className={`${styles.statusDot} ${status.open ? styles.statusDotOpen : styles.statusDotClosed}`}
            aria-hidden
          />
          {status.label}
        </>
      )}
    </p>
  )
}
