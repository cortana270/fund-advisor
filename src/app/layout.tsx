import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fund Advisor - Recommandations de fonds",
  description: "Outil de recommandation de fonds pour conseillers financiers canadiens",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body className="antialiased">{children}</body>
    </html>
  );
}
