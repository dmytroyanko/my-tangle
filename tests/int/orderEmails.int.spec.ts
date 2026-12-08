import config from '@payload-config'
import { getPayload, type Payload, type SendEmailOptions } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Order } from '@/payload/payload-types'

// The new-order emails (notifyNewOrder): sending is replaced with a recorder, so nothing leaves the machine.

let payload: Payload
let sent: SendEmailOptions[]
const created: {
  collection: 'categories' | 'products' | 'payment-methods' | 'users'
  id: number
}[] = []
let productId: number
let paymentMethodId: number

const CUSTOMER = 'customer@example.com'
const MANAGER = 'manager@example.com'
const LISTED = 'listed@example.com'
const PHONE = '+38 067 123 45 67'

async function createOrder(data: Partial<Order> = {}) {
  return payload.create({
    collection: 'orders',
    data: {
      status: 'new',
      locale: 'uk',
      firstName: 'Олена',
      lastName: 'Тестова',
      phone: PHONE,
      email: CUSTOMER,
      items: [
        { product: productId, title: 'The Original', variant: 'Pink', quantity: 2, price: 650 },
      ],
      fullTotal: 1400,
      discount: 100,
      total: 1300,
      delivery: { method: 'nova-poshta', city: 'Київ', warehouse: 'Відділення №5' },
      paymentMethod: paymentMethodId,
      payment: 'Післяплата',
      ...data,
    },
  })
}

// The emails go out a moment after the order is saved (outside a request: setTimeout in the hook).
const emailsTo = async (to: string, orderId: number, count = 1) => {
  const ofOrder = () =>
    sent.filter((email) => email.to === to && String(email.subject).includes(`№${orderId}`))
  await vi.waitFor(() => expect(ofOrder()).toHaveLength(count), { timeout: 5000 })
  return ofOrder()
}

describe('order emails', () => {
  beforeAll(async () => {
    // A Telegram token from a local .env would message the real orders chat.
    process.env.TELEGRAM_BOT_TOKEN = ''
    payload = await getPayload({ config })

    const category = await payload.create({
      collection: 'categories',
      data: { title: 'Тестова серія', slug: 'test-order-emails' },
    })
    const product = await payload.create({
      collection: 'products',
      data: {
        title: 'The Original',
        colorName: 'Pink',
        slug: 'test-order-emails-pink',
        fullPrice: 700,
        category: category.id,
        _status: 'published',
      },
    })
    const method = await payload.create({
      collection: 'payment-methods',
      locale: 'uk',
      data: { title: 'Післяплата', note: 'Комісія 2% + 20 грн' },
    })
    await payload.update({
      collection: 'payment-methods',
      id: method.id,
      locale: 'ru',
      data: { title: 'Наложенный платёж', note: 'Комиссия 2% + 20 грн' },
    })
    // The first account in an empty database becomes the admin, which cannot be deleted: it stays, and a
    // later run finds it.
    const {
      docs: [existing],
    } = await payload.find({ collection: 'users', where: { email: { equals: MANAGER } } })
    const manager = existing
      ? await payload.update({
          collection: 'users',
          id: existing.id,
          data: { receiveOrders: true },
        })
      : await payload.create({
          collection: 'users',
          data: { email: MANAGER, password: 'test-only-password', receiveOrders: true },
        })
    productId = product.id
    paymentMethodId = method.id
    created.push(
      ...(manager.role === 'admin' ? [] : [{ collection: 'users' as const, id: manager.id }]),
      { collection: 'payment-methods', id: method.id },
      { collection: 'products', id: product.id },
      { collection: 'categories', id: category.id },
    )
    // The manager again, in other case, to check that every address gets one email.
    await payload.updateGlobal({
      slug: 'shop-settings',
      data: { orderEmails: [{ email: MANAGER.toUpperCase() }, { email: LISTED }] },
    })
  })

  beforeEach(() => {
    sent = []
    vi.spyOn(payload, 'sendEmail').mockImplementation(async (email) => {
      sent.push(email as SendEmailOptions)
    })
  })

  afterAll(async () => {
    vi.restoreAllMocks()
    if (!payload) return
    await payload.delete({ collection: 'orders', where: { phone: { equals: PHONE } } })
    for (const { collection, id } of created) await payload.delete({ collection, id })
    await payload.updateGlobal({ slug: 'shop-settings', data: { orderEmails: [] } })
  })

  it('sends the customer a copy of the order in Ukrainian, as HTML and text', async () => {
    const order = await createOrder()
    const [email] = await emailsTo(CUSTOMER, order.id)

    expect(email.subject).toMatch(new RegExp(`^Замовлення №${order.id} на `))
    for (const part of [email.html, email.text].map(String)) {
      expect(part).toContain(`Ви оформили замовлення №${order.id}`)
      expect(part).toContain('The Original Pink')
      // As the email formats it: uk-UA groups thousands with a no-break space.
      expect(part).toContain(`${(1300).toLocaleString('uk-UA')} грн`)
      expect(part).toContain('Післяплата')
      expect(part).toContain('Київ, Відділення №5')
    }
  })

  it('writes in Russian and links the Russian site for a Russian order', async () => {
    const order = await createOrder({ locale: 'ru' })
    const [email] = await emailsTo(CUSTOMER, order.id)

    expect(email.subject).toMatch(new RegExp(`^Заказ №${order.id} на `))
    expect(String(email.text)).toContain(`Вы оформили заказ №${order.id}`)
    expect(String(email.text)).toContain('Наложенный платёж')
    expect(String(email.html)).toMatch(/href="https?:\/\/[^"]+\/ru"/)
  })

  it('emails each manager once: users with "receive orders" and the admin list', async () => {
    const order = await createOrder()
    // The managers' emails go out together, so once one is recorded a duplicate would be too.
    await emailsTo(LISTED, order.id)

    expect(sent.map((email) => String(email.to).toLowerCase()).sort()).toEqual(
      [CUSTOMER, LISTED, MANAGER].sort(),
    )
  })

  it('sends no customer email without an address, and still tells the managers', async () => {
    const order = await createOrder({ email: null })
    await emailsTo(MANAGER, order.id)

    expect(sent.filter((email) => email.to === CUSTOMER)).toHaveLength(0)
  })

  it("escapes the customer's text", async () => {
    const order = await createOrder({ comment: '<script>alert(1)</script>' })
    const [email] = await emailsTo(CUSTOMER, order.id)

    expect(String(email.html)).not.toContain('<script>')
    expect(String(email.html)).toContain('&lt;script&gt;')
  })

  it("keeps the managers' addresses out of the public shop settings", async () => {
    const settings = await payload.findGlobal({ slug: 'shop-settings', overrideAccess: false })

    expect(settings.bundleDiscountPercent).toBeTypeOf('number')
    expect(JSON.stringify(settings)).not.toContain(LISTED)
  })

  it('does not fail the order when sending fails, and logs the error', async () => {
    const logged = vi.spyOn(payload.logger, 'error').mockImplementation(() => undefined)
    vi.spyOn(payload, 'sendEmail').mockRejectedValue(new Error('SMTP down'))

    await expect(createOrder()).resolves.toMatchObject({ total: 1300 })
    await vi.waitFor(
      () => expect(logged).toHaveBeenCalledWith(expect.anything(), 'notifyNewOrder'),
      { timeout: 5000 },
    )
    logged.mockRestore()
  })
})
