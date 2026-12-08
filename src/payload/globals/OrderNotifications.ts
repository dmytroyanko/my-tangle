import type { GlobalConfig } from 'payload'

import { adminOnly } from '../access'

// Extra addresses for the new-order email (notifyNewOrder), such as managers without an admin account. Read
// only by admins: the list must not leak through the public API.
export const OrderNotifications: GlobalConfig = {
  slug: 'order-notifications',
  label: 'Сповіщення про замовлення',
  admin: {
    description:
      'Адреси, на які приходить лист про кожне нове замовлення. Користувачі адмінки з позначкою «Приймати замовлення» отримують його й так.',
  },
  access: {
    read: adminOnly,
    update: adminOnly,
  },
  fields: [
    {
      name: 'emails',
      label: 'Email для замовлень',
      type: 'array',
      labels: { singular: 'Email', plural: 'Emails' },
      fields: [{ name: 'email', label: 'Email', type: 'email', required: true }],
    },
  ],
}
