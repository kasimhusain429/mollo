import { Fraunces, Bricolage_Grotesque } from 'next/font/google';
import { brand } from '@/data/brand';
import Providers from '@/components/chrome/Providers';
import Header from '@/components/chrome/Header';
import CartDrawer from '@/components/chrome/CartDrawer';
import Footer from '@/components/chrome/Footer';
import Preloader, { preloaderScript } from '@/components/chrome/Preloader';
import CreamField from '@/components/gl/CreamField';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  axes: ['SOFT', 'WONK', 'opsz'],
  variable: '--font-fraunces',
  display: 'swap',
});

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  axes: ['opsz', 'wdth'],
  variable: '--font-bricolage',
  display: 'swap',
});

export const metadata = {
  title: {
    default: `${brand.name}: slow-churned ice cream`,
    template: `%s | ${brand.name}`,
  },
  description: brand.description,
  openGraph: {
    title: `${brand.name}: slow-churned ice cream`,
    description: brand.description,
    type: 'website',
  },
};

export const viewport = {
  themeColor: '#f0386b',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${bricolage.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: preloaderScript }} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Providers>
          <CreamField />
          <Preloader />
          <Header />
          <main id="main" className="page">
            {children}
          </main>
          <Footer />
          <CartDrawer />
        </Providers>
      </body>
    </html>
  );
}
