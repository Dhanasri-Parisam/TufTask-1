import { notesStorageKey, planStorageKey, rangeStorageKey, taskCatalog } from '../constants/calendar'

export function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

export function getMonthKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}`
}

export function createEmptyPlanRecord() {
  return {
    tasks: {},
  }
}

export function createEmptyRangeRecord() {
  return {
    tasks: {},
  }
}

export function clonePlanTasks(tasks = {}) {
  return Object.entries(tasks).reduce((nextTasks, [taskName, taskConfig]) => {
    nextTasks[taskName] = {
      time: taskConfig?.time ?? '',
      completed: Boolean(taskConfig?.completed),
    }
    return nextTasks
  }, {})
}

export function clonePlanRecord(planRecord = createEmptyPlanRecord()) {
  return {
    tasks: clonePlanTasks(planRecord.tasks),
  }
}

export function cloneRangeTasks(tasks = {}) {
  return Object.entries(tasks).reduce((nextTasks, [taskName, taskConfig]) => {
    nextTasks[taskName] = {
      start: taskConfig?.start ?? '',
      end: taskConfig?.end ?? '',
    }
    return nextTasks
  }, {})
}

export function cloneRangeRecord(rangeRecord = createEmptyRangeRecord()) {
  return {
    tasks: cloneRangeTasks(rangeRecord.tasks),
  }
}

export function isValidTimeValue(timeValue) {
  if (typeof timeValue !== 'string' || !/^\d{2}:\d{2}$/.test(timeValue)) {
    return false
  }

  const [hours, minutes] = timeValue.split(':').map(Number)
  return hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59
}

function normalizePlanTask(taskValue) {
  if (typeof taskValue === 'number') {
    return { time: '', completed: false }
  }

  if (typeof taskValue === 'string') {
    return { time: isValidTimeValue(taskValue) ? taskValue : '', completed: false }
  }

  if (!taskValue || typeof taskValue !== 'object') {
    return null
  }

  return {
    time: isValidTimeValue(taskValue.time) ? taskValue.time : '',
    completed: Boolean(taskValue.completed),
  }
}

function normalizePlanRecord(planValue) {
  const nextPlan = createEmptyPlanRecord()
  let rawTasks = {}

  if (planValue && typeof planValue === 'object' && 'tasks' in planValue) {
    rawTasks = planValue.tasks && typeof planValue.tasks === 'object' ? planValue.tasks : {}
  } else if (planValue && typeof planValue === 'object') {
    rawTasks = planValue
  }

  nextPlan.tasks = Object.entries(rawTasks).reduce((tasks, [taskName, taskConfig]) => {
    if (!taskCatalog.includes(taskName)) {
      return tasks
    }

    const normalizedTask = normalizePlanTask(taskConfig)

    if (normalizedTask) {
      tasks[taskName] = normalizedTask
    }

    return tasks
  }, {})

  return nextPlan
}

function normalizeRangeTask(taskValue) {
  if (!taskValue || typeof taskValue !== 'object') {
    return null
  }

  return {
    start: typeof taskValue.start === 'string' ? taskValue.start : '',
    end: typeof taskValue.end === 'string' ? taskValue.end : '',
  }
}

function normalizeRangeRecord(rangeValue) {
  const nextRange = createEmptyRangeRecord()
  const rawTasks =
    rangeValue && typeof rangeValue === 'object' && rangeValue.tasks && typeof rangeValue.tasks === 'object'
      ? rangeValue.tasks
      : rangeValue && typeof rangeValue === 'object'
        ? rangeValue
        : {}

  nextRange.tasks = Object.entries(rawTasks).reduce((tasks, [taskName, taskConfig]) => {
    if (!taskCatalog.includes(taskName)) {
      return tasks
    }

    const normalizedTask = normalizeRangeTask(taskConfig)

    if (normalizedTask) {
      tasks[taskName] = normalizedTask
    }

    return tasks
  }, {})

  return nextRange
}

export function readStoredNotes() {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const rawValue = window.localStorage.getItem(notesStorageKey)

    if (!rawValue) {
      return {}
    }

    const parsedValue = JSON.parse(rawValue)
    return parsedValue && typeof parsedValue === 'object' ? parsedValue : {}
  } catch {
    return {}
  }
}

export function readStoredPlans() {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const rawValue = window.localStorage.getItem(planStorageKey)

    if (!rawValue) {
      return {}
    }

    const parsedValue = JSON.parse(rawValue)

    if (!parsedValue || typeof parsedValue !== 'object') {
      return {}
    }

    return Object.entries(parsedValue).reduce((plans, [monthKey, planValue]) => {
      const normalizedPlan = normalizePlanRecord(planValue)

      if (Object.keys(normalizedPlan.tasks).length > 0) {
        plans[monthKey] = normalizedPlan
      }

      return plans
    }, {})
  } catch {
    return {}
  }
}

export function readStoredRanges() {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const rawValue = window.localStorage.getItem(rangeStorageKey)

    if (!rawValue) {
      return {}
    }

    const parsedValue = JSON.parse(rawValue)

    if (!parsedValue || typeof parsedValue !== 'object') {
      return {}
    }

    return Object.entries(parsedValue).reduce((ranges, [monthKey, rangeValue]) => {
      const normalizedRange = normalizeRangeRecord(rangeValue)

      if (Object.keys(normalizedRange.tasks).length > 0) {
        ranges[monthKey] = normalizedRange
      }

      return ranges
    }, {})
  } catch {
    return {}
  }
}

export function normalizeNoteText(noteText) {
  return noteText
    .split('\n')
    .map((line) => line.replace(/^\s*([\u2022*-]|\d+\.)\s*/, '').trim())
    .filter(Boolean)
    .join('\n')
}

export function noteLines(noteText) {
  return normalizeNoteText(noteText)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

export function buildCalendarCells(activeMonth) {
  const year = activeMonth.getFullYear()
  const monthIndex = activeMonth.getMonth()
  const totalDays = new Date(year, monthIndex + 1, 0).getDate()
  const firstWeekday = new Date(year, monthIndex, 1).getDay()
  const totalCells = Math.ceil((firstWeekday + totalDays) / 7) * 7

  return Array.from({ length: totalCells }, (_, index) => {
    const dayNumber = index - firstWeekday + 1

    if (dayNumber < 1 || dayNumber > totalDays) {
      return {
        key: `empty-${index}`,
        isEmpty: true,
      }
    }

    return {
      key: `${year}-${monthIndex}-${dayNumber}`,
      isEmpty: false,
      dayNumber,
    }
  })
}

export function getMonthBoundaryDates(monthDate) {
  const year = monthDate.getFullYear()
  const monthIndex = monthDate.getMonth()
  const lastDay = new Date(year, monthIndex + 1, 0).getDate()
  const monthValue = String(monthIndex + 1).padStart(2, '0')

  return {
    min: `${year}-${monthValue}-01`,
    max: `${year}-${monthValue}-${String(lastDay).padStart(2, '0')}`,
    lastDay,
  }
}

function getDayNumberFromDateValue(dateValue) {
  if (typeof dateValue !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return null
  }

  const dayNumber = Number(dateValue.slice(-2))
  return Number.isNaN(dayNumber) ? null : dayNumber
}

function isDateValueInMonth(dateValue, monthDate) {
  if (typeof dateValue !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return false
  }

  const [year, month, day] = dateValue.split('-').map(Number)
  const maxDay = new Date(year, month, 0).getDate()

  if (month < 1 || month > 12 || day < 1 || day > maxDay) {
    return false
  }

  return year === monthDate.getFullYear() && month === monthDate.getMonth() + 1
}

export function isRangeTaskValid(rangeTask, monthDate) {
  if (!rangeTask?.start || !rangeTask?.end) {
    return false
  }

  if (!isDateValueInMonth(rangeTask.start, monthDate)) {
    return false
  }

  if (!isDateValueInMonth(rangeTask.end, monthDate)) {
    return false
  }

  return rangeTask.start <= rangeTask.end
}

export function formatRangeLabel(startDate, endDate) {
  const startDay = getDayNumberFromDateValue(startDate)
  const endDay = getDayNumberFromDateValue(endDate)

  if (!startDay || !endDay) {
    return 'Pick dates'
  }

  return startDay === endDay ? `${startDay}` : `${startDay}-${endDay}`
}

export function compareMonthDates(leftMonth, rightMonth) {
  const leftValue = leftMonth.getFullYear() * 12 + leftMonth.getMonth()
  const rightValue = rightMonth.getFullYear() * 12 + rightMonth.getMonth()
  return leftValue - rightValue
}

export function getPlanTaskStatus(taskConfig) {
  return taskConfig?.completed ? 'complete' : 'incomplete'
}

export function getPlanStatusLabel(status) {
  if (status === 'complete') {
    return 'Complete'
  }

  if (status === 'overdue') {
    return 'Not Completed'
  }

  return 'Pending'
}

export function getPlanButtonLabel(status) {
  if (status === 'complete') {
    return 'Completed'
  }

  if (status === 'overdue') {
    return 'Not Completed'
  }

  return 'Pending'
}

export function formatTimeLabel(timeValue) {
  if (!isValidTimeValue(timeValue)) {
    return 'Time pending'
  }

  const [hours, minutes] = timeValue.split(':').map(Number)
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
}

