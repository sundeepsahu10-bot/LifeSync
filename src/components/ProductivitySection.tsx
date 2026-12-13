
import { useMemo, useState } from 'react'
import type { LifeItem } from '../types'

interface ProductivitySectionProps {
  items: LifeItem[]
  today: string
}

type Period = 7 | 30 | 90

interface ChartPoint {
  date: string
  label: string
  value: number | null
  x: number
  y: number
}

const DAILY_GOAL = 75
const CHART_WIDTH = 300
const CHART_TOP = 20
const CHART_BOTTOM = 108

function shiftDate(date: string, amount: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + amount))

  return [
    result.getUTCFullYear(),
    String(result.getUTCMonth() + 1).padStart(2, '0'),
    String(result.getUTCDate()).padStart(2, '0'),
  ].join('-')
}

function getDateLabel(date: string, period: Period): string {
  const value = new Date(`${date}T12:00:00`)

  if (period === 7) {
    return value.toLocaleDateString('en-US', {
      weekday: 'short',
    })
  }

  return value.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  })
}

/* Create a smooth curved line through the data points. */
function buildCurve(points: ChartPoint[]): string {
  if (points.length === 0) return ''

  return points.reduce((path, point, index) => {
    if (index === 0) {
      return `M ${point.x} ${point.y}`
    }

    const previous = points[index - 1]
    const middle = (previous.x + point.x) / 2

    return `${path} C ${middle} ${previous.y}, ${middle} ${point.y}, ${point.x} ${point.y}`
  }, '')
}

export function ProductivitySection({
  items,
  today,
}: ProductivitySectionProps) {
  const [period, setPeriod] = useState<Period>(7)

  const todayItems = items.filter(
    (item) => item.dueDate === today,
  )

  const completedToday = todayItems.filter(
    (item) => item.done,
  ).length

  const todayProgress = todayItems.length
    ? Math.round((completedToday / todayItems.length) * 100)
    : 0

  const goalProgress = Math.min(
    100,
    Math.round((todayProgress / DAILY_GOAL) * 100),
  )

  /* Seven evenly spaced, non-overlapping date buckets. */
  const points = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const startOffset = Math.floor((index * period) / 7)
      const endOffset = Math.floor(((index + 1) * period) / 7) - 1

      const bucketStart = shiftDate(
        today,
        -(period - 1) + startOffset,
      )

      const bucketEnd = shiftDate(
        today,
        -(period - 1) + endOffset,
      )

      const bucketItems = items.filter(
        (item) =>
          item.dueDate >= bucketStart &&
          item.dueDate <= bucketEnd,
      )

      const completed = bucketItems.filter(
        (item) => item.done,
      ).length

      const value = bucketItems.length > 0
        ? Math.round((completed / bucketItems.length) * 100)
        : null

      const middleOffset = Math.floor(
        (startOffset + endOffset) / 2,
      )

      const labelDate = shiftDate(
        today,
        -(period - 1) + middleOffset,
      )

      return {
        date: labelDate,
        label: getDateLabel(labelDate, period),
        value,
        x: 10 + index * (280 / 6),
        y: value === null
          ? CHART_BOTTOM
          : CHART_BOTTOM -
            (value / 100) * (CHART_BOTTOM - CHART_TOP),
      }
    })
  }, [items, today, period])

  /* Keep separate curve segments where buckets have no data. */
  const segments: ChartPoint[][] = []
  let currentSegment: ChartPoint[] = []

  points.forEach((point) => {
    if (point.value === null) {
      if (currentSegment.length > 0) {
        segments.push(currentSegment)
        currentSegment = []
      }
      return
    }

    currentSegment.push(point)
  })

  if (currentSegment.length > 0) {
    segments.push(currentSegment)
  }

  const hasHistory = points.some(
    (point) => point.value !== null,
  )

  const lastDataPoint = [...points]
    .reverse()
    .find((point) => point.value !== null)

  const tooltipX = lastDataPoint
    ? Math.max(0, Math.min(CHART_WIDTH - 44, lastDataPoint.x - 22))
    : 0

  const tooltipY = lastDataPoint
    ? Math.max(0, lastDataPoint.y - 31)
    : 0

  return (
    <section
      className="reference-panel reference-productivity"
      aria-label="Productivity overview"
    >
      <div className="reference-panel-heading">
        <h2>
          <span className="reference-chart-icon">▥</span>
          Your Productivity
        </h2>

        <div className="reference-periods" aria-label="Chart period">
          {([7, 30, 90] as const).map((value) => (
            <button
              type="button"
              key={value}
              className={period === value ? 'active' : ''}
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {value}D
            </button>
          ))}
        </div>
      </div>

      <div className="reference-productivity-content">
        <div className="reference-chart-area">
          <div className="reference-chart-y-labels">
            <span>100%</span>
            <span>75%</span>
            <span>50%</span>
            <span>25%</span>
            <span>0%</span>
          </div>

          <svg
            className="reference-chart-svg"
            viewBox={`0 0 ${CHART_WIDTH} 120`}
            preserveAspectRatio="none"
            width="100%"
            height="120"
            role="img"
            aria-label={`Completion percentage over the last ${period} days`}
          >
            <defs>
              <linearGradient
                id="productivity-fill"
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#36c6a1"
                  stopOpacity=".35"
                />
                <stop
                  offset="100%"
                  stopColor="#36c6a1"
                  stopOpacity=".02"
                />
              </linearGradient>
            </defs>

            {[20, 42, 64, 86, 108].map((y) => (
              <line
                key={y}
                x1="0"
                y1={y}
                x2={CHART_WIDTH}
                y2={y}
                className="reference-chart-gridline"
              />
            ))}

            {segments.map((segment, index) => {
              const curve = buildCurve(segment)

              const area = segment.length > 1
                ? `${curve} L ${segment[segment.length - 1].x} 112 L ${segment[0].x} 112 Z`
                : ''

              return (
                <g key={`segment-${index}`}>
                  {area && (
                    <path
                      d={area}
                      fill="url(#productivity-fill)"
                    />
                  )}

                  {segment.length > 1 && (
                    <path
                      d={curve}
                      className="reference-chart-line"
                    />
                  )}

                  {segment.map((point) => (
                    <circle
                      key={point.date}
                      cx={point.x}
                      cy={point.y}
                      r="4"
                      className="reference-chart-marker"
                    />
                  ))}
                </g>
              )
            })}

            {lastDataPoint && (
              <g>
                <rect
                  x={tooltipX}
                  y={tooltipY}
                  width="44"
                  height="23"
                  rx="11"
                  fill="#087f70"
                />

                <text
                  x={tooltipX + 22}
                  y={tooltipY + 15}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="700"
                >
                  {lastDataPoint.value}%
                </text>
              </g>
            )}
          </svg>

          <div className="reference-chart-x-labels">
            {points.map((point, index) => (
              <span key={`${point.date}-${index}`}>
                {point.label}
              </span>
            ))}
          </div>

          {!hasHistory && (
            <p className="reference-chart-empty">
              Complete some tasks to see your productivity trend.
            </p>
          )}
        </div>

        <aside
          className="reference-daily-goal"
          aria-label="Daily goal progress"
        >
          <h3>
            <span>◎</span>
            Daily Goal
          </h3>

          <strong>{DAILY_GOAL}%</strong>

          <div
            className="reference-goal-progress"
            role="progressbar"
            aria-label="Progress toward daily goal"
            aria-valuenow={goalProgress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${goalProgress}%` }} />
          </div>

          <p>
            {todayProgress >= DAILY_GOAL
              ? 'Great progress! 🎉'
              : todayItems.length === 0
                ? 'No tasks scheduled today'
                : `${todayProgress}% completed today`}
          </p>
        </aside>
      </div>
    </section>
  )
}
