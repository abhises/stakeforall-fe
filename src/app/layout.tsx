import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AuthProvider } from "@/components/AuthProvider";
import { NotificationPanel, NotificationToast } from "@/components/notifications/NotificationBell";
import { NotificationsProvider } from "@/components/notifications/NotificationsProvider";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Stakeforall – Profit from every startup you help build", template: "%s · Stakeforall" },
  description:
    "A startup cooperative. Bring your skills, build startups with a team, and get paid out from every project on the platform.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geist.variable} ${geistMono.variable} h-full`}>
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
