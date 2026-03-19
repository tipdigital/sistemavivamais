import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Viva+ Santos",
  description: "Plataforma de gestão cultural da Prefeitura de Santos",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
