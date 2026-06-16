import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AeroRoute - Smart Cycling Routes',
  description: 'Find the best cycling route based on today\'s weather and elevation',
  viewport: 'width=device-width, initial-scale=1',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  )
}
