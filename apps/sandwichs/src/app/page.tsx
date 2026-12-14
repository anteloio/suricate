import { ActiveOrderBanner } from '@/components/active-order-banner'
import { ClosedMenuNotice } from '@/components/closed-menu-notice'
import { CustomerInstallBanner } from '@/components/customer-install-banner'
import { OrderForm } from '@/components/order-form'
import { PageTitle } from '@/components/page-title'
import { getDeliveryPoints, getMenu, getOrderableDays, getSettings } from '@/lib/queries'
import { formatCutoff, parisNow, relativeDay } from '@/lib/time'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const settings = await getSettings()
  const [menu, openDays, points] = await Promise.all([
    getMenu(),
    getOrderableDays(settings.cutoffMinutes),
    getDeliveryPoints(),
  ])
  // No delivery point: nothing can be ordered, same as no open day.
  const days = points.length > 0 ? openDays : []
  const cutoff = formatCutoff(settings.cutoffMinutes)
  const today = parisNow().date
  const menuProducts = menu.map(({ id, category, name, description, priceCents, variants, active }) => ({
    id,
    category,
    name,
    description,
    priceCents,
    variants,
    active,
  }))

  return (
    <main className={`mx-auto max-w-2xl px-4 pt-6 ${days.length === 0 ? 'pb-12' : 'pb-40'}`}>
      <CustomerInstallBanner />
      <ActiveOrderBanner today={today} deliveryWindow={settings.deliveryWindow} />
      <PageTitle
        title='Nos sandwichs'
        subtitle={
          <>
            Commandez avant <strong>{cutoff}</strong>, livraison <strong>{settings.deliveryWindow}</strong>{' '}
            {points.length === 1 ? `au ${points[0].name}` : 'au point de livraison de votre choix'}.
            <br />
            Livraison offerte · paiement en ligne
          </>
        }
      />

      {days.length === 0 ? (
        <ClosedMenuNotice menu={menuProducts} formulePriceCents={settings.formulePriceCents} />
      ) : (
        <OrderForm
          menu={menuProducts}
          days={days.map((date) => ({ date, label: relativeDay(date) }))}
          rules={{
            formulePriceCents: settings.formulePriceCents,
          }}
          deliveryPoints={points.map(({ id, name, address }) => ({ id, name, address }))}
          cutoff={cutoff}
          deliveryWindow={settings.deliveryWindow}
        />
      )}
    </main>
  )
}
