import { createTranslator } from 'next-intl'
import { after } from 'next/server'
import type { CollectionAfterChangeHook, Payload } from 'payload'

import { phones, productionUrl, siteUrl } from '@/shared/config'
// Not the '@/shared/i18n' index: its navigation needs Next.js, and this file is loaded with the Payload config.
import { routing, type Locale } from '@/shared/i18n/routing'

import ruEmails from '../../../messages/emails/ru.json'
import ukEmails from '../../../messages/emails/uk.json'
import type { Order } from '../payload-types'

// Tells the shop about a new order: a Telegram message to the orders chats (TELEGRAM_BOT_TOKEN and
// TELEGRAM_ORDERS_CHAT_ID, comma-separated) and an email to every user with "receive orders" and to the
// addresses in the "order notifications" settings. The customer gets a copy by email if they left one. A
// channel that is not set up is skipped, and a failed one is logged: the order is saved either way.
//
// The hook runs inside the create transaction, so the messages go out only after the response (Next.js
// `after`): the customer does not wait for Telegram or SMTP, and the order is read again first, so a
// create that was rolled back sends nothing. Outside a request (scripts) they go out a moment later.
export const notifyNewOrder: CollectionAfterChangeHook<Order> = ({ doc, operation, req }) => {
  if (operation !== 'create') return doc
  const send = () => notify(doc.id, req.payload)
  try {
    after(send)
  } catch {
    setTimeout(send, 1000)
  }
  return doc
}

async function notify(id: number, payload: Payload) {
  try {
    const order = await payload.findByID({
      collection: 'orders',
      id,
      depth: 0,
      disableErrors: true,
    })
    if (!order) return
    const lines = describe(order)
    const results = await Promise.allSettled([
      sendTelegram(lines),
      sendEmails(order, lines, payload),
      sendCustomerEmail(order, payload),
    ])
    for (const result of results)
      if (result.status === 'rejected')
        payload.logger.error({ err: result.reason }, 'notifyNewOrder')
  } catch (err) {
    payload.logger.error({ err }, 'notifyNewOrder')
  }
}

const money = (value: number | null | undefined) => `${(value ?? 0).toLocaleString('uk-UA')} грн`
const adminUrl = (id: number) => new URL(`/admin/collections/orders/${id}`, siteUrl).href

// Staging and local copies notify the same chats as the shop: their orders are titled with the site they
// came from.
const siteHost = new URL(siteUrl).host
const sitePrefix = siteHost === new URL(productionUrl).host ? '' : `[${siteHost}] `

// The order as text lines, the same for both channels (unescaped).
function describe(order: Order) {
  const name = [order.lastName, order.firstName].filter(Boolean).join(' ')
  return {
    title: `${sitePrefix}Нове замовлення №${order.id}`,
    customer: [name, order.phone, order.email].filter(Boolean).join(', '),
    delivery: `Нова Пошта: ${order.delivery?.city ?? ''}, ${order.delivery?.warehouse ?? ''}`,
    items: (order.items ?? []).map(
      (item) =>
        `${item.title ?? ''} ${item.variant ?? ''} × ${item.quantity} – ${money(item.price * item.quantity)}`,
    ),
    total:
      order.discount && order.discount > 0
        ? `Разом: ${money(order.total)} (знижка ${money(order.discount)})`
        : `Разом: ${money(order.total)}`,
    payment: `Оплата: ${order.payment || 'не вказано'}`,
    comment: order.comment ? `Коментар: ${order.comment}` : null,
    link: adminUrl(order.id),
  }
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const TELEGRAM_LIMIT = 4096

async function sendTelegram(order: ReturnType<typeof describe>) {
  const token = process.env.TELEGRAM_BOT_TOKEN
  // One or more chats, comma-separated: every manager who wrote to the bot, or a group.
  const chatIds = (process.env.TELEGRAM_ORDERS_CHAT_ID ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean)
  if (!token || !chatIds.length) return
  const head = [
    `<b>${escapeHtml(order.title)}</b>`,
    escapeHtml(order.customer),
    escapeHtml(order.delivery),
    '',
  ]
  const tail = [
    '',
    `<b>${escapeHtml(order.total)}</b>`,
    escapeHtml(order.payment),
    ...(order.comment ? [escapeHtml(order.comment)] : []),
    '',
    `<a href="${escapeHtml(order.link)}">Відкрити в адмінці</a>`,
  ]
  // Telegram refuses messages over 4096 characters: a long list is cut, the full order is in the admin.
  const items: string[] = []
  let size = [...head, ...tail].join('\n').length + 40
  for (const [index, item] of order.items.entries()) {
    const line = `• ${escapeHtml(item)}`
    if (size + line.length + 1 > TELEGRAM_LIMIT) {
      items.push(`… і ще ${order.items.length - index} поз.`)
      break
    }
    items.push(line)
    size += line.length + 1
  }
  const text = [...head, ...items, ...tail].join('\n')
  // Each chat on its own, so one blocked or wrong chat id does not stop the others.
  const results = await Promise.allSettled(
    chatIds.map(async (chatId) => {
      const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          link_preview_options: { is_disabled: true },
        }),
      })
      if (!response.ok)
        throw new Error(`Telegram ${chatId}: ${response.status} ${await response.text()}`)
    }),
  )
  const failed = results.filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  )
  if (failed.length)
    throw new AggregateError(
      failed.map((result) => result.reason),
      'Telegram',
    )
}

async function sendEmails(doc: Order, order: ReturnType<typeof describe>, payload: Payload) {
  const [{ docs: users }, settings] = await Promise.all([
    payload.find({
      collection: 'users',
      where: { receiveOrders: { equals: true } },
      depth: 0,
      pagination: false,
      select: { email: true },
    }),
    payload.findGlobal({ slug: 'shop-settings', depth: 0 }),
  ])
  // The admin's list and the users with "receive orders", each address once.
  const recipients = [
    ...new Set(
      [
        ...users.map((user) => user.email),
        ...(settings.orderEmails ?? []).map((row) => row.email),
      ].map((email) => email.trim().toLowerCase()),
    ),
  ]
  if (!recipients.length) return
  const html = [
    `<h2>${escapeHtml(order.title)}</h2>`,
    `<p>${escapeHtml(order.customer)}<br>${escapeHtml(order.delivery)}</p>`,
    `<ul>${order.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`,
    `<p><b>${escapeHtml(order.total)}</b><br>${escapeHtml(order.payment)}</p>`,
    order.comment ? `<p>${escapeHtml(order.comment)}</p>` : '',
    `<p><a href="${escapeHtml(order.link)}">Відкрити в адмінці</a></p>`,
  ].join('')
  // One email per recipient: nobody sees the others' addresses, and one bad address fails only its own.
  const results = await Promise.allSettled(
    recipients.map((to) =>
      payload.sendEmail({ to, subject: `${order.title} – ${money(doc.total)}`, html }),
    ),
  )
  const failed = results.filter(
    (result): result is PromiseRejectedResult => result.status === 'rejected',
  )
  if (failed.length)
    throw new AggregateError(
      failed.map((result) => result.reason),
      'Email',
    )
}

// Email texts are kept apart from messages/{uk,ru}.json, which go to the browser with every page.
const emailMessages = { uk: ukEmails, ru: ruEmails }

// The customer's copy of the order, in the language they ordered in. Nobody reads replies to EMAIL_FROM, so
// the email says so and gives the shop's phones.
async function sendCustomerEmail(order: Order, payload: Payload) {
  if (!order.email) return
  const locale: Locale = order.locale === 'ru' ? 'ru' : 'uk'
  const t = createTranslator({ locale, messages: emailMessages[locale], namespace: 'OrderEmail' })
  const methodId =
    typeof order.paymentMethod === 'object' ? order.paymentMethod?.id : order.paymentMethod
  // The method's name in the customer's language; the order keeps only the Ukrainian one.
  const method = methodId
    ? await payload.findByID({
        collection: 'payment-methods',
        id: methodId,
        locale,
        depth: 0,
        disableErrors: true,
      })
    : null
  const number = String(order.id)
  const home = new URL(locale === routing.defaultLocale ? '/' : `/${locale}`, siteUrl).href
  const greeting = order.firstName ? t('greeting', { name: order.firstName }) : t('greetingNoName')
  const intro = t('intro', { number, site: siteHost })
  const items = (order.items ?? []).map((item) => ({
    name: [item.title, item.variant].filter(Boolean).join(' '),
    quantity: `${item.quantity} × ${money(item.price)}`,
    sum: money(item.price * item.quantity),
  }))
  // Labelled blocks under the items; empty lines, and blocks left without any, are dropped.
  const blocks = (
    [
      [t('discount'), [order.discount ? money(order.discount) : null]],
      [t('total'), [money(order.total)]],
      [
        t('delivery'),
        [
          t('deliveryValue', {
            city: order.delivery?.city ?? '',
            warehouse: order.delivery?.warehouse ?? '',
          }),
          t('deliveryNote'),
        ],
      ],
      [t('payment'), [method?.title || order.payment, method?.note]],
      [t('comment'), [order.comment]],
    ] satisfies [string, (string | null | undefined)[]][]
  )
    .map(([label, lines]) => [label, lines.filter((line): line is string => !!line)] as const)
    .filter(([, lines]) => lines.length > 0)
  const contacts = t('contacts', { phones: phones.map((phone) => phone.display).join(', ') })

  const html = [
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222">',
    `<p>${escapeHtml(greeting)}</p>`,
    `<p>${escapeHtml(intro).replace(escapeHtml(siteHost), `<a href="${escapeHtml(home)}">${escapeHtml(siteHost)}</a>`)}</p>`,
    `<h3>${escapeHtml(t('items'))}</h3>`,
    '<table style="border-collapse:collapse">',
    ...items.map(
      (item) =>
        `<tr><td style="padding:4px 12px 4px 0">${escapeHtml(item.name)}</td>` +
        `<td style="padding:4px 12px 4px 0;white-space:nowrap">${item.quantity}</td>` +
        `<td style="padding:4px 0;white-space:nowrap;text-align:right">${item.sum}</td></tr>`,
    ),
    '</table>',
    ...blocks.map(
      ([label, lines]) =>
        `<p><b>${escapeHtml(label)}:</b> ${lines.map((line) => escapeHtml(line).replace(/\n/g, '<br>')).join('<br>')}</p>`,
    ),
    `<p>${escapeHtml(contacts)}</p>`,
    `<p style="color:#888;font-size:13px">${escapeHtml(t('automatic'))}</p>`,
    '</div>',
  ].join('')
  // The plain-text part: spam filters mark down HTML-only emails.
  const text = [
    greeting,
    `${intro}\n${home}`,
    [
      `${t('items')}:`,
      ...items.map((item) => `${item.name} – ${item.quantity} = ${item.sum}`),
    ].join('\n'),
    ...blocks.map(([label, lines]) => `${label}: ${lines.join('\n')}`),
    contacts,
    t('automatic'),
  ].join('\n\n')

  await payload.sendEmail({
    to: order.email,
    subject: t('subject', { number, site: siteHost }),
    html,
    text,
  })
}
