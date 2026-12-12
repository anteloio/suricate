'use client'

import { useState } from 'react'
import { type MenuProduct } from '@/lib/cart'
import { formatEuros } from '@/lib/money'
import { ProductSection, splitMenuByCategory } from './menu-sections'

/**
 * Shown when no delivery day is currently open: tells the customer ordering is closed
 * while still letting them browse the read-only menu.
 */
export function ClosedMenuNotice({
  menu,
  formulePriceCents,
}: {
  menu: MenuProduct[]
  formulePriceCents: number
}) {
  const [open, setOpen] = useState(false)
  const { sandwiches, drinks, desserts } = splitMenuByCategory(menu)

  return (
    <>
      <section className='mt-10 rounded-2xl border border-neutral-200 bg-white p-6 text-center'>
        <p className='text-lg font-medium'>Pas de livraison prévue pour le moment.</p>
        <p className='mt-1 text-neutral-600'>
          Revenez bientôt : les prochains jours de livraison seront ouverts ici.
        </p>
        {menu.length > 0 && (
          <button
            type='button'
            aria-expanded={open}
            aria-controls='menu-apercu'
            onClick={() => setOpen((v) => !v)}
            className={`mt-5 ${open ? 'btn-secondary' : 'btn-primary'}`}
          >
            {open ? 'Masquer le menu' : 'Voir le menu'}
          </button>
        )}
      </section>

      {open && (
        <div id='menu-apercu' className='mt-8 space-y-8'>
          {formulePriceCents > 0 && sandwiches.length > 0 && drinks.length > 0 && (
            <p className='rounded-xl bg-white px-4 py-3 text-center text-neutral-700 ring-2 ring-formule'>
              <strong className='text-formule-dark'>Formule {formatEuros(formulePriceCents)}</strong> : un sandwich et
              une boisson.
            </p>
          )}
          <ProductSection title='Sandwichs' products={sandwiches} />
          <ProductSection title='Boissons' products={drinks} />
          <ProductSection title='Desserts' products={desserts} />
        </div>
      )}
    </>
  )
}
