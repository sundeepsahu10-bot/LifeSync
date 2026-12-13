
import { useMemo, useState } from 'react'
import type { LifeItem } from '../types'

interface CalendarViewProps {
  items: LifeItem[]
  today: string
  onToggle: (id: string) => void
}

function getDateString(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function getMonday(date: Date): Date {
  const result = new Date(date)
  const day = result.getDay()
  const difference = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + difference)
  result.setHours(12, 0, 0, 0)

  return result
}

export function CalendarView({
  items,
  today,
  onToggle,
}: CalendarViewProps) {
  const [selectedDate, setSelectedDate] = useState(today)

  const selectedDateObject = new Date(`${selectedDate}T12:00:00`)
  const weekStart = getMonday(selectedDateObject)

  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(weekStart)
      date.setDate(weekStart.getDate() + index)

      return date
    })
  }, [weekStart])

  const weekEnd = weekDays[6]

  const weekRange = `${weekStart.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })} – ${weekEnd.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`

  const selectedItems = items
    .filter((item) => item.dueDate === selectedDate)
    .sort((a, b) => {
      const timeA = a.startTime || a.reminderTime || '99:99'
      const timeB = b.startTime || b.reminderTime || '99:99'

      return timeA.localeCompare(timeB)
    })

  const completedCount = selectedItems.filter((item) => item.done).length

  const timedItems = selectedItems.filter(
    (item) => item.startTime || item.reminderTime,
  )

  const unscheduledItems = selectedItems.filter(
    (item) => !item.startTime && !item.reminderTime,
  )

  function moveWeek(direction: number) {
    const date = new Date(selectedDateObject)
    date.setDate(date.getDate() + direction * 7)

    setSelectedDate(getDateString(date))
  }

  function goToToday() {
    setSelectedDate(today)
  }

  return (
    <section className="calendar-view">
      <header className="calendar-header">
        <div>
          <p className="text-overline">LifeSync / Calendar</p>
          <h1>Calendar</h1>
          <p className="section-page-description">
            View and manage your weekly schedule.
          </p>
        </div>

        <button
          type="button"
          className="calendar-today-button"
          onClick={goToToday}
        >
          Today
        </button>
      </header>

      <section className="calendar-week-panel">
        <div className="calendar-navigation">
          <div className="calendar-range">
            <h2>{weekRange}</h2>
            <p className="text-muted text-small">
              Select a day to view your schedule
            </p>
          </div>

          <div className="calendar-nav-controls">
            <button
              type="button"
              onClick={() => moveWeek(-1)}
              aria-label="Previous week"
              className="calendar-nav-button"
            >
              ←
            </button>

            <button
              type="button"
              onClick={() => moveWeek(1)}
              aria-label="Next week"
              className="calendar-nav-button"
            >
              →
            </button>
          </div>
        </div>

        <div className="calendar-week">
          {weekDays.map((date) => {
            const dateString = getDateString(date)
            const isSelected = dateString === selectedDate
            const isToday = dateString === today

            const dayItems = items.filter(
              (item) => item.dueDate === dateString,
            )

            const dayCompleted = dayItems.filter(
              (item) => item.done,
            ).length

            return (
              <button
                key={dateString}
                type="button"
                className="calendar-day"
                data-selected={isSelected}
                data-today={isToday}
                onClick={() => setSelectedDate(dateString)}
                aria-pressed={isSelected}
                aria-label={`${date.toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}, ${dayItems.length} items`}
              >
                <span className="calendar-day-name">
                  {date.toLocaleDateString('en-IN', {
                    weekday: 'short',
                  })}
                </span>

                <strong className="calendar-day-number">
                  {date.getDate()}
                </strong>

                <span className="calendar-day-count">
                  {dayItems.length > 0
                    ? `${dayItems.length} ${
                        dayItems.length === 1 ? 'item' : 'items'
                      }`
                    : '—'}
                </span>

                {dayItems.length > 0 && (
                  <span className="calendar-day-progress">
                    {dayCompleted}/{dayItems.length} done
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <section className="card calendar-schedule">
        <div className="calendar-schedule-header">
          <div className="panel-head">
            <div>
              <p className="text-overline">Daily Schedule</p>

              <h2>
                {selectedDateObject.toLocaleDateString('en-IN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </h2>

              <p className="text-muted text-small">
                {selectedItems.length} scheduled items
                {selectedItems.length > 0
                  ? ` · ${completedCount} completed`
                  : ''}
              </p>
            </div>
          </div>

          {selectedItems.length > 0 && (
            <div className="calendar-completion">
              <span>
                {completedCount}/{selectedItems.length}
              </span>
              <span className="text-muted text-small">
                completed
              </span>
            </div>
          )}
        </div>

        {selectedItems.length === 0 ? (
          <div className="empty calendar-empty">
            <div className="calendar-empty-icon">📅</div>
            <h3>No activities for this day</h3>
            <p>Your schedule is clear. Enjoy some free time!</p>
          </div>
        ) : (
          <>
            {timedItems.length > 0 && (
              <div className="calendar-timeline">
                {timedItems.map((item, index) => (
                  <div
                    key={item.id}
                    className="calendar-timeline-entry"
                    data-done={item.done}
                    data-category={
                      item.plannerCategory || item.category
                    }
                  >
                    <div className="calendar-timeline-rail">
                      <span className="calendar-timeline-time">
                        {item.startTime || item.reminderTime}
                      </span>

                      <span className="calendar-timeline-dot" />

                      {index !== timedItems.length - 1 && (
                        <span className="calendar-timeline-line" />
                      )}
                    </div>

                    <article className="calendar-timeline-card">
                      <div className="calendar-timeline-card-top">
                        <div className="calendar-timeline-title-row">
                          <input
                            type="checkbox"
                            className="item-check"
                            checked={item.done}
                            onChange={() => onToggle(item.id)}
                            aria-label={`Mark ${item.title} ${
                              item.done ? 'incomplete' : 'complete'
                            }`}
                          />

                          <strong className="item-title">
                            {item.title}
                          </strong>
                        </div>

                        {item.duration && (
                          <span className="calendar-duration">
                            {item.duration} min
                          </span>
                        )}
                      </div>

                      <div className="calendar-timeline-time-range">
                        <span className="calendar-time-icon">◷</span>
                        {item.startTime || item.reminderTime || 'No time'}
                        {item.endTime ? ` – ${item.endTime}` : ''}
                      </div>

                      {item.detail && (
                        <p className="calendar-timeline-detail">
                          {item.detail}
                        </p>
                      )}

                      <div className="calendar-item-tags">
                        <span className="badge badge-secondary calendar-category">
                          {item.plannerCategory || item.category}
                        </span>
                      </div>
                    </article>
                  </div>
                ))}
              </div>
            )}

            {unscheduledItems.length > 0 && (
              <div className="calendar-unscheduled">
                <div className="calendar-unscheduled-heading">
                  <div>
                    <p className="text-overline">No time assigned</p>
                    <h3>Unscheduled activities</h3>
                  </div>

                  <span className="calendar-unscheduled-count">
                    {unscheduledItems.length}
                  </span>
                </div>

                <ul className="item-list">
                  {unscheduledItems.map((item) => (
                    <li
                      key={item.id}
                      className="item calendar-item"
                      data-done={item.done}
                      data-category={
                        item.plannerCategory || item.category
                      }
                    >
                      <input
                        type="checkbox"
                        className="item-check"
                        checked={item.done}
                        onChange={() => onToggle(item.id)}
                        aria-label={`Mark ${item.title} ${
                          item.done ? 'incomplete' : 'complete'
                        }`}
                      />

                      <div className="item-body calendar-item-body">
                        <strong className="item-title">
                          {item.title}
                        </strong>

                        {item.detail && (
                          <span className="item-meta">
                            {item.detail}
                          </span>
                        )}

                        <div className="calendar-item-tags">
                          <span className="badge badge-secondary calendar-category">
                            {item.plannerCategory || item.category}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>
    </section>
  )
}
