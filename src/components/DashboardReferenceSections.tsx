
import type { LifeItem, PageId } from '../types'
import { CATEGORY_LABELS } from '../types'

interface DashboardReferenceSectionsProps {
  items: LifeItem[]
  today: string
  onToggle: (id: string) => void
  onPageChange: (page: PageId) => void
}

function formatTime(time?: string): string {
  if (!time) return 'All day'

  const [hours, minutes] = time.split(':').map(Number)

  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) {
    return time
  }

  const suffix = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12

  return `${displayHour}:${String(minutes).padStart(2, '0')} ${suffix}`
}

function formatDate(date: string, today: string): string {
  if (date === today) return 'Today'

  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(year, month - 1, day)

  return value.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function getCategory(item: LifeItem): string {
  if (item.category === 'bill') return 'Bills'

  if (item.plannerCategory) {
    return item.plannerCategory.charAt(0).toUpperCase()
      + item.plannerCategory.slice(1)
  }

  return CATEGORY_LABELS[item.category]
}

export function DashboardReferenceSections({
  items,
  today,
  onToggle,
  onPageChange,
}: DashboardReferenceSectionsProps) {
  const allTodayTasks = items
    .filter((item) => item.dueDate === today)
    .sort((a, b) =>
      (a.startTime || a.reminderTime || '99:99').localeCompare(
        b.startTime || b.reminderTime || '99:99',
      ),
    )

  const todayTasks = allTodayTasks.slice(0, 6)

  const completed = allTodayTasks.filter(
    (item) => item.done,
  ).length

  const upcomingEvents = items
    .filter(
      (item) =>
        item.category === 'event' &&
        !item.done &&
        item.dueDate >= today,
    )
    .sort((a, b) => {
      const dateOrder = a.dueDate.localeCompare(b.dueDate)

      if (dateOrder !== 0) return dateOrder

      return (a.startTime || a.reminderTime || '').localeCompare(
        b.startTime || b.reminderTime || '',
      )
    })
    .slice(0, 3)

  const actions = [
    {
      title: 'Add Task',
      icon: '✓',
      style: 'quick-action-green',
      page: 'reminders' as const,
    },
    {
      title: 'Add Bill',
      icon: '₹',
      style: 'quick-action-orange',
      page: 'bills' as const,
    },
    {
      title: 'Set Reminder',
      icon: '◷',
      style: 'quick-action-purple',
      page: 'reminders' as const,
    },
    {
      title: 'Add Event',
      icon: '▦',
      style: 'quick-action-blue',
      page: 'calendar' as const,
    },
  ]

  return (
    <>
      {/* Today's Tasks */}
      <section
        className="card reference-tasks-card"
        aria-labelledby="priorities-title"
      >
        <div className="reference-section-heading">
          <div>
            <h2 id="priorities-title">Today's Tasks</h2>
            <p>Your checklist for today</p>
          </div>

          <span className="reference-task-progress">
            {completed} of {allTodayTasks.length} completed
          </span>
        </div>

        <div className="reference-task-list">
          {todayTasks.length > 0 ? (
            todayTasks.map((task) => (
              <label
                className="reference-task-row"
                key={task.id}
                data-done={task.done}
              >
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={() => onToggle(task.id)}
                  aria-label={`Mark ${task.title} as ${
                    task.done ? 'incomplete' : 'complete'
                  }`}
                />

                <span className="reference-task-copy">
                  <strong>{task.title}</strong>

                  <span
                    className={`reference-task-category category-${getCategory(task).toLowerCase()}`}
                  >
                    {getCategory(task)}
                  </span>
                </span>

                <time>
                  {formatTime(task.startTime || task.reminderTime)}
                </time>
              </label>
            ))
          ) : (
            <p className="reference-empty-state">
              No tasks scheduled for today. Enjoy the free time!
            </p>
          )}

          {allTodayTasks.length > 6 && (
            <p className="reference-empty-state">
              Showing 6 of {allTodayTasks.length} tasks.
            </p>
          )}
        </div>

        <button
          className="reference-text-link"
          type="button"
          onClick={() => onPageChange('reminders')}
        >
          View All Tasks →
        </button>
      </section>

      {/* Quick Actions */}
      <section
        className="card reference-quick-actions"
        aria-labelledby="quick-actions-title"
      >
        <div className="reference-section-heading">
          <div>
            <h2 id="quick-actions-title">Quick Actions</h2>
            <p>Shortcuts to get things done</p>
          </div>
        </div>

        <div className="reference-action-grid">
          {actions.map((action) => (
            <button
              type="button"
              className={`reference-action-tile ${action.style}`}
              key={action.title}
              onClick={() => onPageChange(action.page)}
            >
              <span aria-hidden="true">{action.icon}</span>
              <strong>{action.title}</strong>
            </button>
          ))}
        </div>
      </section>

      {/* Upcoming Events */}
      <section
        className="card reference-events-card"
        aria-labelledby="upcoming-title"
      >
        <div className="reference-section-heading">
          <div>
            <h2 id="upcoming-title">Upcoming Events</h2>
            <p>What's coming up next</p>
          </div>

          <button
            type="button"
            className="reference-text-link"
            onClick={() => onPageChange('calendar')}
          >
            See all →
          </button>
        </div>

        {upcomingEvents.length > 0 ? (
          upcomingEvents.map((event, index) => (
            <button
              type="button"
              className="reference-event-row"
              key={event.id}
              onClick={() => onPageChange('calendar')}
              aria-label={`Open calendar for ${event.title}`}
            >
              <span
                className={`reference-event-dot ${
                  index % 2 === 0
                    ? 'event-dot-purple'
                    : 'event-dot-blue'
                }`}
              />

              <span className="reference-event-copy">
                <strong>{event.title}</strong>

                <small>
                  {formatDate(event.dueDate, today)}
                  {' · '}
                  {formatTime(event.startTime || event.reminderTime)}
                </small>
              </span>

              <span className="reference-event-arrow" aria-hidden="true">
                ›
              </span>
            </button>
          ))
        ) : (
          <p className="reference-empty-state">
            No upcoming events. Your calendar is clear.
          </p>
        )}
      </section>
    </>
  )
}
