import "./globals.css"
import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"
import { cookies } from "next/headers"

import { AppFooter, AppHeader } from "@/components/AppHeader"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { I18nProvider } from "@/i18n/context"
import { dictionaries, type Locale } from "@/i18n/dictionaries"
import { ThemeProvider } from "@/components/theme-provider"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

async function serverLocale(): Promise<Locale> {
  const c = (await cookies()).get("locale")?.value
  if (c === "pt-BR" || c === "en") return c
  return "pt-BR"
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await serverLocale()
  const d = dictionaries[locale] ?? dictionaries["pt-BR"]
  return {
    title: d.meta.title,
    description: d.meta.description,
  }
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#191c1f" },
  ],
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await serverLocale()
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <I18nProvider>
            <TooltipProvider delayDuration={250}>
              <AppHeader />
              <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
                {children}
              </main>
              <AppFooter />
              <Toaster position="bottom-right" />
            </TooltipProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
