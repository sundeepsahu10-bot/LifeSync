
import type { PlannerCategory } from '../types'

const OLLAMA_URL = 'http://localhost:11434/api/chat'
const MODEL_NAME = 'gemma4:12b'

export interface PlannerActivity {
  title: string
  date: string
  startTime: string
  endTime: string
  duration?: number
  category: PlannerCategory
  detail?: string
}

export interface PlannerAIResponse {
  activities: PlannerActivity[]
  questions: string[]
  conflicts: string[]
  summary: string
}

const VALID_CATEGORIES: PlannerCategory[] = [
  'routine',
  'fitness',
  'study',
  'meal',
  'work',
  'personal',
  'other',
]

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [year, month, day] = value.split('-').map(Number)

  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function isValidTime(value: string): boolean {
  return value === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

export async function generateDailyPlan(
  userSchedule: string,
  currentDate: string,
  previousPlan?: PlannerActivity[],
  additionalInstructions?: string,
): Promise<PlannerAIResponse> {
  if (!userSchedule.trim()) {
    throw new Error('Please describe what you want to schedule.')
  }

  const systemPrompt = `
You are LifeSync, a natural-language reminder and daily scheduling assistant.

Understand informal English. Extract all activities from the user's request without losing or inventing activities.

For each activity return:
- title
- date (YYYY-MM-DD)
- startTime (24-hour HH:mm, or empty string)
- endTime (24-hour HH:mm, or empty string)
- duration (minutes, or omit)
- category: routine, fitness, study, meal, work, personal, or other
- detail

Rules:
- Today's date is ${currentDate}.
- Resolve relative dates using today's date.
- Understand 12-hour and 24-hour times.
- Calculate durations when clearly implied.
- Never invent dates, times, durations or activities.
- A simple reminder does not need a start or end time.
- Preserve every activity from the previous plan unless explicitly removed.
- Apply corrections without duplicating activities.
- Sort activities by date and start time when possible.
- Preserve activities even if they conflict.
- Detect scheduling overlaps and return them in conflicts.
- Ask only essential clarification questions.
- Do not ask for end times when a duration is sufficient.
- Never invent breaks, but always schedule breaks explicitly requested by the user as separate activities.
- When the user requests separate sessions, divide the requested work into separate activities instead of combining them.
- Respect requested session durations, time windows, and break durations as closely as possible.
- For a single reminder, return one activity unless the user explicitly requests multiple sessions.
- For multiple reminders or sessions, return all activities separately.

Return ONLY a valid JSON object.
Do not use Markdown code fences.
Do not include reasoning or commentary outside the JSON.

Required structure:
{
  "activities": [],
  "questions": [],
  "conflicts": [],
  "summary": ""
}
`

  const messages = [
    {
      role: 'system',
      content: systemPrompt,
    },
    {
      role: 'user',
      content: `
Request: ${userSchedule}

Previous plan: ${JSON.stringify(previousPlan ?? [])}

Corrections or answers: ${additionalInstructions ?? 'None'}

Return the complete updated schedule as JSON.
`,
    },
  ]

  const response = await fetch(OLLAMA_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL_NAME,
      stream: false,
      format: 'json',
      keep_alive: '10m',
      think: false,
      messages,
      options: {
        num_ctx: 4096,
        num_predict: 2048,
        temperature: 0.2,
      },
    }),
  })

  if (!response.ok) {
    throw new Error(
      `Ollama request failed: ${response.status} ${response.statusText}`,
    )
  }

  const data = await response.json()
  const content = data.message?.content

  if (typeof content !== 'string' || !content.trim()) {
    const details =
      typeof data.message?.thinking === 'string' &&
      data.message.thinking.trim()
        ? ' The model returned thinking text but no final answer.'
        : ''

    throw new Error(
      `The AI returned an empty response.${details} Try again or check the Ollama model response.`,
    )
  }

  let parsedResult: unknown

  try {
    parsedResult = JSON.parse(content)
  } catch {
    throw new Error(
      'The AI returned invalid JSON. Please try again.',
    )
  }

  if (
    typeof parsedResult !== 'object' ||
    parsedResult === null ||
    !('activities' in parsedResult) ||
    !Array.isArray(parsedResult.activities)
  ) {
    throw new Error('The AI returned an invalid schedule.')
  }

  const result = parsedResult as Record<string, unknown>
  const rawActivities = result.activities as unknown[]

  const activities: PlannerActivity[] = rawActivities.map(
    (activity: unknown) => {
      if (
        typeof activity !== 'object' ||
        activity === null ||
        !('title' in activity) ||
        !('date' in activity)
      ) {
        throw new Error('The AI returned an invalid activity.')
      }

      const item = activity as Record<string, unknown>

      const title = String(item.title).trim()
      const date = String(item.date)
      const startTime =
        typeof item.startTime === 'string' ? item.startTime : ''
      const endTime =
        typeof item.endTime === 'string' ? item.endTime : ''

      if (!title) {
        throw new Error('An activity has an empty title.')
      }

      if (!isValidDate(date)) {
        throw new Error(`Invalid activity date: ${date}`)
      }

      if (!isValidTime(startTime) || !isValidTime(endTime)) {
        throw new Error(`Invalid time for activity: ${title}`)
      }

      const category = VALID_CATEGORIES.includes(
        item.category as PlannerCategory,
      )
        ? (item.category as PlannerCategory)
        : 'other'

      return {
        title,
        date,
        startTime,
        endTime,
        duration:
          typeof item.duration === 'number' &&
          Number.isFinite(item.duration) &&
          item.duration > 0
            ? item.duration
            : undefined,
        category,
        detail:
          typeof item.detail === 'string'
            ? item.detail
            : '',
      }
    },
  )

  return {
    activities,
    questions: Array.isArray(result.questions)
      ? result.questions.filter(
          (question): question is string =>
            typeof question === 'string',
        )
      : [],
    conflicts: Array.isArray(result.conflicts)
      ? result.conflicts.filter(
          (conflict): conflict is string =>
            typeof conflict === 'string',
        )
      : [],
    summary:
      typeof result.summary === 'string'
        ? result.summary
        : 'Your schedule has been generated.',
  }
}
