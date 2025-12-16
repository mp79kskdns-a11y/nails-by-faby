import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nails by Fab",
  description: "Book your appointment",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}