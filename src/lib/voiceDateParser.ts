
import { toISODate } from './dates'

export interface ParsedVoiceReminder {
  title: string
  dueDate: string
  reminderTime?: string
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

const WEEKDAYS: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
}

const MONTHS: Record<string, number> = {
  january: 0,
  february: 1,
  march: 2,
  april: 3,
  may: 4,
  june: 5,
  july: 6,
  august: 7,
  september: 8,
  october: 9,
  november: 10,
  december: 11,
}

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
}

function parseDate(
  text: string,
  now: Date,
): { date: string; matchedText: string } | null {
  let match: RegExpMatchArray | null

  if (/\bday after tomorrow\b/i.test(text)) {
    return {
      date: toISODate(addDays(now, 2)),
      matchedText: text.match(/\bday after tomorrow\b/i)![0],
    }
  }

  match = text.match(/\b(today|tomorrow)\b/i)

  if (match) {
    return {
      date: toISODate(
        addDays(now, match[1].toLowerCase() === 'tomorrow' ? 1 : 0),
      ),
      matchedText: match[0],
    }
  }

  match = text.match(/\bin\s+(\d+)\s+days?\b/i)

  if (match) {
    const days = Number(match[1])

    if (days <= 3650) {
      return {
        date: toISODate(addDays(now, days)),
        matchedText: match[0],
      }
    }
  }

  match = text.match(
    /\bnext\s+(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i,
  )

  if (match) {
    const targetDay = WEEKDAYS[match[1].toLowerCase()]
    const currentDay = now.getDay()
    const difference = (targetDay - currentDay + 7) % 7 || 7

    return {
      date: toISODate(addDays(now, difference)),
      matchedText: match[0],
    }
  }

  match = text.match(
    /\b(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?\b/i,
  )

  if (match) {
    const month = MONTHS[match[1].toLowerCase()]
    const day = Number(match[2])
    const year = match[3] ? Number(match[3]) : now.getFullYear()

    const selected = new Date(year, month, day)

    if (
      selected.getFullYear() !== year ||
      selected.getMonth() !== month ||
      selected.getDate() !== day
    ) {
      return null
    }

    if (
      !match[3] &&
      selected < new Date(now.getFullYear(), now.getMonth(), now.getDate())
    ) {
      selected.setFullYear(year + 1)
    }

    return {
      date: toISODate(selected),
      matchedText: match[0],
    }
  }

  match = text.match(
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december)(?:\s+(\d{4}))?\b/i,
  )

  if (match) {
    const day = Number(match[1])
    const month = MONTHS[match[2].toLowerCase()]
    const year = match[3] ? Number(match[3]) : now.getFullYear()

    const selected = new Date(year, month, day)

    if (
      selected.getFullYear() !== year ||
      selected.getMonth() !== month ||
      selected.getDate() !== day
    ) {
      return null
    }

    if (
      !match[3] &&
      selected < new Date(now.getFullYear(), now.getMonth(), now.getDate())
    ) {
      selected.setFullYear(year + 1)
    }

    return {
      date: toISODate(selected),
      matchedText: match[0],
    }
  }

  return null
}

function parseTime(
  text: string,
): { time: string; matchedText: string } | null {
  const numberPattern =
    '(?:\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)'

  const timePattern = new RegExp(
    `\\b(?:at\\s+)?(${numberPattern})(?::(\\d{2}))?\\s*(a\\.?m\\.?|p\\.?m\\.?|in the morning|in the afternoon|in the evening|at night)\\b`,
    'i',
  )

  const match = text.match(timePattern)

  if (match) {
    const hourText = match[1].toLowerCase()
    let hour = NUMBER_WORDS[hourText] ?? Number(hourText)
    const minute = Number(match[2] ?? 0)
    const period = match[3].toLowerCase().replace(/\./g, '')

    if (hour < 1 || hour > 12 || minute > 59) {
      return null
    }

    if (
      period === 'pm' ||
      period === 'in the afternoon' ||
      period === 'in the evening' ||
      period === 'at night'
    ) {
      if (hour !== 12) hour += 12
    } else if (hour === 12) {
      hour = 0
    }

    return {
      time: formatTime(hour, minute),
      matchedText: match[0],
    }
  }

  // Unambiguous 24-hour format, such as 14:30.
  const militaryMatch = text.match(
    /\b(?:at\s+)?(1[3-9]|2[0-3]):([0-5]\d)\b/i,
  )

  if (militaryMatch) {
    return {
      time: formatTime(
        Number(militaryMatch[1]),
        Number(militaryMatch[2]),
      ),
      matchedText: militaryMatch[0],
    }
  }

  return null
}

export function parseVoiceReminder(
  transcript: string,
  now = new Date(),
): ParsedVoiceReminder {
  let title = transcript.trim()

  const parsedDate = parseDate(title, now)

  let dueDate = ''

  if (parsedDate) {
    dueDate = parsedDate.date
    title = title.replace(parsedDate.matchedText, '')
  }

  const parsedTime = parseTime(title)

  let reminderTime: string | undefined

  if (parsedTime) {
    reminderTime = parsedTime.time
    title = title.replace(parsedTime.matchedText, '')
  }

  title = title
    .replace(/\bremind me\b/gi, '')
    .replace(/\bto\b/i, '')
    .replace(/\bon\b/gi, '')
    .replace(/\bfor\b/gi, '')
    .replace(/[,.!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return {
    title,
    dueDate,
    reminderTime,
  }
}
