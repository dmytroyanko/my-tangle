import type { GlobalConfig } from 'payload'

import { adminOnly } from '../access'

// The product feed for Google Merchant Center (Shopping ads, Performance Max, dynamic remarketing), one per
// language, built from the catalog on every fetch: /feeds/google-merchant.xml and google-merchant-ru.xml.
export const MerchantFeed: GlobalConfig = {
  slug: 'merchant-feed',
  label: 'Фід Google Merchant',
  admin: {
    group: 'Маркетинг',
    description:
      'Товари для Google Merchant Center. Фід складається з каталогу автоматично: ціни, наявність і фото завжди актуальні.',
  },
  access: {
    read: adminOnly,
    update: adminOnly,
  },
  fields: [
    {
      name: 'links',
      type: 'ui',
      admin: { components: { Field: '/payload/components/MerchantFeedLinks#MerchantFeedLinks' } },
    },
    {
      name: 'enabled',
      label: 'Фід увімкнено',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description: 'Вимкнений фід відповідає «не знайдено», і Google перестає оновлювати товари',
      },
    },
    {
      name: 'shippingPrice',
      label: 'Доставка Новою Поштою від, грн',
      type: 'number',
      required: true,
      defaultValue: 80,
      min: 0,
      admin: { description: 'Вартість доставки, яку Google показує біля ціни. Платить клієнт.' },
    },
  ],
}
