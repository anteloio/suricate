'use client'

import { CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ORDER_HISTORY_KEY, parseHistory, type HistoryOrder } from '@/lib/order-history'
import { relativeDay } from '@/lib/time'

/**
 * Shown at the top of the home page when this phone has a confirmed upcoming order,
 * so the customer immediately sees their order is recorded when reopening the site.
 */
export function ActiveOrderBanner({ today, deliveryWindow }: { today: string; deliveryWindow: string }) {
  const [orders, setOrders] = useState<HistoryOrder[]>([])

  useEffect(() => {
    const codes = parseHistory(localStorage.getItem(ORDER_HISTORY_KEY))
    if (codes.length === 0) return
    let cancelled = false
    fetch('/api/commandes/historique', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ codes }),
    })
      .then((res) => res.json())
      .then((data: { ok: boolean; orders?: HistoryOrder[] }) => {
        if (cancelled || !data.ok || !data.orders) return
        const upcoming = data.orders
          .filter((o) => o.status === 'confirmee' && o.serviceDate >= today)
          .sort((a, b) => a.serviceDate.localeCompare(b.serviceDate))
        setOrders(upcoming)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [today])

  if (orders.length === 0) return null

  return (
    <div className='mb-4 space-y-2'>
      {orders.map((o) => (
        <Link
          key={o.code}
          href={`/commande/${o.code}`}
          className='flex items-center gap-3 rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-950 ring-1 ring-green-200 transition hover:bg-green-100/70'
        >
          <CheckCircle2 className='size-5 shrink-0 text-green-600' strokeWidth={2} aria-hidden />
          <span className='flex-1 leading-snug'>
            <strong className='font-semibold'>Commande confirmée</strong> pour{' '}
            {relativeDay(o.serviceDate).toLowerCase()} ({deliveryWindow})
          </span>
          <span className='shrink-0 font-semibold text-green-800'>Voir →</span>
        </Link>
      ))}
    </div>
  )
}
