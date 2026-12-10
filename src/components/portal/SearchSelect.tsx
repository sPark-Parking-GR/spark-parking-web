'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

export interface SearchSelectOption {
  value: string
  label: string
  hint?: string
  /** Extra text the search matches but the list does not show. */
  keywords?: string
}

interface Props {
  options: readonly SearchSelectOption[]
  value: string
  onChange: (value: string) => void
  noResultsLabel: string
  placeholder?: string
  disabled?: boolean
  className?: string
  id?: string
  invalid?: boolean
  describedBy?: string
  /**
   * Clear the value as soon as the text is edited, so a half-typed name is never mistaken for
   * a choice. Off, the value stays until another option is picked and the text reverts on blur.
   */
  clearOnType?: boolean
}

const normalise = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[_/]/g, ' ')
    .toLowerCase()

/** A text box that filters a list of options as you type; one option is the value. */
export function SearchSelect({
  options,
  value,
  onChange,
  noResultsLabel,
  placeholder,
  disabled,
  className,
  id,
  invalid,
  describedBy,
  clearOnType = false,
}: Props) {
  const listId = useId()
  const selected = options.find((o) => o.value === value) ?? null
  const [query, setQuery] = useState(selected?.label ?? '')
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!open) setQuery(selected?.label ?? '')
  }, [open, selected?.label])

  const filtered = useMemo(() => {
    const q = normalise(query.trim())
    if (!q || query === selected?.label) return options
    const words = q.split(/\s+/)
    return options.filter((o) => {
      const text = normalise(`${o.label} ${o.hint ?? ''} ${o.keywords ?? ''}`)
      return words.every((w) => text.includes(w))
    })
  }, [options, query, selected])

  useEffect(() => {
    if (!open) return
    const index = highlighted >= 0 ? highlighted : filtered.findIndex((o) => o.value === value)
    const item = listRef.current?.children[index]
    if (item instanceof HTMLElement) item.scrollIntoView?.({ block: 'nearest' })
  }, [open, highlighted, filtered, value])

  function select(option: SearchSelectOption) {
    onChange(option.value)
    setQuery(option.label)
    setOpen(false)
    setHighlighted(-1)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' && !open) {
      e.preventDefault()
      setOpen(true)
      return
    }
    if (!open || filtered.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setHighlighted((h) => Math.min(h + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setHighlighted((h) => Math.max(h - 1, 0))
    } else if (e.key === 'Enter') {
      if (highlighted >= 0) {
        e.preventDefault()
        const option = filtered[highlighted]
        if (option) select(option)
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div
      className="pt-combo"
      ref={containerRef}
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <input
        id={id}
        className={className ?? 'pt-input'}
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          if (clearOnType) onChange('')
          setOpen(true)
          setHighlighted(-1)
        }}
        onFocus={(e) => {
          e.currentTarget.select()
          setOpen(true)
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        aria-controls={listId}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={describedBy}
      />
      {open ? (
        <ul id={listId} ref={listRef} className="pt-combo__list" role="listbox">
          {filtered.length === 0 ? (
            <li className="pt-combo__opt pt-combo__opt--empty">{noResultsLabel}</li>
          ) : (
            filtered.map((option, i) => (
              <li
                key={option.value}
                role="option"
                aria-selected={i === highlighted || (highlighted < 0 && option.value === value)}
                className="pt-combo__opt"
                onMouseDown={(e) => {
                  e.preventDefault()
                  select(option)
                }}
                onMouseEnter={() => setHighlighted(i)}
              >
                {option.label}
                {option.hint ? <small>{option.hint}</small> : null}
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  )
}
