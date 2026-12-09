import type { DB } from './client'
import { foodtruckItems, products, settings } from './schema'

type NewProduct = typeof products.$inferInsert
type NewFoodtruckItem = typeof foodtruckItems.$inferInsert

// Bruno's menu as of November 2026 (photo of the printed menu).
export const INITIAL_MENU: NewProduct[] = (
  [
    {
      category: 'sandwich',
      name: "L'incontournable Jambon beurre",
      description: 'Pain baguette tradition, jambon cuit à la coupe, beurre',
      priceCents: 350,
    },
    {
      category: 'sandwich',
      name: 'Le Poulet Mayo',
      description:
        'Pain baguette tradition, émincé de poulet rôti, tomates, salade, sauce Suricate (mayonnaise maison)',
      priceCents: 550,
    },
    {
      category: 'sandwich',
      name: 'Le Chèvre Miel',
      description: "Pain baguette tradition, jambon cru Serrano, chèvre, miel, salade, huile d'olive",
      priceCents: 550,
    },
    {
      category: 'sandwich',
      name: 'Le Tomate Mozza',
      description: 'Pain baguette tradition, tomates, mozzarella, salade, pesto',
      priceCents: 550,
    },
    { category: 'boisson', name: 'Eau minérale', description: '50 cl', priceCents: 150 },
    { category: 'boisson', name: 'Eau pétillante', description: '50 cl', priceCents: 150 },
    { category: 'boisson', name: 'Coca Cola', description: '33 cl', priceCents: 200 },
    { category: 'boisson', name: 'Coca Zéro', description: '33 cl', priceCents: 200 },
    { category: 'boisson', name: 'Ice tea', description: '33 cl, saveur pêche', priceCents: 200 },
    {
      category: 'boisson',
      name: 'Oasis',
      description: '33 cl',
      priceCents: 200,
      variants: ['Pomme', 'Cassis', 'Framboise'],
    },
    {
      category: 'dessert',
      name: 'Cookie maison',
      description: 'Fait maison',
      priceCents: 200,
      variants: ['Chocolat', 'Vanille'],
    },
  ] satisfies NewProduct[]
).map((p, position) => ({ ...p, position }))

const SAUCE = 'Sauce Suricate'

// The food truck menu as it was in the repo's src/config.js (December 2026), before Bruno edited it
// in /admin/foodtruck.
export const INITIAL_FOODTRUCK_MENU: NewFoodtruckItem[] = (
  [
    {
      section: 'Burgers',
      name: 'Le Suricate',
      priceCents: 1050,
      ingredients: [SAUCE, 'Haché de Boeuf', 'Oignons confits', 'Poitrine fumée', 'Cantal AOP', 'Salade'],
    },
    {
      section: 'Burgers',
      name: 'L Original',
      priceCents: 1050,
      ingredients: [SAUCE, 'Haché de Boeuf', 'Tomates séchées', 'Oignons frits', 'Cheddar', 'Salade'],
    },
    {
      section: 'Burgers',
      name: 'Suprême poulet',
      priceCents: 1050,
      ingredients: [SAUCE, 'Filet de Poulet', 'Oignons confits', 'Cantal AOP', 'Salade'],
    },
    {
      section: 'Burgers',
      name: 'Burger du Moment',
      priceCents: 1050,
      ingredients: [SAUCE, 'Galette patate', 'Canard', 'Oignons confits', 'Brie', 'Salade'],
    },
    {
      section: 'Burgers',
      name: 'Salade Poulet',
      priceCents: 850,
      ingredients: ['Salade', 'tomates cerises', 'Copeaux Parm.', 'Tomates séchées', 'Oignons frits', 'Poulet Crousti.'],
    },
    {
      section: 'Burgers',
      name: 'Formule Sympa',
      priceCents: 1000,
      ingredients: ['Burger Malin', SAUCE, 'Boeuf', 'Poulet', 'Cheddar', 'Oignons frits', 'Frites'],
    },
    { section: 'Accompagnements', name: 'Frites Fraîches', priceCents: 350 },
    { section: 'Boissons', name: 'Cristaline', priceCents: 150 },
    { section: 'Boissons', name: 'Eau Pétillante', priceCents: 150 },
    { section: 'Boissons', name: 'Coca Cola', priceCents: 200 },
    { section: 'Boissons', name: 'Coca Zéro', priceCents: 200 },
    { section: 'Boissons', name: 'Ice tea', priceCents: 200 },
    { section: 'Boissons', name: 'Oasis', priceCents: 200 },
    { section: 'Desserts', name: 'Cookies Chocolat', priceCents: 200 },
    { section: 'Desserts', name: 'Cookies Vanille', priceCents: 200 },
    { section: 'Desserts', name: 'Mousse choco', priceCents: 200 },
    { section: 'Desserts', name: 'Flan Vanille', priceCents: 200 },
    { section: 'Supplement', name: 'Sup. viande', priceCents: 300 },
    { section: 'Supplement', name: 'Sup. Ingredient', priceCents: 100 },
    { section: 'Note de frais', name: '1 Repas', priceCents: 1450 },
    { section: 'Note de frais', name: '1 Repas complet', priceCents: 1650 },
  ] satisfies NewFoodtruckItem[]
).map((item, position) => ({ ...item, position }))

/**
 * Inserts the default settings row, the initial sandwich menu and the initial food truck menu, each
 * when its table is empty.
 */
export async function seedIfEmpty(db: DB) {
  await db.insert(settings).values({ id: 1 }).onConflictDoNothing()
  const existing = await db.select({ id: products.id }).from(products).limit(1)
  let seeded = false
  if (existing.length === 0) {
    await db.insert(products).values(INITIAL_MENU)
    seeded = true
  }
  const existingFoodtruck = await db.select({ id: foodtruckItems.id }).from(foodtruckItems).limit(1)
  if (existingFoodtruck.length === 0) {
    await db.insert(foodtruckItems).values(INITIAL_FOODTRUCK_MENU)
    seeded = true
  }
  return seeded
}
