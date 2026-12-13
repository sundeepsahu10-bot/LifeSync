
export type ItemCategory =
  | 'reminder'
  | 'bill'
  | 'subscription'
  | 'document'
  | 'event'

// Categories used by the AI Daily Planner
export type PlannerCategory =
  | 'routine'
  | 'fitness'
  | 'study'
  | 'meal'
  | 'work'
  | 'personal'
  | 'other'

export interface LifeItem {
  id: string
  title: string
  category: ItemCategory
  dueDate: string
  done: boolean
  detail?: string
  completedAt?: string

  // Reminder time
  reminderTime?: string

  // Daily planner scheduling
  startTime?: string
  endTime?: string
  duration?: number
  plannerCategory?: PlannerCategory

  // Reminder preferences
  notificationEnabled?: boolean
  soundEnabled?: boolean
  vibrationEnabled?: boolean
  advanceReminder?: number

  // Groups activities created in the same daily plan
  planId?: string
}

export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  reminder: 'Reminder',
  bill: 'Bill',
  subscription: 'Subscription',
  document: 'Document',
  event: 'Event',
}

export type CategoryTone =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'neutral'

export const CATEGORY_TONES: Record<ItemCategory, CategoryTone> = {
  reminder: 'primary',
  bill: 'warning',
  subscription: 'secondary',
  document: 'neutral',
  event: 'success',
}

export type PageId =
  | 'dashboard'
  | 'planner'
  | 'reminders'
  | 'bills'
  | 'subscriptions'
  | 'documents'
  | 'warranties'
  | 'calendar'
