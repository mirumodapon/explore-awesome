import { IconSearch, IconX } from '@tabler/icons-react'
import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { messages, type Locale } from '../lib/i18n'
import { loadSearch, search, type SearchResult } from '../lib/search'

const DEBOUNCE_MS = 120

interface SearchProps {
  locale: Locale
}

export function Search({ locale }: SearchProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>()
  const [isUnavailable, setIsUnavailable] = useState(false)
  const text = messages[locale]
  const term = query.trim()
  const visibleResults = term === '' ? undefined : results

  const open = () => {
    if (dialog.current?.open) return
    dialog.current?.showModal()
    input.current?.select()
    loadSearch().catch(() => setIsUnavailable(true))
  }

  useEffect(() => {
    const openOnShortcut = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      open()
    }
    document.addEventListener('keydown', openOnShortcut)
    return () => document.removeEventListener('keydown', openOnShortcut)
  }, [])

  useEffect(() => {
    if (term === '') return
    let isStale = false
    const timer = setTimeout(() => {
      search(term).then(
        (found) => {
          if (!isStale) setResults(found)
        },
        () => {
          if (!isStale) setIsUnavailable(true)
        },
      )
    }, DEBOUNCE_MS)
    return () => {
      isStale = true
      clearTimeout(timer)
    }
  }, [term])

  const moveFocus = (event: ReactKeyboardEvent) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    const links = [...(list.current?.querySelectorAll('a') ?? [])]
    const current = links.findIndex((link) => link === document.activeElement)
    const next = current + (event.key === 'ArrowDown' ? 1 : -1)
    if (next < 0) input.current?.focus()
    else links[Math.min(next, links.length - 1)]?.focus()
  }

  return (
    <>
      <button type="button" className="search-button" onClick={open}>
        <IconSearch size={16} aria-hidden />
        <span>{text.search}</span>
        <kbd>Ctrl K</kbd>
      </button>
      <dialog
        ref={dialog}
        className="search-dialog"
        aria-label={text.search}
        onKeyDown={moveFocus}
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="search-panel">
          <form
            className="search-form"
            role="search"
            onSubmit={(event) => {
              event.preventDefault()
              list.current?.querySelector('a')?.click()
            }}
          >
            <input
              ref={input}
              type="text"
              value={query}
              aria-label={text.search}
              placeholder={text.search}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => setQuery(event.target.value)}
            />
            <button type="button" aria-label={text.close} onClick={() => dialog.current?.close()}>
              <IconX size={18} aria-hidden />
            </button>
          </form>
          <div role="status">
            {isUnavailable && <p>{text.searchUnavailable}</p>}
            {visibleResults?.length === 0 && <p>{text.searchEmpty}</p>}
          </div>
          {visibleResults && visibleResults.length > 0 && (
            <ul ref={list}>
              {visibleResults.map(({ url, title, subtitle, excerpt }) => (
                <li key={url}>
                  <a href={url}>
                    <strong>{title}</strong>
                    {subtitle && <span>{subtitle}</span>}
                    <small>
                      {excerpt.map((part, index) =>
                        part.isMatch ? <mark key={index}>{part.text}</mark> : part.text,
                      )}
                    </small>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </dialog>
    </>
  )
}
