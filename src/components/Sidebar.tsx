
import { useRef, useState, type KeyboardEvent } from 'react'
import { Icon, type IconName } from './Icon'
import { ThemeSwitcher } from './ThemeSwitcher'
import type { ThemeChoice } from '../hooks/useTheme'
import type { PageId } from '../types'

interface NavItem {
  id: PageId
  label: string
  icon: IconName
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'planner', label: 'Planner', icon: 'calendar' },
  { id: 'reminders', label: 'Reminders', icon: 'reminders' },
  { id: 'bills', label: 'Bills', icon: 'bills' },
  { id: 'subscriptions', label: 'Subscriptions', icon: 'subscriptions' },
  { id: 'documents', label: 'Documents', icon: 'documents' },
  { id: 'warranties', label: 'Warranties', icon: 'documents' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
]

interface SidebarProps {
  theme: ThemeChoice
  onThemeChange: (theme: ThemeChoice) => void
  currentPage: PageId
  onPageChange: (page: PageId) => void
}

export function Sidebar({
  theme,
  onThemeChange,
  currentPage,
  onPageChange,
}: SidebarProps) {
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      toggleRef.current?.focus()
    }
  }

  function handleNavigation(page: PageId) {
    onPageChange(page)
    setOpen(false)
  }

  return (
    <>
      {/* Always-visible mobile menu button */}
      <button
        ref={toggleRef}
        type="button"
        className="icon-btn sidebar-toggle"
        aria-label={open ? 'Close main menu' : 'Open main menu'}
        aria-expanded={open}
        aria-controls="sidebar-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon name={open ? 'close' : 'menu'} />
      </button>

      {open && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className="sidebar"
        data-open={open}
        data-collapsed={collapsed}
        onKeyDown={handleKeyDown}
      >
        <div className="sidebar-top">
          <button
            type="button"
            className="brand"
            aria-label="LifeSync home"
            onClick={() => handleNavigation('dashboard')}
          >
            <span className="brand-mark" aria-hidden="true">
              <Icon name="logo" size={18} />
            </span>
            <span className="brand-name">LifeSync</span>
          </button>

          <button
            type="button"
            className="icon-btn sidebar-desktop-toggle"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            aria-controls="sidebar-panel"
            onClick={() => setCollapsed((value) => !value)}
          >
            <Icon name="menu" />
          </button>
        </div>

        <div id="sidebar-panel" className="sidebar-panel">
          <nav aria-label="Primary navigation">
            <p className="text-overline sidebar-section-label">
              Workspace
            </p>

            <ul className="nav-list">
              {NAV_ITEMS.map((item) => {
                const isActive = currentPage === item.id

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="nav-item"
                      data-active={isActive}
                      aria-current={isActive ? 'page' : undefined}
                      title={collapsed ? item.label : undefined}
                      onClick={() => handleNavigation(item.id)}
                    >
                      <span className="nav-item-icon" aria-hidden="true">
                        <Icon name={item.icon} />
                      </span>

                      <span className="nav-item-label">
                        {item.label}
                      </span>

                      {isActive && (
                        <span
                          className="nav-active-indicator"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="sidebar-footer">
            <div className="sidebar-appearance">
              <p className="text-overline sidebar-section-label">
                Appearance
              </p>

              <ThemeSwitcher
                theme={theme}
                onChange={onThemeChange}
              />
            </div>

            <div className="sidebar-credit">
              <span className="sidebar-credit-mark" aria-hidden="true">
                <Icon name="logo" size={14} />
              </span>

              <div>
                <p className="creator-credit">LifeSync</p>
                <p className="sidebar-credit-caption">
                  Made by Sundeep
                </p>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  )
}
