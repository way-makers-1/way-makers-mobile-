import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Script from "next/script";
import "./globals.css";
import { AppProviders } from "@/components/providers/AppProviders";
import { readLocaleFromCookies } from "@/lib/i18n/server";
import { LOCALE_DIRECTION } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Way Makers 1.0",
  description:
    "Way Makers — a Learning, Execution, Community, and Accountability Operating System.",
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
};export const runtime = "edge";
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const locale = readLocaleFromCookies(cookieStore.toString());
  const dir = LOCALE_DIRECTION[locale];

  return (
    <html lang={locale} dir={dir} suppressHydrationWarning>
      <body className="antialiased">
        <Script id="sw-cleanup">
            {`
              if ('serviceWorker' in navigator) {
                navigator.serviceWorker.getRegistrations().then(function(registrations) {
                  for (let r of registrations) {
                    r.unregister().then(() => {

                    });
                  }
                });
              }
              if ('caches' in window) {
                caches.keys().then(function(keys) {
                  for (let k of keys) {
                    caches.delete(k).then(() => {

                    });
                  }
                });
              }
            `}
        </Script>
        <AppProviders locale={locale}>{children}</AppProviders>
      </body>
    </html>
  );
}
