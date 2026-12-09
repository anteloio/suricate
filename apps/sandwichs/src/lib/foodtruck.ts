// The food truck's point of sale (/foodtruck): pricing and the printed ticket. Pure functions, used
// by the page (in the browser) and the tests. Amounts are integer cents.

import { formatEuros } from './money'

export const FOODTRUCK_PAYMENT_METHODS = ['CB', 'TR', 'Espèces'] as const

/** Longest name the 58 mm printer fits on one line next to its price (items and ingredients). */
export const FOODTRUCK_MAX_CHARS = 16

/** The formule: one item of each of these sections at `priceCents`, applied when it saves money. */
export const FOODTRUCK_FORMULA_SECTIONS = ['Burgers', 'Accompagnements', 'Boissons'] as const
export const FOODTRUCK_FORMULA_NAME = 'Formule : Burger – Frites – Boisson'

const SIRET = '803 304 237 00024'

/** A menu item as the point of sale gets it from the server. */
export type FoodtruckMenuItem = {
  id: number
  section: string
  name: string
  priceCents: number
  ingredients: string[]
}

/** One item added to the current order; `key` tells apart two of the same item. */
export type TicketItem = {
  key: string
  itemId: number
  section: string
  name: string
  priceCents: number
  ingredients: { name: string; checked: boolean }[]
}

export type TicketAmounts = {
  subtotalCents: number
  formulaDiscountCents: number
  discountCents: number
  totalCents: number
  /** Keys of the items counted in a formule (highlighted on screen). */
  formulaKeys: Set<string>
}

/**
 * Applies the formule as many times as possible, each time with the most expensive item left in
 * every section, as long as it doesn't cost more than the items alone. Then the optional 10% off.
 */
export function ticketAmounts(items: TicketItem[], formulaPriceCents: number, discount = false): TicketAmounts {
  const subtotalCents = items.reduce((sum, i) => sum + i.priceCents, 0)
  let remaining = [...items]
  const formulaKeys = new Set<string>()
  let formulaCount = 0

  for (;;) {
    const picks = FOODTRUCK_FORMULA_SECTIONS.map((section) =>
      remaining.filter((i) => i.section === section).sort((a, b) => b.priceCents - a.priceCents)[0]
    )
    if (picks.some((p) => !p)) break
    const fullPrice = picks.reduce((sum, p) => sum + p.priceCents, 0)
    if (fullPrice < formulaPriceCents) break
    formulaCount++
    for (const p of picks) formulaKeys.add(p.key)
    remaining = remaining.filter((i) => !picks.includes(i))
  }

  const bestCents = formulaCount * formulaPriceCents + remaining.reduce((sum, i) => sum + i.priceCents, 0)
  const afterFormula = Math.min(bestCents, subtotalCents)
  const discountCents = discount ? Math.round(afterFormula * 0.1) : 0
  return {
    subtotalCents,
    formulaDiscountCents: subtotalCents - afterFormula,
    discountCents,
    totalCents: afterFormula - discountCents,
    formulaKeys,
  }
}

const ESC = '\x1B'
const DOUBLE_SIZE = ESC + '!' + '\x30'
const CENTER = ESC + 'a' + '\x01'
const LEFT = ESC + 'a' + '\x00'
// The ticket is printed in double width: 24 characters per line.
const LINE = 24

function line(label: string, cents: number) {
  const price = formatEuros(cents)
  return `${label}${' '.repeat(Math.max(LINE - label.length - price.length, 0))}${price}\n`
}

/**
 * The ticket's text. With `escPos` (Android, printed by RawBT on the thermal printer) it starts
 * with the printer's commands for big, centered text.
 */
export function ticketText({
  items,
  amounts,
  customerName,
  paymentMethod,
  date,
  escPos,
}: {
  items: TicketItem[]
  amounts: TicketAmounts
  customerName: string
  paymentMethod: string | null
  date: Date
  escPos: boolean
}): string {
  let text = escPos ? DOUBLE_SIZE + CENTER : ''
  text += 'SURICATE\nTicket de vente\n'
  if (escPos) text += LEFT
  text += date.toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Paris' }) + '\n\n'
  if (customerName) text += `${customerName.toUpperCase()}\n\n`

  for (const item of items) {
    text += line(item.name, item.priceCents)
    if (item.ingredients.length) {
      for (const ingredient of item.ingredients) text += `  [${ingredient.checked ? 'X' : ' '}] ${ingredient.name}\n`
      text += '\n'
    }
    text += '\n'
  }

  text += '-'.repeat(LINE) + '\n\n'
  text += line('Sous-total', amounts.subtotalCents)
  if (amounts.formulaDiscountCents > 0) text += line('Remise formule', -amounts.formulaDiscountCents)
  if (amounts.discountCents > 0) text += line('Remise 10%', -amounts.discountCents)
  text += line('Total', amounts.totalCents)
  if (paymentMethod) text += `\nPaiement: ${paymentMethod}\n`
  text += `\nSIRET: ${SIRET}`
  return text
}

/** Opens RawBT (Android app driving the Bluetooth printer) with the ticket. */
export function rawbtUrl(text: string) {
  return `intent:${encodeURIComponent(text)}#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end`
}
