import type { Metadata } from "next";
import "./globals.css";
import { Inter, Space_Grotesk, Space_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/components/theme-provider";
import type { Viewport } from "next";
import { StorageInit } from "@/components/StorageInit";
import { PwaInit } from "@/components/PwaInit";
import { OG_IMAGE, SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: "nextpointer", url: "https://github.com/nextpointer" }],
  creator: "nextpointer",
  publisher: "nextpointer",
  category: "productivity",
  keywords: SITE_KEYWORDS,
  alternates: { canonical: "/" },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: {
    type: "website",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_US",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: OG_IMAGE.url, alt: OG_IMAGE.alt }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
    other: [
      {
        rel: "icon",
        url: "/android-chrome-192x192.png",
        type: "image/png",
        sizes: "192x192",
      },
      {
        rel: "icon",
        url: "/android-chrome-512x512.png",
        type: "image/png",
        sizes: "512x512",
      },
    ],
  },
};

/** Schema.org description of the app, emitted as JSON-LD in the document. */
const APP_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "ProductivityApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  isAccessibleForFree: true,
  author: { "@type": "Person", name: "nextpointer", url: "https://github.com/nextpointer" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#121214" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // Prevents iOS from zooming in on input focus
  interactiveWidget: "resizes-content",
  viewportFit: "cover",
};

const sg = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const sm = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--space-mono",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Runs while parsing, before the first paint, exactly like the theme
            script: on a true landing the chrome is hidden from the first
            frame instead of after hydration. Server-rendered on purpose - a
            <script> rendered by a client component never executes and warns.
            Keys mirror HAS_NOTES_HINT_KEY and the intro-played flag. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==="/"&&localStorage.getItem('n0t3s:has-notes')!=="1"&&!sessionStorage.getItem("n0t3s:landing-intro-played"))document.documentElement.setAttribute("data-landing-intro","")}catch(e){}`,
          }}
        />
        <script
          type="application/ld+json"
          // Static, app-authored data - never user input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(APP_JSON_LD) }}
        />
      </head>
      <body className={`${sg.variable} ${sm.variable} ${inter.variable} ${inter.className} overflow-hidden`}>
      <ThemeProvider
          attribute="class"
          // An explicit default would force every first visit to light; the
          // system theme is what the user actually chose. A manual toggle
          // still overrides it (next-themes persists the choice).
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <StorageInit />
          <PwaInit />
          <main
            className={`flex h-[100dvh] w-full justify-center items-center flex-col gap-2 overflow-hidden ${sg.className} `}
          >
            {children}
            <Toaster
              position="bottom-center"
              containerStyle={{ bottom: "max(1rem, env(safe-area-inset-bottom))" }}
              toastOptions={{
                className: "text-sm",
                style: {
                  background: "var(--background)",
                  color: "var(--foreground)",
                  border: "1px solid var(--border)",
                  borderRadius: "14px",
                },

                iconTheme: {
                  primary: "var(--foreground)",
                  secondary: "var(--background)",
                },
              }}
            />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
