import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { NotificationPanel, NotificationToast } from "@/components/notifications/NotificationBell";
import { NotificationsProvider } from "@/components/notifications/NotificationsProvider";
import "@/app/globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

/** <html> and the providers every part of the site shares (public site, member area, admin, partner portal). */
export function RootFrame({ lang = "en", children }: { lang?: string; children: ReactNode }) {
  return (
    <html lang={lang} className={`${geist.variable} ${geistMono.variable} h-full`}>
      <body className="min-h-full">
        <AuthProvider>
          <NotificationsProvider>
            {children}
            <NotificationPanel />
            <NotificationToast />
          </NotificationsProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
