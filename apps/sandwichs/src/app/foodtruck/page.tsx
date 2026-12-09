import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/auth'
import { getFoodtruckMenu, getSettings } from '@/lib/queries'
import { PointOfSale } from './point-of-sale'

export const dynamic = 'force-dynamic'

export default async function FoodtruckPage() {
  if (!(await isAdmin())) redirect('/admin/login?next=/foodtruck')
  const [menu, settings] = await Promise.all([getFoodtruckMenu(), getSettings()])
  return (
    <PointOfSale
      menu={menu.map(({ id, section, name, priceCents, ingredients }) => ({ id, section, name, priceCents, ingredients }))}
      formulaPriceCents={settings.foodtruckFormulaPriceCents}
    />
  )
}
