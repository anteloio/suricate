import { boolean, doublePrecision, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'

export const CATEGORIES = ['sandwich', 'boisson', 'dessert'] as const
export type Category = (typeof CATEGORIES)[number]

// Customers pay online (SumUp) when they order. The other methods are from when they paid on
// delivery; older orders still hold them.
export const PAYMENT_METHODS = ['En ligne', 'CB', 'Espèces', 'Ticket Restaurant'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

// "a_payer": created, waiting for the online payment. Bruno only sees an order once it is paid.
export const ORDER_STATUSES = ['a_payer', 'confirmee', 'livree', 'annulee'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  category: text('category').$type<Category>().notNull(),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  priceCents: integer('price_cents').notNull(),
  // Unused: every sandwich can be in the formule, applied only when it lowers the price
  // (src/lib/cart.ts). Kept so older deployments keep working while a new one rolls out.
  formulaEligible: boolean('formula_eligible').notNull().default(false),
  // Choices the customer must pick from, e.g. Oasis flavors or cookie flavors.
  variants: jsonb('variants').$type<string[]>().notNull().default([]),
  active: boolean('active').notNull().default(true),
  position: integer('position').notNull().default(0),
})

// Where Bruno delivers; customers pick one. Edited in /admin/livraison. A point is never deleted
// (orders keep its id), only hidden with `active`.
export const deliveryPoints = pgTable('delivery_points', {
  id: text('id').primaryKey(), // slug of the name, e.g. "ca-saint-laurent-du-var"
  name: text('name').notNull(),
  address: text('address').notNull(),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// A row means Bruno opened that day for orders. Dates are Europe/Paris calendar days (YYYY-MM-DD).
export const serviceDays = pgTable('service_days', {
  date: text('date').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Single row (id = 1).
export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  cutoffMinutes: integer('cutoff_minutes').notNull().default(600), // 10:00 Paris time
  deliveryWindow: text('delivery_window').notNull().default('12h – 13h'),
  // Unused: there is no minimum order. Kept so older deployments keep working while a new one rolls out.
  minOrderCents: integer('min_order_cents').notNull().default(650),
  formulePriceCents: integer('formule_price_cents').notNull().default(650),
  // Unused since customers pick a delivery point (src/lib/delivery-points.ts); kept so older
  // deployments keep working while a new one rolls out.
  zoneLabel: text('zone_label').notNull().default('Sophia Antipolis'),
  zoneCenterLat: doublePrecision('zone_center_lat').notNull().default(43.615512),
  zoneCenterLon: doublePrecision('zone_center_lon').notNull().default(7.054762),
  zoneRadiusKm: doublePrecision('zone_radius_km').notNull().default(4),
  // Price of the food truck's formule (a burger, fries and a drink), see src/lib/foodtruck.ts.
  foodtruckFormulaPriceCents: integer('foodtruck_formula_price_cents').notNull().default(1450),
})

// The food truck's point of sale (/foodtruck) is a separate menu: burgers sold at the truck, not
// delivered. Edited in /admin/foodtruck. Sections are fixed: the formule is defined on them.
export const FOODTRUCK_SECTIONS = [
  'Burgers',
  'Accompagnements',
  'Boissons',
  'Desserts',
  'Supplement',
  'Note de frais',
] as const
export type FoodtruckSection = (typeof FOODTRUCK_SECTIONS)[number]

export const foodtruckItems = pgTable('foodtruck_items', {
  id: serial('id').primaryKey(),
  section: text('section').$type<FoodtruckSection>().notNull(),
  name: text('name').notNull(),
  priceCents: integer('price_cents').notNull(),
  // Printed on the ticket with a checkbox each; the cashier unticks the ones the customer removes.
  ingredients: jsonb('ingredients').$type<string[]>().notNull().default([]),
  active: boolean('active').notNull().default(true),
  position: integer('position').notNull().default(0),
})

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  // Random, used in URLs and "Mes commandes" (src/lib/order-history.ts).
  code: text('code').notNull().unique(),
  // Shown to customers and Bruno: delivery day + sequence, e.g. "20261127-001"; set once paid
  // (src/lib/order-number.ts).
  number: text('number').unique(),
  serviceDate: text('service_date').notNull(),
  status: text('status').$type<OrderStatus>().notNull().default('confirmee'),
  // First name only since the form was simplified (older orders hold the full name).
  customerName: text('customer_name').notNull(),
  // No longer asked; only older orders have one.
  email: text('email'),
  phone: text('phone').notNull(),
  company: text('company').notNull().default(''),
  // Id of a delivery_points row; null on older orders, which had a free address.
  deliveryPointId: text('delivery_point_id'),
  // Snapshot of the delivery point (name + address) at order time.
  addressLabel: text('address_label').notNull(),
  addressDetails: text('address_details').notNull().default(''),
  // Only on older orders: delivery points have no coordinates (the Maps link uses the address).
  lat: doublePrecision('lat'),
  lon: doublePrecision('lon'),
  paymentMethod: text('payment_method').$type<PaymentMethod>().notNull(),
  // SumUp checkout of the online payment, and the SumUp page where the customer pays it.
  sumupCheckoutId: text('sumup_checkout_id').unique(),
  paymentUrl: text('payment_url'),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  notes: text('notes').notNull().default(''),
  totalCents: integer('total_cents').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  deliveredAt: timestamp('delivered_at', { withTimezone: true }),
})

export const orderLines = pgTable('order_lines', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<'produit' | 'formule'>().notNull(),
  // Snapshot shown to Bruno and the customer, e.g. "Formule : Poulet Mayo + Oasis (Cassis)".
  label: text('label').notNull(),
  productId: integer('product_id').notNull(),
  productName: text('product_name').notNull(),
  variant: text('variant'),
  drinkId: integer('drink_id'),
  drinkName: text('drink_name'),
  drinkVariant: text('drink_variant'),
  quantity: integer('quantity').notNull(),
  unitPriceCents: integer('unit_price_cents').notNull(),
})

export type Product = typeof products.$inferSelect
export type FoodtruckItem = typeof foodtruckItems.$inferSelect
export type DeliveryPointRow = typeof deliveryPoints.$inferSelect
export type Settings = typeof settings.$inferSelect
export type Order = typeof orders.$inferSelect
export type OrderLine = typeof orderLines.$inferSelect
