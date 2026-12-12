import { cartItemKey, MAX_QUANTITY, type MenuProduct } from '@/lib/cart'
import { formatEuros } from '@/lib/money'

/** One counter per flavor when the product has variants (e.g. "Oasis · Cassis"). */
function choices(product: MenuProduct) {
  return product.variants.length ? product.variants : [null]
}

export function splitMenuByCategory(menu: MenuProduct[]) {
  return {
    sandwiches: menu.filter((p) => p.category === 'sandwich'),
    drinks: menu.filter((p) => p.category === 'boisson'),
    desserts: menu.filter((p) => p.category === 'dessert'),
  }
}

export function ProductSection({
  title,
  products,
  quantities,
  onChange,
}: {
  title: string
  products: MenuProduct[]
  quantities?: Map<string, number>
  onChange?: (productId: number, variant: string | null, delta: number) => void
}) {
  if (products.length === 0) return null
  const interactive = Boolean(onChange && quantities)

  return (
    <section>
      <h2 className='section-title'>{title}</h2>
      <ul className='mt-3 divide-y divide-neutral-200 rounded-2xl bg-white ring-1 ring-neutral-200'>
        {products.map((p) => (
          <li key={p.id} className='px-4 py-3'>
            <div className='flex items-start justify-between gap-4'>
              <div>
                <p className='font-semibold'>{p.name}</p>
                {p.description && <p className='text-sm text-neutral-500'>{p.description}</p>}
                {!interactive && p.variants.length > 0 && (
                  <p className='mt-0.5 text-sm text-neutral-600'>{p.variants.join(' · ')}</p>
                )}
                {interactive && <p className='mt-1 font-semibold tabular-nums'>{formatEuros(p.priceCents)}</p>}
              </div>
              {interactive ? (
                p.variants.length === 0 && (
                  <Counter
                    name={p.name}
                    quantity={quantities!.get(cartItemKey({ productId: p.id, variant: null })) ?? 0}
                    onChange={(delta) => onChange!(p.id, null, delta)}
                  />
                )
              ) : (
                <p className='shrink-0 font-semibold tabular-nums'>{formatEuros(p.priceCents)}</p>
              )}
            </div>
            {interactive && p.variants.length > 0 && (
              <ul className='mt-2 space-y-2'>
                {choices(p).map((variant) => (
                  <li key={variant} className='flex items-center justify-between gap-4 pl-3'>
                    <span className='text-neutral-700'>{variant}</span>
                    <Counter
                      name={`${p.name} ${variant}`}
                      quantity={quantities!.get(cartItemKey({ productId: p.id, variant })) ?? 0}
                      onChange={(delta) => onChange!(p.id, variant, delta)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Uber Eats-style counter: a single "+" until the item is in the cart, then − n +. */
export function Counter({
  name,
  quantity,
  onChange,
}: {
  name: string
  quantity: number
  onChange: (delta: number) => void
}) {
  if (quantity === 0) {
    return (
      <button type='button' className='qty shrink-0' aria-label={`Ajouter ${name}`} onClick={() => onChange(1)}>
        +
      </button>
    )
  }
  return (
    <div className='flex shrink-0 items-center gap-2'>
      <button type='button' className='qty' aria-label={`Retirer ${name}`} onClick={() => onChange(-1)}>
        −
      </button>
      <span className='w-5 text-center font-semibold tabular-nums' aria-label={`Quantité ${name}`}>
        {quantity}
      </span>
      <button
        type='button'
        className='qty'
        aria-label={`Ajouter ${name}`}
        disabled={quantity >= MAX_QUANTITY}
        onClick={() => onChange(1)}
      >
        +
      </button>
    </div>
  )
}
