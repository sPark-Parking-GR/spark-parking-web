import type { Metadata, Viewport } from 'next'
import { cookies, headers } from 'next/headers'
import { NextIntlClientProvider } from 'next-intl'
import { tokenCss } from '@spark/ui'
import { AppThemeProvider } from '../components/AppThemeProvider'
import { DocumentTitle } from '../components/DocumentTitle'
import { PageTransitionOverlayProvider } from '../components/PageTransitionOverlay'
import { resolveLocale } from '../i18n/locales'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/montserrat-alternates/500.css'
import '@fontsource/montserrat-alternates/600.css'
import '@fontsource/montserrat-alternates/700.css'
import './globals.css'
import './dashboard-shell.css'
import './portal/index.css'

export const metadata: Metadata = {
  title: 'sPark Portal',
  description: 'Operator and platform administration for sPark.',
  icons: { icon: '/icon.png', apple: '/icon.png' },
}

// cover lets the shell pad itself with env(safe-area-inset-*) on notched phones.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

// The one token stylesheet, generated from @spark/ui: dark by default, the system's light
// preference when no choice was made, and an explicit data-theme (set from localStorage before
// first paint) always wins over both.
const themeStyle = tokenCss()

// Runs before first paint so a remembered theme never flashes the other one. Storage can be
// blocked (private mode), hence the try/catch.
const themeBootScript = `try{var t=localStorage.getItem('spark-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies()
  const headerStore = await headers()
  const locale = resolveLocale(
    cookieStore.get('spark-lang')?.value,
    headerStore.get('accept-language'),
  )
  const messages = (await import(`../../messages/${locale}.json`)).default

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeStyle }} />
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <DocumentTitle />
          <AppThemeProvider>
            <PageTransitionOverlayProvider>{children}</PageTransitionOverlayProvider>
          </AppThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
