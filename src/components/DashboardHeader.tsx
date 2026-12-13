
import { useState } from 'react'
import { Icon } from './Icon'
import { formatLongDate, getGreeting } from '../lib/dates'

interface DashboardHeaderProps {
  now: Date
  query: string
  onQueryChange: (query: string) => void
}

export function DashboardHeader({
  now,
  query,
  onQueryChange,
}: DashboardHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <header className="dash-header reference-header">
      {/* Top bar */}
      <div className="reference-header-top">
        <p className="reference-date">
          <Icon name="calendar" size={15} />
          {formatLongDate(now)}
        </p>

        <div className="reference-header-actions">
          <div className="reference-status-pill">
            <span aria-hidden="true">⭐</span>
            <span>Your day, your pace. Make today count!</span>
          </div>

          <button
            type="button"
            className="reference-theme-icon"
            aria-label="Theme is controlled from the sidebar"
            title="Change appearance using the sidebar"
          >
            ☀️
          </button>

          <div
            className="reference-profile-avatar"
            role="img"
            aria-label="LifeSync profile"
          >
            S
          </div>

          <button
            type="button"
            className="reference-search-toggle"
            aria-label={searchOpen ? 'Close search' : 'Open search'}
            aria-expanded={searchOpen}
            aria-controls="reference-search"
            onClick={() => setSearchOpen((value) => !value)}
          >
            <Icon name="search" size={17} />
          </button>
        </div>
      </div>

      {/* Greeting and landscape */}
      <div className="reference-hero">
        <div className="reference-greeting">
          <h1>{getGreeting(now)}, Sundeep! 👋</h1>
          <p>Let’s make today productive and stress-free.</p>
        </div>

        <div className="reference-landscape" aria-hidden="true">
          <svg viewBox="0 0 620 190" role="presentation">
            <defs>
              <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#e7f7ff" />
                <stop offset="100%" stopColor="#fff9e9" />
              </linearGradient>

              <linearGradient id="mountain" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a8dce8" />
                <stop offset="100%" stopColor="#70b9c4" />
              </linearGradient>
            </defs>

            <circle cx="490" cy="48" r="34" fill="#ffd66b" />

            <path
              d="M0 125 L90 70 L145 105 L235 35 L320 110 L390 65 L475 120 L550 80 L620 130 V190 H0Z"
              fill="url(#mountain)"
            />

            <path
              d="M0 145 L100 105 L170 135 L275 75 L360 135 L455 95 L540 145 L620 110 V190 H0Z"
              fill="#91cfae"
            />

            <path
              d="M0 155 Q80 115 160 150 T320 145 T480 140 T620 145 V190 H0Z"
              fill="#56b98b"
            />

            <path
              d="M0 172 Q110 140 220 170 T440 165 T620 160 V190 H0Z"
              fill="#259b78"
            />

            <g fill="#268d69">
              <path d="M65 150 l18 -42 l18 42z" />
              <path d="M100 158 l20 -48 l20 48z" />
              <path d="M430 152 l22 -50 l22 50z" />
              <path d="M520 155 l24 -55 l24 55z" />
              <path d="M565 160 l20 -45 l20 45z" />
            </g>

            <g fill="#fff" opacity=".75">
              <ellipse cx="115" cy="44" rx="35" ry="10" />
              <ellipse cx="138" cy="38" rx="22" ry="12" />
              <ellipse cx="320" cy="25" rx="32" ry="9" />
              <ellipse cx="340" cy="20" rx="19" ry="12" />
            </g>
          </svg>
        </div>
      </div>

      {/* Search */}
      {searchOpen && (
        <div
          className="reference-search-popover"
          id="reference-search"
          role="search"
        >
          <label htmlFor="dash-search">Search LifeSync</label>

          <input
            id="dash-search"
            type="search"
            placeholder="Search tasks, bills and reminders..."
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            autoFocus
          />

          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
            >
              Clear
            </button>
          )}
        </div>
      )}
    </header>
  )
}
