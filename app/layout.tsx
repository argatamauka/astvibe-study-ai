import "./globals.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ASTvibe Study AI",
  description: "Ruang belajar terstruktur untuk curi start mata kuliah.",
  applicationName: "ASTvibe Study AI",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
