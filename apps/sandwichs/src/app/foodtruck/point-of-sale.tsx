'use client'

import { Pencil, Printer, RotateCcw, UserPlus, WifiOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import { formatEuros } from '@/lib/money'
import {
  FOODTRUCK_PAYMENT_METHODS,
  rawbtUrl,
  ticketAmounts,
  ticketText,
  type FoodtruckMenuItem,
  type TicketItem,
} from '@/lib/foodtruck'

const bigButton =
  'flex h-24 flex-col items-center justify-center rounded-lg border border-neutral-300 bg-white px-2 text-center uppercase transition-colors active:bg-neutral-200'
const lightButton =
  'flex items-center gap-2 rounded-lg border border-neutral-300 bg-white px-5 py-2.5 text-sm font-medium text-neutral-900 hover:bg-neutral-100'
const darkButton =
  'flex items-center justify-center gap-2 rounded-lg bg-slate-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800'

/**
 * The food truck's till, on Bruno's Android tablet: tap items to build the order, untick the
 * ingredients the customer doesn't want, pick the payment, print the ticket on the Bluetooth
 * printer (RawBT app). Nothing is saved: the ticket is the only record. Once loaded it never
 * reloads or calls the server. It also opens with no network (Bruno turns the 4G off to save
 * battery): the service worker public/foodtruck-sw.js keeps the page and the menu it last had.
 */
export function PointOfSale({ menu, formulaPriceCents }: { menu: FoodtruckMenuItem[]; formulaPriceCents: number }) {
  const [items, setItems] = useState<TicketItem[]>([])
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [discount, setDiscount] = useState(false)
  const online = useOnline()
  useOfflineCache()

  const amounts = ticketAmounts(items, formulaPriceCents, discount)
  const sections = [...new Set(menu.map((i) => i.section))]

  const add = (item: FoodtruckMenuItem) =>
    setItems((current) => [
      ...current,
      {
        key: `${item.id}-${Date.now()}-${Math.random()}`,
        itemId: item.id,
        section: item.section,
        name: item.name,
        priceCents: item.priceCents,
        ingredients: item.ingredients.map((name) => ({ name, checked: true })),
      },
    ])

  const remove = (key: string) => setItems((current) => current.filter((i) => i.key !== key))

  const toggleIngredient = (key: string, index: number) =>
    setItems((current) =>
      current.map((i) =>
        i.key === key
          ? { ...i, ingredients: i.ingredients.map((ing, n) => (n === index ? { ...ing, checked: !ing.checked } : ing)) }
          : i
      )
    )

  const newOrder = () => {
    setItems([])
    setPaymentMethod(null)
    setCustomerName('')
    setDiscount(false)
  }

  const askCustomerName = () => {
    const name = prompt('Nom du client :')
    if (name) setCustomerName(name)
  }

  const print = () => {
    const android = /android/i.test(navigator.userAgent)
    const text = ticketText({ items, amounts, customerName, paymentMethod, date: new Date(), escPos: android })
    if (android) {
      const opened = window.open(rawbtUrl(text), '_blank')
      // Blocked, or RawBT not installed: the browser's print dialog instead.
      if (!opened || opened.closed || typeof opened.closed === 'undefined') window.print()
      return
    }
    // On a computer: a preview of the ticket in a new tab.
    const preview = window.open('', '_blank')
    if (!preview) return
    const pre = preview.document.createElement('pre')
    pre.textContent = text
    pre.style.cssText =
      'font: 14px/1.4 "Courier New", monospace; background: white; padding: 20px; width: fit-content; margin: 20px auto; box-shadow: 0 2px 10px rgba(0,0,0,.1)'
    preview.document.title = 'Aperçu du ticket'
    preview.document.body.style.background = '#f0f0f0'
    preview.document.body.append(pre)
  }

  return (
    <div className='flex min-h-dvh flex-col bg-white text-lg lg:flex-row'>
      <div className='w-full p-8 print:hidden lg:w-3/4'>
        <header className='mb-8 flex flex-wrap items-center gap-4'>
          <button onClick={newOrder} aria-label='Nouvelle commande'>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src='/suricate.png' alt='Suricate' className='h-20 rounded-full' />
          </button>
          <button onClick={newOrder} className={lightButton}>
            <RotateCcw className='size-4' aria-hidden />
            Nouvelle commande
          </button>
          <button onClick={askCustomerName} className={darkButton}>
            <UserPlus className='size-4' aria-hidden />
            Client
          </button>
          {!online && (
            <span className='flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm text-amber-900'>
              <WifiOff className='size-4' aria-hidden />
              Hors ligne
            </span>
          )}
          <a href='/admin/foodtruck' className={`${lightButton} ml-auto`}>
            <Pencil className='size-4' aria-hidden />
            Modifier le menu
          </a>
        </header>

        <hr className='my-4 border-b-2 border-neutral-200' />

        <div className='flex flex-col gap-4'>
          {sections.map((section) => (
            <Row key={section} title={section}>
              {menu
                .filter((i) => i.section === section)
                .map((i) => (
                  <button key={i.id} onClick={() => add(i)} className={bigButton}>
                    <span>{i.name}</span>
                    <Count count={items.filter((t) => t.itemId === i.id).length} />
                  </button>
                ))}
            </Row>
          ))}
        </div>

        <hr className='my-4 border-b-2 border-neutral-200' />

        <Row title='Paiement'>
          {FOODTRUCK_PAYMENT_METHODS.map((method) => (
            <button key={method} onClick={() => setPaymentMethod(method)} className={bigButton}>
              <span>{method}</span>
              <Count count={paymentMethod === method ? 1 : 0} />
            </button>
          ))}
        </Row>
      </div>

      {/* The ticket stays in view while the menu scrolls. */}
      <div className='w-full p-8 print:w-full lg:sticky lg:top-0 lg:max-h-dvh lg:w-1/4 lg:self-start lg:overflow-y-auto'>
        <div className='flex flex-col gap-2 text-sm'>
          <div className='flex justify-between'>
            <span>Ticket de vente</span>
            <span className='uppercase'>Suricate</span>
          </div>
          {customerName && (
            <div>
              Client : <span className='uppercase'>{customerName}</span>
            </div>
          )}
          <div className='space-y-4'>
            {items.map((item) => (
              <div key={item.key}>
                <button
                  onClick={() => remove(item.key)}
                  className={`flex w-full justify-between rounded-lg border bg-white px-4 py-2 text-left print:border-none print:p-0 ${
                    amounts.formulaKeys.has(item.key) ? 'border-2 border-blue-500' : 'border-neutral-200'
                  }`}
                >
                  <span>{item.name}</span>
                  <span>{formatEuros(item.priceCents)}</span>
                </button>
                {item.ingredients.map((ingredient, index) => (
                  <label key={index} className='ml-6 flex cursor-pointer items-center'>
                    <input
                      type='checkbox'
                      className='mr-2'
                      checked={ingredient.checked}
                      onChange={() => toggleIngredient(item.key, index)}
                    />
                    <span className={ingredient.checked ? '' : 'line-through'}>{ingredient.name}</span>
                  </label>
                ))}
              </div>
            ))}
          </div>
          <hr />
          <Line label='Sous-total' cents={amounts.subtotalCents} />
          {amounts.formulaDiscountCents > 0 && <Line label='Remise formule' cents={-amounts.formulaDiscountCents} />}
          {discount && <Line label='Remise 10%' cents={-amounts.discountCents} />}
          <Line label='Total' cents={amounts.totalCents} />
          <button
            onClick={() => setDiscount((d) => !d)}
            className={`w-full rounded px-4 py-2 text-sm font-medium transition-colors print:hidden ${
              discount ? 'bg-green-600 text-white' : 'bg-neutral-200 text-neutral-700 hover:bg-neutral-300'
            }`}
          >
            Remise 10%
          </button>
          {paymentMethod && (
            <>
              <hr />
              Paiement : {paymentMethod}
            </>
          )}
          <button onClick={print} className={`${darkButton} w-full print:hidden`}>
            <Printer className='size-4' aria-hidden />
            Imprimer
          </button>
        </div>
      </div>
    </div>
  )
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className='flex flex-col lg:flex-row'>
      <h3 className='flex items-center pr-2 text-base font-bold uppercase lg:w-56 lg:shrink-0'>{title}</h3>
      <div className='grid w-full grid-cols-2 gap-4 lg:grid-cols-4'>{children}</div>
    </section>
  )
}

/** One black square per unit in the order (readable at a glance from across the counter). */
function Count({ count }: { count: number }) {
  if (!count) return null
  return (
    <span className='mt-2 flex flex-wrap justify-center gap-1'>
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className='size-4 bg-black' />
      ))}
    </span>
  )
}

function Line({ label, cents }: { label: string; cents: number }) {
  return (
    <div className='flex justify-between'>
      <span>{label}</span>
      <span>{formatEuros(cents)}</span>
    </div>
  )
}

function useOnline() {
  const [online, setOnline] = useState(true)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    update()
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

/** Lets the till open with no network, see public/foodtruck-sw.js. */
function useOfflineCache() {
  useEffect(() => {
    navigator.serviceWorker?.register('/foodtruck-sw.js', { scope: '/foodtruck' }).catch(() => {})
  }, [])
}
