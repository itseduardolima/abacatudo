'use client'

import { ChevronDown, Search, X } from 'lucide-react'
import type { ChargeFilter } from '@/lib/utils/charge-filter'

interface Option {
  id: string
  name: string
}

function FilterSelect({
  label,
  allLabel,
  value,
  options,
  onChange,
}: {
  label: string
  allLabel: string
  value: string | null
  options: Option[]
  onChange: (id: string | null) => void
}) {
  const isActive = value !== null
  return (
    <label
      className={`relative flex h-10 min-w-0 flex-1 items-center rounded-pill pl-4 pr-9 text-sm font-semibold focus-within:ring-2 focus-within:ring-border-strong ${
        isActive ? 'bg-primary text-primary-ink' : 'bg-canvas text-text shadow-hair'
      }`}
    >
      <span className="truncate">{options.find((option) => option.id === value)?.name ?? allLabel}</span>
      <ChevronDown size={16} strokeWidth={2} className="absolute right-3.5" />
      <select
        aria-label={label}
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value || null)}
        className="absolute inset-0 cursor-pointer opacity-0"
      >
        <option value="">{allLabel}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
    </label>
  )
}

const STATUS_OPTIONS: Option[] = [
  { id: 'pending', name: 'Pendentes' },
  { id: 'received', name: 'Recebidos' },
]

export function ChargeFilters({
  filter,
  cards,
  people,
  isFiltering,
  onQueryChange,
  onCardChange,
  onPersonChange,
  onStatusChange,
  onClear,
}: {
  filter: ChargeFilter
  cards: Option[]
  people: Option[]
  isFiltering: boolean
  onQueryChange: (query: string) => void
  onCardChange: (accountId: string | null) => void
  onPersonChange: (personId: string | null) => void
  onStatusChange: (status: ChargeFilter['status']) => void
  onClear: () => void
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <label className="flex h-11 items-center gap-2 rounded-pill bg-surface px-4 focus-within:ring-2 focus-within:ring-border-strong">
        <Search size={18} strokeWidth={1.8} className="flex-shrink-0 text-muted" />
        <input
          type="text"
          inputMode="search"
          enterKeyHint="search"
          value={filter.query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Buscar descrição, pessoa ou valor"
          aria-label="Buscar"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none focus-visible:outline-none"
        />
        {filter.query && (
          <button type="button" aria-label="Limpar busca" onClick={() => onQueryChange('')}>
            <X size={16} strokeWidth={2} className="text-muted" />
          </button>
        )}
      </label>

      <div className="flex items-center gap-2">
        <FilterSelect
          label="Filtrar por status"
          allLabel="Status"
          value={filter.status}
          options={STATUS_OPTIONS}
          onChange={(status) => onStatusChange(status === 'pending' || status === 'received' ? status : null)}
        />
        {cards.length > 1 && (
          <FilterSelect
            label="Filtrar por cartão"
            allLabel="Cartões"
            value={filter.accountId}
            options={cards}
            onChange={onCardChange}
          />
        )}
        {people.length > 1 && (
          <FilterSelect
            label="Filtrar por pessoa"
            allLabel="Pessoas"
            value={filter.personId}
            options={people}
            onChange={onPersonChange}
          />
        )}
        {isFiltering && (
          <button
            type="button"
            aria-label="Limpar filtros"
            onClick={onClear}
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-surface text-ink"
          >
            <X size={16} strokeWidth={2} />
          </button>
        )}
      </div>
    </section>
  )
}
