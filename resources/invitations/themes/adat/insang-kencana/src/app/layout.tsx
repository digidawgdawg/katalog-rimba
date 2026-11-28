import type { Metadata } from "next";
import "./globals.css";
import { theme } from "@/data/invitation";
import { buildCssVars } from "@/lib/css-vars";
export const metadata: Metadata = {title:"Insang Kencana ? Rimba",robots:{index:false,follow:false}};
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="id" suppressHydrationWarning><head>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <style id="rimba-theme-vars" dangerouslySetInnerHTML={{__html:buildCssVars(theme)}} />
  </head><body>{children}</body></html>;
}
