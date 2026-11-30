import type { CollectionConfig } from 'payload'
import { slugField } from 'payload'

import { slugify } from '@/shared/lib/slugify'

import { contentEditors, publishedOrEditors } from '../access'
import { faqItemFields, metaField } from '../fields'

export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'slug', '_status'],
  },
  access: {
    read: publishedOrEditors,
    readVersions: contentEditors,
    create: contentEditors,
    update: contentEditors,
    delete: contentEditors,
  },
  versions: {
    drafts: true,
  },
  fields: [
    { name: 'title', type: 'text', required: true, localized: true },
    {
      name: 'navTitle',
      label: 'Коротка назва',
      type: 'text',
      localized: true,
      admin: { description: 'Для посилань у футері; порожньо – повна назва' },
    },
    slugField({ useAsSlug: 'title', localized: true, slugify }),
    {
      type: 'row',
      admin: { position: 'sidebar' },
      fields: [
        {
          name: 'showInFooter',
          label: 'Показувати у футері',
          type: 'checkbox',
          defaultValue: false,
        },
        {
          name: 'footerOrder',
          label: 'Порядок у футері',
          type: 'number',
          defaultValue: 0,
          admin: { description: 'Менше – вище' },
        },
      ],
    },
    {
      name: 'serviceRole',
      label: 'Службова роль',
      type: 'select',
      // The checkout links the offer and the privacy policy by this, not by a slug. Not unique, so a page
      // can be duplicated for a new edition; the most recently updated published page with a role wins.
      index: true,
      options: [
        { label: 'Публічна оферта', value: 'offer' },
        { label: 'Політика конфіденційності', value: 'privacy' },
      ],
      admin: {
        position: 'sidebar',
        description: 'На цю сторінку посилається рядок згоди під кнопкою «Підтвердити замовлення»',
      },
    },
    {
      name: 'isArticle',
      label: 'Стаття',
      type: 'checkbox',
      defaultValue: false,
      // Article structured data (with dates) for guides; the other pages are a plain WebPage.
      admin: {
        position: 'sidebar',
        description:
          'Корисна стаття (як мити, як відрізнити оригінал): у пошуку позначається як стаття з датою. Службові сторінки (оплата, FAQ, оферта) – без позначки',
      },
    },
    { name: 'content', type: 'richText', localized: true },
    {
      name: 'faq',
      label: 'Часті питання',
      type: 'array',
      // Per language, like the category FAQ. Shown under the text, one block per topic.
      localized: true,
      labels: { singular: 'Тема', plural: 'Теми' },
      admin: {
        initCollapsed: true,
        description: 'Питання й відповіді під текстом сторінки, згруповані за темами',
      },
      fields: [
        { name: 'title', label: 'Тема', type: 'text', required: true },
        {
          name: 'items',
          label: 'Питання',
          type: 'array',
          labels: { singular: 'Питання', plural: 'Питання' },
          fields: faqItemFields,
        },
      ],
    },
    metaField,
  ],
}
