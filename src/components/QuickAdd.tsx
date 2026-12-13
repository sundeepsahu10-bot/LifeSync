import { useRef, useState, type FormEvent } from 'react'
import { CATEGORY_LABELS, type ItemCategory } from '../types'
import { Icon } from './Icon'

interface QuickAddProps {
  today: string
  defaultCategory?: ItemCategory
  onAdd: (
    title: string,
    dueDate: string,
    category: ItemCategory,
  ) => void
}

interface FormError {
  field: 'title' | 'date'
  message: string
}

const CATEGORIES: ItemCategory[] = [
  'reminder',
  'bill',
  'subscription',
  'document',
  'event',
]

export function QuickAdd({
  today,
  defaultCategory = 'reminder',
  onAdd,
}: QuickAddProps) {
  const [title, setTitle] = useState('')
  const [dueDate, setDueDate] = useState(today)
  const [category, setCategory] =
    useState<ItemCategory>(defaultCategory)
  const [error, setError] = useState<FormError | null>(null)
  const [confirmation, setConfirmation] = useState('')

  const titleRef = useRef<HTMLInputElement>(null)
  const dateRef = useRef<HTMLInputElement>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedTitle = title.trim()
    setConfirmation('')

    if (!trimmedTitle) {
      setError({
        field: 'title',
        message: 'Enter what you want to remember.',
      })
      titleRef.current?.focus()
      return
    }

    if (!dueDate || dueDate < today) {
      setError({
        field: 'date',
        message: 'Choose today or a future date.',
      })
      dateRef.current?.focus()
      return
    }

    onAdd(trimmedTitle, dueDate, category)

    setError(null)
    setTitle('')
    setDueDate(today)
    setCategory(defaultCategory)

    setConfirmation(
      `Added “${trimmedTitle}” as a ${CATEGORY_LABELS[category].toLowerCase()}.`,
    )

    titleRef.current?.focus()
  }

  function handleTitleChange(value: string) {
    setTitle(value)
    setConfirmation('')

    if (error?.field === 'title') {
      setError(null)
    }
  }

  function handleDateChange(value: string) {
    setDueDate(value)
    setConfirmation('')

    if (error?.field === 'date') {
      setError(null)
    }
  }

  function handleCategoryChange(value: string) {
    setCategory(value as ItemCategory)
    setConfirmation('')
  }

  return (
    <section
      className="card quick-add"
      aria-labelledby="quick-add-title"
    >
      <div className="quick-add-heading">
        <span className="quick-add-icon" aria-hidden="true">
          <Icon name="plus" size={20} />
        </span>

        <div>
          <h2 id="quick-add-title">Quick add</h2>
          <p className="text-muted text-small">
            Capture what matters before you forget.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="qa-title">What do you need to remember?</label>

          <input
            ref={titleRef}
            id="qa-title"
            className="input"
            type="text"
            placeholder="e.g. Renew passport"
            value={title}
            onChange={(event) =>
              handleTitleChange(event.target.value)
            }
            aria-invalid={error?.field === 'title'}
            aria-describedby={
              error?.field === 'title'
                ? 'qa-title-error'
                : undefined
            }
            autoComplete="off"
          />

          {error?.field === 'title' && (
            <p
              id="qa-title-error"
              className="form-message form-message-error"
              role="alert"
            >
              {error.message}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="qa-category">Category</label>

          <select
            id="qa-category"
            className="input"
            value={category}
            onChange={(event) =>
              handleCategoryChange(event.target.value)
            }
          >
            {CATEGORIES.map((itemCategory) => (
              <option
                key={itemCategory}
                value={itemCategory}
              >
                {CATEGORY_LABELS[itemCategory]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="qa-date">Due date</label>

          <input
            ref={dateRef}
            id="qa-date"
            className="input"
            type="date"
            min={today}
            value={dueDate}
            onChange={(event) =>
              handleDateChange(event.target.value)
            }
            aria-invalid={error?.field === 'date'}
            aria-describedby={
              error?.field === 'date'
                ? 'qa-date-error'
                : undefined
            }
          />

          {error?.field === 'date' && (
            <p
              id="qa-date-error"
              className="form-message form-message-error"
              role="alert"
            >
              {error.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="btn btn-primary quick-add-submit"
        >
          <Icon name="plus" size={18} />
          Add item
        </button>

        <p
          className="form-message form-message-success"
          role="status"
          hidden={!confirmation}
        >
          {confirmation}
        </p>
      </form>

      <div className="quick-add-note">
        <span aria-hidden="true">✓</span>
        <p className="text-muted text-small">
          Saved in this browser. Notifications are not available yet.
        </p>
      </div>
    </section>
  )
}