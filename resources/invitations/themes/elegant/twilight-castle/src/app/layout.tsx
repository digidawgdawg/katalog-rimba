import type { Metadata } from "next";
import "./globals.css";
import { theme } from "@/data/invitation";
import { buildCssVars } from "@/lib/css-vars";
export const metadata: Metadata = {title:"Twilight Castle ? Rimba",robots:{index:false,follow:false}};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="id" suppressHydrationWarning><head>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;500;600&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500;1,600&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap" />
    <style id="rimba-theme-vars" dangerouslySetInnerHTML={{__html:buildCssVars(theme)}} />
  </head><body>{children}</body></html>;
}
