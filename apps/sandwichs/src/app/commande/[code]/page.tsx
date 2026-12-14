import { CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PageTitle } from '@/components/page-title'
import { StatusBadge } from '@/components/status-badge'
import { formatEuros } from '@/lib/money'
import { orderLabel } from '@/lib/order-number'
import { syncPayment } from '@/lib/orders'
import { getOrderByCode, getSettings } from '@/lib/queries'
import { formatDay, relativeDay } from '@/lib/time'

export const dynamic = 'force-dynamic'

export default async function OrderPage({ params }: PageProps<'/commande/[code]'>) {
  const { code } = await params
  const [found, settings] = await Promise.all([getOrderByCode(code), getSettings()])
  if (!found) notFound()
  const { lines } = found
  // Back from SumUp's page (or the webhook hasn't arrived yet): ask SumUp whether it is paid.
  const order = await syncPayment(found.order)
  const unpaid = order.status === 'a_payer'
  const firstName = order.customerName.trim().split(/\s+/)[0]

  return (
    <main className='mx-auto max-w-2xl px-4 pt-6 pb-12'>
      <PageTitle
        title={
          unpaid ? (
            'Votre commande'
          ) : (
            // The number never breaks at its dash on a phone.
            <>
              Commande <span className='whitespace-nowrap'>{orderLabel(order)}</span>
            </>
          )
        }
        subtitle={order.status === 'confirmee' ? undefined : <StatusBadge status={order.status} />}
      />
      {unpaid && (
        <div className='mt-6 space-y-3 rounded-2xl bg-amber-50 px-4 py-4 text-center text-amber-900 ring-1 ring-amber-200'>
          <p>
            Votre commande n’est pas encore payée.
            <br />
            Elle sera envoyée à Bruno dès le paiement reçu.
          </p>
          {order.paymentUrl && (
            <a href={order.paymentUrl} className='btn-primary inline-block'>
              Payer {formatEuros(order.totalCents)}
            </a>
          )}
        </div>
      )}
      {order.status === 'confirmee' && (
        <section
          role='status'
          className='mt-6 flex flex-col items-center rounded-2xl bg-green-50 px-5 py-5 text-center text-green-950 ring-1 ring-green-200'
        >
          <CheckCircle2 className='size-10 text-green-600' strokeWidth={2} aria-hidden />
          <p className='mt-2 text-lg font-semibold'>Commande confirmée !</p>
          <p className='mt-1 text-sm text-green-900'>
            Merci {firstName}, votre paiement est validé. Bruno a bien reçu votre commande pour{' '}
            <strong>{relativeDay(order.serviceDate).toLowerCase()}</strong> ({settings.deliveryWindow}) et vous
            préviendra sur WhatsApp à l’arrivée.
          </p>
        </section>
      )}
      <section className='card mt-6 space-y-4'>
        <p className='text-neutral-700'>
          Livraison <strong>{formatDay(order.serviceDate)}</strong>, {settings.deliveryWindow}
          <br />
          {order.addressLabel}
          {order.addressDetails && (
            <>
              <br />
              {order.addressDetails}
            </>
          )}
        </p>
        <ul className='divide-y divide-neutral-200 border-y border-neutral-200'>
          {lines.map((l) => (
            <li key={l.id} className='flex justify-between gap-4 py-2'>
              <span>
                {l.quantity} × {l.label}
              </span>
              <span className='tabular-nums'>{formatEuros(l.quantity * l.unitPriceCents)}</span>
            </li>
          ))}
        </ul>
        <div className='flex justify-between text-lg font-semibold'>
          <span>Total</span>
          <span className='tabular-nums'>{formatEuros(order.totalCents)}</span>
        </div>
        <p className='text-sm text-neutral-600'>
          {order.paymentMethod !== 'En ligne'
            ? `Paiement à la livraison : ${order.paymentMethod}`
            : unpaid
              ? 'Paiement en ligne : en attente'
              : 'Payée en ligne'}
        </p>
      </section>
      {order.status === 'confirmee' && (
        <p className='mt-6 text-center text-sm text-neutral-500'>
          Retrouvez cette commande à tout moment dans{' '}
          <Link href='/mes-commandes' className='font-medium text-neutral-700 underline'>
            Mes commandes
          </Link>
          .
        </p>
      )}
      <p className='mt-8 text-center'>
        <Link href='/' className='btn-primary inline-block'>
          Nouvelle commande
        </Link>
      </p>
    </main>
  )
}
