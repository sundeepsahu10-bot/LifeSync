
import { addDays, toISODate } from '../lib/dates'
import type { LifeItem } from '../types'

/** Realistic sample data for the LifeSync dashboard. */
export function createSampleItems(today: Date): LifeItem[] {
  const day = (offset: number) => toISODate(addDays(today, offset))

  return [
    // Today's tasks
    {
      id: 'sample-1',
      title: 'Review project proposal',
      category: 'reminder',
      plannerCategory: 'work',
      dueDate: day(0),
      startTime: '09:00',
      endTime: '09:45',
      done: true,
      completedAt: day(0),
    },
    {
      id: 'sample-2',
      title: 'Go for a morning walk',
      category: 'reminder',
      plannerCategory: 'fitness',
      dueDate: day(0),
      startTime: '10:00',
      endTime: '10:30',
      done: true,
      completedAt: day(0),
    },
    {
      id: 'sample-3',
      title: 'Pay electricity bill',
      category: 'bill',
      dueDate: day(0),
      startTime: '14:00',
      endTime: '14:15',
      done: true,
      completedAt: day(0),
      detail: 'Electricity payment',
    },
    {
      id: 'sample-4',
      title: 'Read 20 pages',
      category: 'reminder',
      plannerCategory: 'study',
      dueDate: day(0),
      startTime: '18:00',
      endTime: '18:30',
      done: false,
    },
    {
      id: 'sample-5',
      title: 'Plan next week',
      category: 'reminder',
      plannerCategory: 'personal',
      dueDate: day(0),
      startTime: '20:00',
      endTime: '20:30',
      done: false,
    },
    {
      id: 'sample-6',
      title: 'Update resume',
      category: 'reminder',
      plannerCategory: 'work',
      dueDate: day(0),
      startTime: '21:00',
      endTime: '21:45',
      done: false,
    },

    // Upcoming events
    {
      id: 'sample-7',
      title: 'Family birthday dinner',
      category: 'event',
      dueDate: day(2),
      startTime: '19:00',
      endTime: '21:00',
      done: false,
      detail: 'Birthday celebration with family',
    },
    {
      id: 'sample-8',
      title: 'Vaccination appointment',
      category: 'event',
      dueDate: day(9),
      startTime: '10:30',
      endTime: '11:00',
      done: false,
      detail: 'Scheduled appointment',
    },
  ]
}
