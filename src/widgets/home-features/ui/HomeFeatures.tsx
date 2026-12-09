import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { Award, Droplets, Feather, Layers, ShieldCheck, Waves } from 'lucide-react'
import { getLocale } from 'next-intl/server'
import type { ComponentType } from 'react'

import { getHomeFeatures, type HomeFeature } from '@/entities/page'
import type { Locale } from '@/shared/i18n'
import { RichText } from '@/shared/ui/rich-text'

import { HairbrushIcon } from './HairbrushIcon'

// Keys of the "Іконка" options in the admin (globals/HomePage.ts).
const icons: Record<
  HomeFeature['icon'],
  ComponentType<{ className?: string; strokeWidth?: number; 'aria-hidden'?: boolean }>
> = {
  teeth: Layers,
  gentle: Feather,
  hair: Waves,
  water: Droplets,
  // The design item: a hairbrush rather than a palette, which reads as paint.
  colours: HairbrushIcon,
  award: Award,
  original: ShieldCheck,
}

// Why Tangle Teezer, from the admin ("Головна сторінка" → "Переваги Tangle Teezer"): a short brand story and
// the features as cards. Nothing without features; the home page still renders if they cannot be read, but
// the error is logged.
export async function HomeFeatures({ className }: { className?: string }) {
  const locale = (await getLocale()) as Locale
  const features = await getHomeFeatures(locale).catch((error) => {
    console.error('HomeFeatures:', error)
    return null
  })
  if (!features?.items.length) return null

  return (
    <section aria-labelledby="home-features-title" className={className}>
      <div className="container">
        <header className="mx-auto max-w-2xl text-center">
          <h2 id="home-features-title" className="text-2xl leading-tight md:text-[1.75rem]">
            {features.title}
          </h2>
          {features.intro && (
            <p className="mt-3 text-base text-pretty text-muted-foreground">{features.intro}</p>
          )}
        </header>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 md:mt-10 lg:grid-cols-3">
          {features.items.map((item) => {
            const Icon = icons[item.icon]
            return (
              <li key={item.id ?? item.title} className="rounded-xl bg-muted p-5 md:p-6">
                <Icon aria-hidden className="size-7 text-primary" strokeWidth={1.5} />
                <h3 className="mt-3 text-lg leading-snug font-semibold">{item.title}</h3>
                <RichText
                  data={item.text as SerializedEditorState}
                  className="mt-2 space-y-2 text-base text-foreground/80 [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-foreground"
                />
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
