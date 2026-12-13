
import type { LifeItem } from '../types'

interface SummaryCardsProps {
  items: LifeItem[]
  today: string
}

export function SummaryCards({ items, today }: SummaryCardsProps) {
  const overdue = items.filter(
    (item) => !item.done && item.dueDate < today,
  ).length

  const dueToday = items.filter(
    (item) => !item.done && item.dueDate === today,
  ).length

  const upcoming = items.filter(
    (item) =>
      !item.done &&
      item.dueDate > today &&
      item.dueDate <= addDays(today, 7),
  ).length

  const completedToday = items.filter(
    (item) => item.done && item.completedAt === today,
  ).length

  const cards = [
    {
      label: 'Due Today',
      value: String(dueToday),
      note: 'Needs attention today',
      icon: '◷',
      tone: 'mint',
    },
    {
      label: 'Overdue Tasks',
      value: String(overdue),
      note: 'Past due date',
      icon: '!',
      tone: 'lavender',
    },
    {
      label: 'Upcoming',
      value: String(upcoming),
      note: 'Next 7 days',
      icon: '▢',
      tone: 'blue',
    },
    {
      label: 'Completed Today',
      value: String(completedToday),
      note: 'Finished today',
      icon: '✓',
      tone: 'peach',
    },
  ]

  return (
    <section
      className="reference-summary-grid"
      aria-label="LifeSync summary"
    >
      {cards.map((card) => (
        <article
          key={card.label}
          className={`reference-summary-card ${card.tone}`}
        >
          <span className="reference-summary-icon" aria-hidden="true">
            {card.icon}
          </span>

          <strong className="reference-summary-value">
            {card.value}
          </strong>

          <span className="reference-summary-label">
            {card.label}
          </span>

          <span className="reference-summary-note">
            {card.note}
          </span>
        </article>
      ))}
    </section>
  )
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + days))

  return [
    result.getUTCFullYear(),
    String(result.getUTCMonth() + 1).padStart(2, '0'),
    String(result.getUTCDate()).padStart(2, '0'),
  ].join('-')
}
