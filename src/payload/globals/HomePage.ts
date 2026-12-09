import type { GlobalConfig } from 'payload'

import { contentEditors } from '../access'
import { faqItemFields } from '../fields'

// Content of the home page that is not a category: the brand's features and the questions under the catalog.
export const HomePage: GlobalConfig = {
  slug: 'home-page',
  label: 'Головна сторінка',
  access: {
    read: () => true,
    update: contentEditors,
  },
  fields: [
    {
      name: 'features',
      label: 'Переваги Tangle Teezer',
      type: 'group',
      admin: { description: 'Блок під категоріями на головній; без пунктів блок не показується' },
      fields: [
        {
          name: 'title',
          label: 'Заголовок',
          type: 'text',
          localized: true,
          // Needed once there are items: the block would show an empty heading. Optional before, so the FAQ
          // can be saved while the block is empty.
          validate: (value: unknown, { siblingData }: { siblingData: { items?: unknown[] } }) =>
            !siblingData.items?.length || Boolean(value) || 'Потрібен заголовок блоку',
        },
        { name: 'intro', label: 'Вступ', type: 'textarea', localized: true },
        {
          name: 'items',
          label: 'Пункти',
          type: 'array',
          // Rows shared by both languages, like product specs: the icon and order stay the same.
          labels: { singular: 'Пункт', plural: 'Пункти' },
          admin: { initCollapsed: true },
          fields: [
            {
              name: 'icon',
              label: 'Іконка',
              type: 'select',
              required: true,
              // Keys of src/widgets/home-features/ui/HomeFeatures.tsx.
              options: [
                { label: 'Зубці (шари)', value: 'teeth' },
                { label: "Пір'їна", value: 'gentle' },
                { label: 'Хвилі', value: 'hair' },
                { label: 'Краплі', value: 'water' },
                { label: 'Щітка', value: 'colours' },
                { label: 'Нагорода', value: 'award' },
                { label: 'Щит', value: 'original' },
              ],
            },
            { name: 'title', label: 'Заголовок', type: 'text', required: true, localized: true },
            { name: 'text', label: 'Текст', type: 'richText', required: true, localized: true },
          ],
        },
      ],
    },
    {
      name: 'faq',
      label: 'Часті питання',
      type: 'array',
      // Per language, like the category FAQ. Shown under the categories, e.g. care tips shared by all brushes.
      localized: true,
      labels: { singular: 'Питання', plural: 'Питання' },
      admin: {
        initCollapsed: true,
        description: 'Блок під категоріями на головній; порожньо – блок не показується',
      },
      fields: faqItemFields,
    },
  ],
}
