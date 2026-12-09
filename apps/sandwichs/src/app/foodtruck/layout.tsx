import type { Metadata, Viewport } from 'next'

// The food truck's till is an installable app of its own, "Suricate Caisse" (Bruno's tablet home
// screen), scope /foodtruck.
export const metadata: Metadata = {
  title: 'Suricate Caisse',
  manifest: '/foodtruck-app/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'Suricate Caisse', statusBarStyle: 'default' },
  icons: { apple: '/foodtruck-app/apple-touch-icon.png' },
}

export const viewport: Viewport = { themeColor: '#ffffff' }

export default function FoodtruckLayout({ children }: { children: React.ReactNode }) {
  return children
}
