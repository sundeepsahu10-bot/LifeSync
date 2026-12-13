
import { useEffect, useRef, useState } from 'react'
import './App.css'

import { VoiceReminder } from './components/VoiceReminder'
import { DashboardHeader } from './components/DashboardHeader'
import { DashboardReferenceSections } from './components/DashboardReferenceSections'
import { SectionPage } from './components/SectionPage'
import { Sidebar } from './components/Sidebar'
import { SummaryCards } from './components/SummaryCards'
import { ProductivitySection } from './components/ProductivitySection'
import { CalendarView } from './components/CalendarView'

import { createSampleItems } from './data/sampleItems'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useTheme } from './hooks/useTheme'
import { toISODate } from './lib/dates'
import { showBrowserNotification } from './lib/notifications'

import {
  CATEGORY_LABELS,
  type ItemCategory,
  type LifeItem,
  type PageId,
} from './types'

import type { PlannerActivity } from './lib/plannerAI'

function App() {
  const { theme, setTheme } = useTheme()

  const [currentPage, setCurrentPage] =
    useState<PageId>('dashboard')

  const [now] = useState(() => new Date())
  const today = toISODate(now)

  const [items, setItems] = useLocalStorage<LifeItem[]>(
    'lifeos-items',
    createSampleItems(now),
  )

  const [query, setQuery] = useState('')

  // Schedule notifications for unfinished reminders.
  useEffect(() => {
    if (
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return
    }

    const storageKey = 'lifesync-notified-reminders'
    const timers: number[] = []

    function getNotifiedIds(): string[] {
      try {
        const saved = localStorage.getItem(storageKey)
        return saved ? JSON.parse(saved) as string[] : []
      } catch {
        return []
      }
    }

    function checkDueReminders() {
      const notifiedIds = getNotifiedIds()

      const activeReminderIds = new Set(
        items
          .filter(
            (item) =>
              !item.done &&
              item.category === 'reminder' &&
              item.reminderTime,
          )
          .map((item) => item.id),
      )

      const cleanedIds = notifiedIds.filter((id) =>
        activeReminderIds.has(id),
      )

      if (cleanedIds.length !== notifiedIds.length) {
        localStorage.setItem(
          storageKey,
          JSON.stringify(cleanedIds),
        )
      }

      const updatedIds = [...cleanedIds]
      let storageChanged = false

      items.forEach((item) => {
        if (
          item.done ||
          item.category !== 'reminder' ||
          !item.reminderTime ||
          updatedIds.includes(item.id)
        ) {
          return
        }

        const scheduledAt = new Date(
          `${item.dueDate}T${item.reminderTime}:00`,
        ).getTime()

        if (
          !Number.isFinite(scheduledAt) ||
          scheduledAt > Date.now()
        ) {
          return
        }

        updatedIds.push(item.id)
        storageChanged = true

        showBrowserNotification(
          'LifeSync Reminder',
          item.title,
        )
      })

      if (storageChanged) {
        localStorage.setItem(
          storageKey,
          JSON.stringify(updatedIds),
        )
      }
    }

    checkDueReminders()

    items.forEach((item) => {
      if (
        item.done ||
        item.category !== 'reminder' ||
        !item.reminderTime ||
        getNotifiedIds().includes(item.id)
      ) {
        return
      }

      const scheduledAt = new Date(
        `${item.dueDate}T${item.reminderTime}:00`,
      ).getTime()

      if (
        !Number.isFinite(scheduledAt) ||
        scheduledAt <= Date.now()
      ) {
        return
      }

      const timer = window.setTimeout(
        checkDueReminders,
        Math.min(
          scheduledAt - Date.now(),
          2_147_000_000,
        ),
      )

      timers.push(timer)
    })

    function handleVisibilityChange() {
      if (document.visibilityState === 'visible') {
        checkDueReminders()
      }
    }

    document.addEventListener(
      'visibilitychange',
      handleVisibilityChange,
    )

    return () => {
      timers.forEach((timer) => {
        window.clearTimeout(timer)
      })

      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      )
    }
  }, [items])

  // Generate unique IDs for newly added items.
  const nextId = useRef(
    items.reduce((maxId, item) => {
      const match = /^user-(\d+)$/.exec(item.id)

      return match
        ? Math.max(maxId, Number(match[1]))
        : maxId
    }, 0),
  )

  const normalizedQuery = query.trim().toLowerCase()
  const isSearchActive = normalizedQuery.length > 0

  // Search titles, details, and category names.
  function matchesQuery(item: LifeItem) {
    if (!isSearchActive) return true

    return [
      item.title,
      item.detail ?? '',
      CATEGORY_LABELS[item.category],
    ].some((text) =>
      text.toLowerCase().includes(normalizedQuery),
    )
  }

  // Toggle completion status.
  function handleToggle(id: string) {
    const completedDate = toISODate(new Date())

    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) return item

        const done = !item.done

        return {
          ...item,
          done,
          completedAt: done
            ? completedDate
            : undefined,
        }
      }),
    )
  }

  // Add a single item or reminder.
  function handleAdd(
    title: string,
    dueDate: string,
    category: ItemCategory,
    reminderTime?: string,
  ) {
    nextId.current += 1

    const newItem: LifeItem = {
      id: `user-${nextId.current}`,
      title: title.trim(),
      category,
      dueDate,
      done: false,
      ...(reminderTime ? { reminderTime } : {}),
    }

    setItems((current) => [
      ...current,
      newItem,
    ])
  }

  // Save an entire AI-generated daily plan.
  function handleAddPlan(activities: PlannerActivity[]) {
    if (activities.length === 0) return

    const planId = `plan-${Date.now()}`

    const newItems: LifeItem[] = activities.map(
      (activity) => {
        nextId.current += 1

        return {
          id: `user-${nextId.current}`,
          title: activity.title.trim(),
          category: 'reminder',
          dueDate: activity.date,
          done: false,
          detail: activity.detail || undefined,
          reminderTime: activity.startTime || undefined,
          startTime: activity.startTime || undefined,
          endTime: activity.endTime || undefined,
          duration: activity.duration,
          plannerCategory: activity.category,
          planId,
        }
      },
    )

    setItems((current) => [
      ...current,
      ...newItems,
    ])
  }

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main-content"
      >
        Skip to main content
      </a>

      <Sidebar
        theme={theme}
        onThemeChange={setTheme}
        currentPage={currentPage}
        onPageChange={setCurrentPage}
      />

      <div className="app-main">
        <div className="app-content">
          <DashboardHeader
            now={now}
            query={query}
            onQueryChange={setQuery}
          />

          <main
            id="main-content"
            className="dashboard"
          >
            {currentPage === 'dashboard' ? (
              <>
                <SummaryCards
                  items={items}
                  today={today}
                />

                <div className="dashboard-layout dashboard-reference-grid">
                  <ProductivitySection
                    items={items}
                    today={today}
                  />

                  <DashboardReferenceSections
                    items={items.filter(matchesQuery)}
                    today={today}
                    onToggle={handleToggle}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </>
            ) : currentPage === 'planner' ? (
              <div className="planner-page">
                <VoiceReminder
                  onAdd={handleAdd}
                  onAddPlan={handleAddPlan}
                />
              </div>
            ) : currentPage === 'calendar' ? (
              <CalendarView
                items={items.filter(matchesQuery)}
                today={today}
                onToggle={handleToggle}
              />
            ) : (
              <SectionPage
                page={currentPage}
                items={items.filter(matchesQuery)}
                today={today}
                isFiltered={isSearchActive}
                onToggle={handleToggle}
                onAdd={handleAdd}
              />
            )}
          </main>

          <footer className="site-footer">
            <p>Made by Sundeep</p>
          </footer>
        </div>
      </div>
    </div>
  )
}

export default App
