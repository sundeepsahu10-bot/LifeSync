
import { formatDueLabel } from '../lib/dates'
import {
  CATEGORY_LABELS,
  CATEGORY_TONES,
  type ItemCategory,
  type LifeItem,
  type PageId,
} from '../types'

interface SectionPageProps {
  page: PageId
  items: LifeItem[]
  today: string
  isFiltered: boolean
  onToggle: (id: string) => void
  onAdd: (title: string, dueDate: string, category: ItemCategory) => void
}

const PAGE_CONTENT: Record<
  Exclude<PageId, 'dashboard'>,
  { title: string; description: string }
> = {
  planner: {
    title: 'Daily Planner',
    description: 'Plan your day, organize your tasks, and stay on schedule.',
  },
  reminders: {
    title: 'Reminders',
    description: 'Keep track of tasks and things you need to remember.',
  },
  bills: {
    title: 'Bills',
    description: 'Organize upcoming payments and due dates.',
  },
  subscriptions: {
    title: 'Subscriptions',
    description: 'Keep track of recurring services and renewals.',
  },
  documents: {
    title: 'Documents',
    description: 'Keep important documents organized in one place.',
  },
  warranties: {
    title: 'Warranties',
    description: 'Track product warranties and their expiry dates.',
  },
  calendar: {
    title: 'Calendar',
    description: 'See important dates and upcoming events.',
  },
}

const PAGE_CATEGORIES: Partial<
  Record<Exclude<PageId, 'dashboard'>, ItemCategory>
> = {
  reminders: 'reminder',
  bills: 'bill',
  subscriptions: 'subscription',
  documents: 'document',
}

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

function ItemRow({
  item,
  today,
  onToggle,
}: {
  item: LifeItem
  today: string
  onToggle: (id: string) => void
}) {
  const inputId = `section-item-${item.id}`
  const isOverdue = !item.done && item.dueDate < today
  const isDueToday = !item.done && item.dueDate === today

  return (
    <li
      className="item"
      key={item.id}
      data-done={item.done}
      data-overdue={isOverdue}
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

        <span className="item-meta">
          <time dateTime={item.dueDate}>
            {formatDueLabel(item.dueDate, today)}
          </time>
          {item.detail ? ` · ${item.detail}` : ''}
        </span>
      </div>

      <div className="item-trailing">
        {isOverdue && (
          <span className="badge badge-danger">Overdue</span>
        )}

        {isDueToday && (
          <span className="badge badge-warning">Due today</span>
        )}

        <CategoryBadge category={item.category} />
      </div>
    </li>
  )
}

export function SectionPage({
  page,
  items,
  today,
  isFiltered,
  onToggle,
}: SectionPageProps) {
  if (page === 'dashboard') return null

  const content = PAGE_CONTENT[page]
  const category = PAGE_CATEGORIES[page]

  const categoryItems = category
    ? items
        .filter((item) => item.category === category)
        .sort((a, b) => {
          if (a.done !== b.done) {
            return Number(a.done) - Number(b.done)
          }

          return (
            a.dueDate.localeCompare(b.dueDate) ||
            a.title.localeCompare(b.title)
          )
        })
    : []

  const remainingCount = categoryItems.filter(
    (item) => !item.done,
  ).length

  const completedCount = categoryItems.length - remainingCount

  return (
    <section
      className="section-page"
      aria-labelledby="section-page-title"
    >
      <header className="section-page-header">
        <p className="text-overline">
          LifeSync <span aria-hidden="true">/</span> {content.title}
        </p>

        <h1 id="section-page-title">{content.title}</h1>

        <p className="section-page-description">
          {content.description}
        </p>
      </header>

      {category ? (
        <section
          className="card panel section-items-panel"
          aria-labelledby="section-items-title"
        >
          <div className="panel-head">
            <div className="panel-heading">
              <h2 id="section-items-title">
                Your {content.title.toLowerCase()}
              </h2>

              <p className="text-muted text-small">
                {remainingCount === 0
                  ? 'Everything is up to date.'
                  : `${remainingCount} ${remainingCount === 1 ? 'item' : 'items'} remaining`}
              </p>
            </div>

            <span
              className="panel-count"
              aria-label={`${categoryItems.length} total items`}
            >
              {categoryItems.length}
            </span>
          </div>

          {categoryItems.length === 0 ? (
            <div className="empty section-empty" role="status">
              <span
                className="section-empty-mark"
                aria-hidden="true"
              >
                ✓
              </span>

              <h3>
                {isFiltered ? 'No matching items' : 'Nothing here yet'}
              </h3>

              <p>
                {isFiltered
                  ? `No ${content.title.toLowerCase()} match your current search or filters.`
                  : `No ${content.title.toLowerCase().replace(/s$/, '')} yet.`}
              </p>
            </div>
          ) : (
            <>
              <ul className="item-list">
                {categoryItems.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    today={today}
                    onToggle={onToggle}
                  />
                ))}
              </ul>

              <div className="section-list-footer">
                <span className="text-muted text-small">
                  {completedCount} of {categoryItems.length} completed
                </span>

                {remainingCount === 0 && (
                  <span className="section-complete-label">
                    <span aria-hidden="true">✓</span>
                    All caught up
                  </span>
                )}
              </div>
            </>
          )}
        </section>
      ) : (
        <div className="card section-placeholder">
          <span
            className="section-placeholder-mark"
            aria-hidden="true"
          >
            <span>✦</span>
          </span>

          <h2>Coming next</h2>

          <p>
            This section is ready for its features. We will build it using
            LifeSync components and data.
          </p>
        </div>
      )}
    </section>
  )
}
