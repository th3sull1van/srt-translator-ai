import "./globals.css";
import type { Metadata } from "next";
import { ThemeScript } from "@/components/ThemeScript";
import { AppHeader, AppFooter } from "@/components/AppHeader";
import { NotificationPrompt } from "@/components/NotificationPrompt";
import { I18nProvider } from "@/i18n/context";
import { themeInitScript } from "@/lib/theme-init";

export const metadata: Metadata = {
  title: "Tradutor de Legendas — SRT com IA",
  description: "Tradução inteligente de legendas SRT via LLM OpenAI-compatible",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript() }} />
      </head>
      <body className="min-h-screen antialiased">
        <I18nProvider>
          <ThemeScript />
          <AppHeader />
          <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
          <AppFooter />
          <NotificationPrompt />
        </I18nProvider>
      </body>
    </html>
  );
}