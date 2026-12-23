import {
  IconChevronRight,
  IconChevronsDown,
  IconChevronsUp,
  IconLanguage,
  IconMenu2,
  IconSearch,
  IconX,
} from '@tabler/icons-react'
import { useEffect, useRef, useState } from 'react'
import { saveCollapsed } from '../lib/collapsed-catalogs'
import { HTML_LANG, LOCALE_NAMES, localizedPath, messages, type Locale } from '../lib/i18n'
import { Search, type SearchHandle } from './Search'

const DESKTOP_QUERY = '(min-width: 56.0625rem)'

export interface SidebarLink {
  title: string
  path: string
}

export interface SidebarSection {
  id: string
  label: string
  links: SidebarLink[]
}

interface SidebarProps {
  siteName: string
  locale: Locale
  sections: SidebarSection[]
  currentPath: string
}

export function Sidebar({ siteName, locale, sections, currentPath }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const search = useRef<SearchHandle>(null)
  const text = messages[locale]
  const otherLocale: Locale = locale === 'en' ? 'zh-hant' : 'en'

  useEffect(() => {
    nav.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: 'nearest' })
  }, [])

  useEffect(() => {
    if (!isOpen) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    const closeOnDesktop = () => setIsOpen(false)
    const main = document.querySelector('main')
    const desktop = matchMedia(DESKTOP_QUERY)
    main?.setAttribute('inert', '')
    document.addEventListener('keydown', closeOnEscape)
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      main?.removeAttribute('inert')
      document.removeEventListener('keydown', closeOnEscape)
      desktop.removeEventListener('change', closeOnDesktop)
    }
  }, [isOpen])

  const toggleAll = (isOpen: boolean) => {
    for (const catalog of nav.current?.querySelectorAll('details') ?? []) catalog.open = isOpen
    saveCollapsed(
      sections.map(({ id }) => id),
      !isOpen,
    )
  }

  const link = ({ title, path }: SidebarLink) => (
    <a href={localizedPath(locale, path)} aria-current={path === currentPath ? 'page' : undefined}>
      {title}
    </a>
  )

  return (
    <>
      {isOpen && <div className="menu-backdrop" onClick={() => setIsOpen(false)} />}
      <aside id="site-sidebar" className={isOpen ? 'sidebar is-open' : 'sidebar'}>
        <a className="sidebar-brand" href={localizedPath(locale)}>
          {siteName}
        </a>
        <button type="button" className="search-button" onClick={() => search.current?.open()}>
          <IconSearch size={16} aria-hidden />
          <span>{text.search}</span>
          <kbd>Ctrl K</kbd>
        </button>
        {sections.length > 1 && (
          <div className="catalog-actions">
            <span>{text.resources}</span>
            <button
              type="button"
              aria-label={text.expandAll}
              title={text.expandAll}
              onClick={() => toggleAll(true)}
            >
              <IconChevronsDown size={16} aria-hidden />
            </button>
            <button
              type="button"
              aria-label={text.collapseAll}
              title={text.collapseAll}
              onClick={() => toggleAll(false)}
            >
              <IconChevronsUp size={16} aria-hidden />
            </button>
          </div>
        )}
        <nav ref={nav} aria-label={text.resources}>
          {sections.map(({ id, label, links }) => (
            <details key={id} data-catalog={id} open suppressHydrationWarning>
              <summary
                onClick={({ currentTarget }) =>
                  saveCollapsed([id], currentTarget.closest('details')?.open ?? false)
                }
              >
                <h2>{label}</h2>
                <IconChevronRight size={16} aria-hidden />
              </summary>
              <ul>
                {links.map((item) => (
                  <li key={item.path}>{link(item)}</li>
                ))}
              </ul>
            </details>
          ))}
        </nav>
        <div className="sidebar-footer">
          {link({ title: text.recommendations, path: '/users/' })}
          <a
            href={localizedPath(otherLocale, currentPath)}
            hrefLang={HTML_LANG[otherLocale]}
            lang={HTML_LANG[otherLocale]}
          >
            <IconLanguage size={16} aria-hidden />
            {LOCALE_NAMES[otherLocale]}
          </a>
        </div>
      </aside>
      <div className="mobile-bar">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="site-sidebar"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? <IconX size={20} aria-hidden /> : <IconMenu2 size={20} aria-hidden />}
          {isOpen ? text.close : text.menu}
        </button>
        <button type="button" onClick={() => search.current?.open()}>
          <IconSearch size={20} aria-hidden />
          {text.search}
        </button>
      </div>
      <Search ref={search} locale={locale} />
    </>
  )
}
