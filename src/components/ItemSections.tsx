
import { formatDueLabel } from '../lib/dates'
import {
  CATEGORY_LABELS,
  CATEGORY_TONES,
  type ItemCategory,
  type LifeItem,
} from '../types'

/* ---------- Category badge ---------- */

function CategoryBadge({ category }: { category: ItemCategory }) {
  const tone = CATEGORY_TONES[category]
  const className =
    tone === 'neutral' ? 'badge' : `badge badge-${tone}`

  return (
    <span className={className}>
      {CATEGORY_LABELS[category]}
    </span>
  )
}

/* ---------- Urgency badge ---------- */

function UrgencyBadge({
  item,
  today,
}: {
  item: LifeItem
  today: string
}) {
  if (item.done) return null

  if (item.dueDate < today) {
    return (
      <span className="urgency-badge urgency-overdue">
        Overdue
      </span>
    )
  }

  if (item.dueDate === today) {
    return (
      <span className="urgency-badge urgency-today">
        Due today
      </span>
    )
  }

  return (
    <span className="urgency-badge urgency-upcoming">
      Upcoming
    </span>
  )
}

/* ---------- Shared task row ---------- */

interface ItemRowProps {
  item: LifeItem
  today: string
  idPrefix: string
  showDueDate?: boolean
  onToggle: (id: string) => void
}

function ItemRow({
  item,
  today,
  idPrefix,
  showDueDate = false,
  onToggle,
}: ItemRowProps) {
  const inputId = `${idPrefix}-${item.id}`

  return (
    <li
      className="item"
      data-done={item.done}
      data-overdue={!item.done && item.dueDate < today}
    >
      <input
        id={inputId}
        className="item-check"
        type="checkbox"
        checked={item.done}
        onChange={() => onToggle(item.id)}
        aria-label={`${item.done ? 'Mark incomplete' : 'Mark complete'}: ${item.title}`}
      />

      <div className="item-body">
        <label htmlFor={inputId} className="item-title">
          {item.title}
        </label>

        {(showDueDate || item.detail) && (
          <span className="item-meta">
            {showDueDate && (
              <time dateTime={item.dueDate}>
                {formatDueLabel(item.dueDate, today)}
              </time>
            )}

            {showDueDate && item.detail && (
              <span aria-hidden="true"> · </span>
            )}

            {item.detail && <span>{item.detail}</span>}
          </span>
        )}
      </div>

      <div className="item-badges">
        <UrgencyBadge item={item} today={today} />
        <CategoryBadge category={item.category} />
      </div>
    </li>
  )
}

/* ---------- Today's priorities ---------- */

interface PrioritiesSectionProps {
  items: LifeItem[]
  today: string
  remaining: number
  isFiltered: boolean
  onToggle: (id: string) => void
}

export function PrioritiesSection({
  items,
  today,
  remaining,
  isFiltered,
  onToggle,
}: PrioritiesSectionProps) {
  return (
    <section
      className="card panel"
      aria-labelledby="priorities-title"
    >
      <div className="panel-head">
        <div className="panel-heading">
          <h2 id="priorities-title">Today&rsquo;s priorities</h2>

          <p className="text-muted text-small">
            Your focus for today
          </p>
        </div>

        <span
          className="panel-count"
          aria-label={`${remaining} unfinished priorities`}
          aria-live="polite"
        >
          {remaining} left
        </span>
      </div>

      {items.length === 0 ? (
        <div className="empty" role="status">
          <p>
            {isFiltered
              ? 'No priorities match your search or filters.'
              : 'Nothing due today. Use Quick add to create a reminder.'}
          </p>
        </div>
      ) : (
        <ul className="item-list">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              today={today}
              idPrefix="priority"
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </section>
  )
}

/* ---------- Overdue and upcoming ---------- */

interface UpcomingSectionProps {
  items: LifeItem[]
  today: string
  isFiltered: boolean
  onToggle: (id: string) => void
}

export function UpcomingSection({
  items,
  today,
  isFiltered,
  onToggle,
}: UpcomingSectionProps) {
  return (
    <section
      className="card panel"
      aria-labelledby="upcoming-title"
    >
      <div className="panel-head">
        <div className="panel-heading">
          <h2 id="upcoming-title">Overdue &amp; upcoming</h2>

          <p className="text-muted text-small">
            Keep an eye on what&rsquo;s next
          </p>
        </div>

        <span
          className="panel-count"
          aria-label={`${items.length} overdue and upcoming items`}
        >
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="empty" role="status">
          <p>
            {isFiltered
              ? 'No upcoming items match your search or filters.'
              : 'Nothing coming up yet.'}
          </p>
        </div>
      ) : (
        <ul className="item-list">
          {items.map((item) => (
            <ItemRow
              key={item.id}
              item={item}
              today={today}
              idPrefix="upcoming"
              showDueDate
              onToggle={onToggle}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
