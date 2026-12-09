import { describe, expect, it } from 'vitest'
import { ticketAmounts, ticketText, type TicketItem } from '../foodtruck'

let n = 0
const item = (section: string, name: string, priceCents: number, ingredients: string[] = []): TicketItem => ({
  key: `k${++n}`,
  itemId: n,
  section,
  name,
  priceCents,
  ingredients: ingredients.map((name) => ({ name, checked: true })),
})

const burger = () => item('Burgers', 'Le Suricate', 1050, ['Salade'])
const fries = () => item('Accompagnements', 'Frites Fraîches', 350)
const coke = () => item('Boissons', 'Coca Cola', 200)

describe('food truck ticketAmounts', () => {
  it('applies the formule to a burger, fries and a drink', () => {
    const items = [burger(), fries(), coke()]
    const a = ticketAmounts(items, 1450)
    expect(a.subtotalCents).toBe(1600)
    expect(a.formulaDiscountCents).toBe(150)
    expect(a.totalCents).toBe(1450)
    expect(a.formulaKeys.size).toBe(3)
  })

  it('applies it as many times as possible, leaving the rest at full price', () => {
    const items = [burger(), burger(), fries(), fries(), coke(), coke(), item('Desserts', 'Flan', 200)]
    const a = ticketAmounts(items, 1450)
    expect(a.totalCents).toBe(2 * 1450 + 200)
  })

  it('needs one item of each section', () => {
    expect(ticketAmounts([burger(), coke()], 1450).formulaDiscountCents).toBe(0)
  })

  it('is not applied when it would cost more', () => {
    const cheap = item('Burgers', 'Petit', 100)
    expect(ticketAmounts([cheap, fries(), coke()], 1450).totalCents).toBe(650)
  })

  it('takes 10% off after the formule', () => {
    const a = ticketAmounts([burger(), fries(), coke()], 1450, true)
    expect(a.discountCents).toBe(145)
    expect(a.totalCents).toBe(1305)
  })
})

describe('food truck ticketText', () => {
  it('lists items, unticked ingredients, totals and payment', () => {
    const b = burger()
    b.ingredients = [{ name: 'Salade', checked: false }]
    const items = [b, fries(), coke()]
    const text = ticketText({
      items,
      amounts: ticketAmounts(items, 1450),
      customerName: 'Léa',
      paymentMethod: 'CB',
      date: new Date('2026-12-08T11:30:00Z'),
      escPos: false,
    })
    expect(text).toContain('SURICATE\nTicket de vente\n08/12/2026 12:30\n\nLÉA\n')
    expect(text).toContain('  [ ] Salade\n')
    expect(text).toMatch(/Remise formule\s+-1,50\s€/)
    expect(text).toMatch(/Total\s+14,50\s€\n/)
    expect(text).toContain('Paiement: CB')
    expect(text).not.toContain('\x1B')
  })
})
