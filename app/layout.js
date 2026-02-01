import { Inter } from 'next/font/google'
import './globals.css'
import ClientLayout from '@/components/ClientLayout'

const inter = Inter({ subsets: ['latin'] })

export const metadata = {
  title: 'Fargekoder - M51 Marketing',
  description: 'Analyser nettsider for å finne farger, fonter og logoer. Få AI-genererte paletteforslag.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="no">
      <body className={inter.className}>
        <ClientLayout>{children}</ClientLayout>
      </body>
    </html>
  )
}
