import type { GlobalConfig } from 'payload'

import { adminOnly, adminOnlyField } from '../access'
import { repriceProducts } from '../hooks/salePrices'

// Shop-wide settings edited in the admin. Not in the sidebar's groups: SettingsNavLink links it with a gear.
export const ShopSettings: GlobalConfig = {
  slug: 'shop-settings',
  label: 'Налаштування',
  admin: { group: false },
  access: {
    read: () => true,
    update: adminOnly,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Знижки',
          fields: [
            {
              name: 'discountPercent',
              label: 'Знижка на сайті, %',
              type: 'number',
              required: true,
              // Brushes and sprays sell at the full price (supplier's price minus 1 UAH); a sale (Black
              // Friday: 20%) is set here for its duration.
              defaultValue: 0,
              min: 0,
              max: 90,
              admin: {
                description:
                  'Ціна на сайті = повна ціна мінус знижка, округлено до гривні. Після збереження ціни всіх товарів перераховуються (крім товарів з власною знижкою).',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'bundleDiscountEnabled',
                  label: 'Знижка за комплект увімкнена',
                  type: 'checkbox',
                  defaultValue: true,
                  admin: {
                    description:
                      'Tangle Teezer разом з Invisibobble в одному замовленні: банер на сайті й знижка в кошику',
                  },
                },
                {
                  name: 'bundleDiscountPercent',
                  label: 'Знижка за комплект, %',
                  type: 'number',
                  defaultValue: 7,
                  min: 1,
                  max: 50,
                  required: true,
                },
              ],
            },
          ],
        },
        {
          label: 'Emails для замовлень',
          description:
            'Адреси, на які приходить лист про кожне нове замовлення. Користувачі адмінки з позначкою «Приймати замовлення» отримують його й так.',
          fields: [
            {
              // Extra addresses for the new-order email (notifyNewOrder), such as managers without an admin
              // account. The settings are public, the addresses are not: admins only.
              name: 'orderEmails',
              label: 'Адреси',
              type: 'array',
              labels: { singular: 'Адреса', plural: 'Адреси' },
              access: { read: adminOnlyField, create: adminOnlyField, update: adminOnlyField },
              fields: [{ name: 'email', label: 'Email', type: 'email', required: true }],
            },
          ],
        },
      ],
    },
  ],
  hooks: { afterChange: [repriceProducts] },
}
