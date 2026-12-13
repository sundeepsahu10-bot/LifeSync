
import type { ThemeChoice } from '../hooks/useTheme'

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

interface ThemeSwitcherProps {
  theme: ThemeChoice
  onChange: (theme: ThemeChoice) => void
}

export function ThemeSwitcher({
  theme,
  onChange,
}: ThemeSwitcherProps) {
  return (
    <div
      className="segmented theme-switcher"
      role="group"
      aria-label="Color theme"
    >
      {OPTIONS.map(({ value, label }) => {
        const isActive = theme === value

        return (
          <button
            key={value}
            type="button"
            className="theme-option"
            data-active={isActive}
            aria-pressed={isActive}
            onClick={() => onChange(value)}
          >
            <span className="theme-option-label">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
