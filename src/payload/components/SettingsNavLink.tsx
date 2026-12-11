'use client'

import { GearIcon, Link, useConfig } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'

// The shop settings in the sidebar, under the groups, with a gear: Payload's own links have no icons.
export function SettingsNavLink() {
  const pathname = usePathname()
  const {
    config: {
      routes: { admin: adminRoute },
    },
  } = useConfig()
  const href = formatAdminURL({ adminRoute, path: '/globals/shop-settings' })
  const isActive = pathname === href || pathname.startsWith(`${href}/`)

  return (
    <Link
      className="nav__link"
      href={href}
      id="nav-global-shop-settings"
      prefetch={false}
      style={{ display: 'flex', alignItems: 'center', gap: 'calc(var(--base) / 4)' }}
    >
      {isActive && <div className="nav__link-indicator" />}
      <GearIcon />
      <span className="nav__link-label">Налаштування</span>
    </Link>
  )
}
