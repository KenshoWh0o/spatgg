// En premier : cette feuille dit l'ordre des couches de style.
import '@/styles/global.css';
import { Suspense } from 'react';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import tokens from '@spatgg/tokens/tokens.json';
import { BottomNav } from '@/components/layout/BottomNav';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { CommandPalette } from '@/components/search/CommandPalette';
import { TipLayer } from '@/components/tips/TipLayer';
import { Said } from '@/components/ui/Said';
import { routing } from '@/i18n/routing';
import { armFirstLight } from '@/lib/first-light';
import { INDEXABLE, siteUrl } from '@/lib/site';
import { fontDisplay, fontSans } from '../fonts';
import styles from './layout.module.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('meta');
  return {
    // Adresse réelle du déploiement : l'image de partage (og:image) en tire son adresse absolue.
    metadataBase: new URL(siteUrl()),
    title: { default: t('siteName'), template: `%s · ${t('siteName')}` },
    description: t('description'),
    openGraph: { images: ['/brand/og-image.png'] },
    // Bêta : aucune indexation tant que l'interrupteur INDEXABLE (src/lib/site.ts) vaut false.
    robots: { index: INDEXABLE, follow: INDEXABLE },
  };
}

export const viewport: Viewport = {
  themeColor: tokens['surface-base'],
};

export default async function LocaleLayout({ children }: LayoutProps<'/[locale]'>) {
  const locale = await rootLocale();
  // Langue inconnue : seulement pour une adresse que le proxy ne réécrit pas, avec un point (ex. /absent.txt) ;
  // les autres (/de, /de/meta) passent par la page 404 traduite. Aucune page 404 au-dessus de ce layout :
  // Next.js montre la sienne, en anglais, avec le statut 404.
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations('nav');
  return (
    // Le script qui suit pose un attribut sur cette balise avant que React ne la lise.
    <html lang={locale} className={`${fontDisplay.variable} ${fontSans.variable}`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: armFirstLight }} />
        <NextIntlClientProvider>
          <a href="#contenu" className={styles.skip}>
            {t('skipToContent')}
          </a>
          <SiteHeader />
          <main id="contenu" className={styles.main}>
            {children}
          </main>
          <SiteFooter />
          <BottomNav />
          <CommandPalette />
          <Said />
          {/* L'infobulle se ferme quand la page change : elle lit l'adresse, inconnue d'avance sur un profil. */}
          <Suspense fallback={null}>
            <TipLayer />
          </Suspense>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
