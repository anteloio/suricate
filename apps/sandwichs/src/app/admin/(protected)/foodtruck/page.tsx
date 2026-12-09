import { ExternalLink } from 'lucide-react'
import { FOODTRUCK_SECTIONS } from '@/lib/db'
import { FOODTRUCK_FORMULA_NAME, FOODTRUCK_MAX_CHARS } from '@/lib/foodtruck'
import { getFoodtruckMenu, getSettings } from '@/lib/queries'
import { FoodtruckItemEditor, FormulaPriceEditor, NewFoodtruckItemButton } from './item-form'

export default async function FoodtruckMenuPage() {
  const [menu, settings] = await Promise.all([getFoodtruckMenu({ includeInactive: true }), getSettings()])
  return (
    <main className='space-y-8'>
      <div>
        <div className='flex items-center justify-between gap-3'>
          <h1 className='text-2xl font-semibold'>Food truck</h1>
          <NewFoodtruckItemButton />
        </div>
        <p className='mt-1 text-neutral-600'>
          Le menu de la caisse du food truck. Les modifications sont enregistrées toutes seules et apparaissent sur la
          caisse la prochaine fois qu’elle est ouverte. {FOODTRUCK_MAX_CHARS} caractères maximum par nom et par
          ingrédient, pour tenir sur le ticket.
        </p>
        <a href='/foodtruck' target='_blank' className='btn-secondary mt-3 inline-flex items-center gap-1.5'>
          <ExternalLink className='size-4' aria-hidden />
          Ouvrir la caisse
        </a>
      </div>
      <section>
        <h2 className='section-title'>Formule</h2>
        <FormulaPriceEditor name={FOODTRUCK_FORMULA_NAME} priceCents={settings.foodtruckFormulaPriceCents} />
      </section>
      {FOODTRUCK_SECTIONS.map((section) => (
        <section key={section}>
          <h2 className='section-title'>{section}</h2>
          <div className='mt-3 space-y-3'>
            {menu
              .filter((i) => i.section === section)
              .map((i) => (
                <FoodtruckItemEditor key={i.id} item={i} />
              ))}
          </div>
        </section>
      ))}
    </main>
  )
}
