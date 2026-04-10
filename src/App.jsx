import { useEffect, useRef, useState } from 'react'
import './App.css'
import { useAuth } from './useAuth'
import Login from './Login'

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const monthNames = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const sidebarTabs = [
  { id: 'notes', label: 'Notes', icon: 'note' },
  { id: 'plan', label: 'Plan', icon: 'plan' },
  { id: 'range', label: 'Range', icon: 'range' },
]
const getUserId = () => {
  try {
    const stored = localStorage.getItem('firebase-user')
    return stored ? JSON.parse(stored)?.uid?.slice(0, 8) : 'default'
  } catch {
    return 'default'
  }
}

const getStorageKey = (base) => `${base}-${getUserId()}`

const notesStorageKey = getStorageKey('tuftask-notes')
const planStorageKey = getStorageKey('tuftask-plans')
const rangeStorageKey = getStorageKey('tuftask-ranges')
const dayTasksStorageKey = getStorageKey('tuftask-tasks')
const defaultMonth = startOfMonth(new Date(2026, 3, 1))
const taskCatalog = [
  'DSA Mastery',
  'Web Development',
  'System Design',
  'Reading',
  'Exercise',
  'Custom Task',
]
/** Preset rows in the plan editor (6th slot is real custom tasks, not this label). */
const planPresetTasks = taskCatalog.filter((name) => name !== 'Custom Task')
const rangePresetTasks = taskCatalog.filter((name) => name !== 'Custom Task')
const taskToneByName = {
  'DSA Mastery': 'accent',
  'Web Development': 'sky',
  'System Design': 'mocha',
  Reading: 'mint',
  Exercise: 'rose',
  'Custom Task': 'sand',
}
const featureSteps = [
  {
    id: 'daily',
    step: '01',
    title: 'Capture daily tasks',
    description:
      'Open any calendar day, add tasks instantly, and keep your month visible while you plan.',
    hint: 'Start from the day view',
    icon: 'daily',
    tone: 'sand',
  },
  {
    id: 'plan',
    step: '02',
    title: 'Set exact times',
    description:
      'Build a timed plan for important work so urgent tasks rise to the top automatically.',
    hint: 'Turn intent into schedule',
    icon: 'plan',
    tone: 'accent',
  },
  {
    id: 'range',
    step: '03',
    title: 'Define focus ranges',
    description:
      'Assign start and end dates for study blocks, routines, and longer goals across the month.',
    hint: 'See your focus windows',
    icon: 'range',
    tone: 'sky',
  },
  {
    id: 'streak',
    step: '04',
    title: 'Build momentum',
    description:
      'Mark work complete, track consistency, and keep a clear streak view that rewards follow-through.',
    hint: 'Stay consistent every week',
    icon: 'streak',
    tone: 'mint',
  },
]

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1)
}

function getMonthKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}`
}

function createEmptyPlanRecord() {
  return {
    tasks: {},
    customTasks: [],
  }
}

function createEmptyRangeRecord() {
  return {
    tasks: {},
    customRanges: [],
  }
}

function cloneCustomRangeItems(items) {
  if (!Array.isArray(items)) {
    return []
  }
  return items
    .filter((row) => row && typeof row === 'object' && typeof row.id === 'string' && row.id)
    .map((row) => ({
      id: row.id,
      name: typeof row.name === 'string' ? row.name.slice(0, 80) : '',
      start: typeof row.start === 'string' ? row.start : '',
      end: typeof row.end === 'string' ? row.end : '',
    }))
    .filter((row) => row.name.trim())
}

function cloneRangeRecord(rangeRecord = createEmptyRangeRecord()) {
  return {
    tasks: cloneRangeTasks(rangeRecord.tasks),
    customRanges: cloneCustomRangeItems(rangeRecord.customRanges),
  }
}

function clonePlanTasks(tasks = {}) {
  return Object.entries(tasks).reduce((nextTasks, [taskName, taskConfig]) => {
    nextTasks[taskName] = {
      time: taskConfig?.time ?? '',
      completed: Boolean(taskConfig?.completed),
    }
    return nextTasks
  }, {})
}

function cloneCustomPlanTasks(items) {
  if (!Array.isArray(items)) {
    return []
  }
  return items
    .filter((row) => row && typeof row === 'object' && typeof row.id === 'string' && row.id)
    .map((row) => ({
      id: row.id,
      name: typeof row.name === 'string' ? row.name.slice(0, 80) : '',
      time: isValidTimeValue(row.time) ? row.time : '',
      completed: Boolean(row.completed),
    }))
    .filter((row) => row.name.trim())
}

function clonePlanRecord(planRecord = createEmptyPlanRecord()) {
  return {
    tasks: clonePlanTasks(planRecord.tasks),
    customTasks: cloneCustomPlanTasks(planRecord.customTasks),
  }
}

function cloneRangeTasks(tasks = {}) {
  return Object.entries(tasks).reduce((nextTasks, [taskName, taskConfig]) => {
    nextTasks[taskName] = {
      start: taskConfig?.start ?? '',
      end: taskConfig?.end ?? '',
    }
    return nextTasks
  }, {})
}

function isValidTimeValue(timeValue) {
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

  const legacyCustom = rawTasks['Custom Task']
  if (legacyCustom) {
    const normalizedLegacy = normalizePlanTask(legacyCustom)
    if (normalizedLegacy) {
      nextPlan.customTasks.push({
        id: 'legacy-custom-task',
        name: 'Custom Task',
        time: normalizedLegacy.time,
        completed: normalizedLegacy.completed,
      })
    }
  }

  nextPlan.tasks = Object.entries(rawTasks).reduce((tasks, [taskName, taskConfig]) => {
    if (taskName === 'Custom Task' || !planPresetTasks.includes(taskName)) {
      return tasks
    }

    const normalizedTask = normalizePlanTask(taskConfig)

    if (normalizedTask) {
      tasks[taskName] = normalizedTask
    }

    return tasks
  }, {})

  if (planValue && typeof planValue === 'object' && Array.isArray(planValue.customTasks)) {
    const seenIds = new Set(nextPlan.customTasks.map((row) => row.id))
    planValue.customTasks.forEach((row) => {
      if (!row || typeof row !== 'object') {
        return
      }
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim() : ''
      const name =
        typeof row.name === 'string' ? row.name.trim().slice(0, 80) : ''
      if (!id || !name || seenIds.has(id)) {
        return
      }
      const normalizedTask = normalizePlanTask(row)
      if (!normalizedTask) {
        return
      }
      seenIds.add(id)
      nextPlan.customTasks.push({
        id,
        name,
        time: normalizedTask.time,
        completed: normalizedTask.completed,
      })
    })
  }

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

  const legacyCustom = rawTasks['Custom Task']
  if (legacyCustom) {
    const normalizedLegacy = normalizeRangeTask(legacyCustom)
    if (normalizedLegacy) {
      nextRange.customRanges.push({
        id: 'legacy-custom-range',
        name: 'Custom Task',
        start: normalizedLegacy.start,
        end: normalizedLegacy.end,
      })
    }
  }

  nextRange.tasks = Object.entries(rawTasks).reduce((tasks, [taskName, taskConfig]) => {
    if (taskName === 'Custom Task' || !rangePresetTasks.includes(taskName)) {
      return tasks
    }

    const normalizedTask = normalizeRangeTask(taskConfig)

    if (normalizedTask) {
      tasks[taskName] = normalizedTask
    }

    return tasks
  }, {})

  if (rangeValue && typeof rangeValue === 'object' && Array.isArray(rangeValue.customRanges)) {
    const seenIds = new Set(nextRange.customRanges.map((row) => row.id))
    rangeValue.customRanges.forEach((row) => {
      if (!row || typeof row !== 'object') return
      const id = typeof row.id === 'string' && row.id.trim() ? row.id.trim() : ''
      const name = typeof row.name === 'string' ? row.name.trim().slice(0, 80) : ''
      if (!id || !name || seenIds.has(id)) return
      const normalizedTask = normalizeRangeTask(row)
      if (!normalizedTask) return
      seenIds.add(id)
      nextRange.customRanges.push({
        id,
        name,
        start: normalizedTask.start,
        end: normalizedTask.end,
      })
    })
  }

  return nextRange
}

function readStoredDayTasks() {
  if (typeof window === 'undefined') {
    return {}
  }

  try {
    const rawValue = window.localStorage.getItem(dayTasksStorageKey)

    if (!rawValue) {
      return {}
    }

    const parsedValue = JSON.parse(rawValue)
    return parsedValue && typeof parsedValue === 'object' ? parsedValue : {}
  } catch {
    return {}
  }
}

function readStoredNotes() {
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

function readStoredPlans() {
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

      if (
        Object.keys(normalizedPlan.tasks).length > 0 ||
        normalizedPlan.customTasks.length > 0
      ) {
        plans[monthKey] = normalizedPlan
      }

      return plans
    }, {})
  } catch {
    return {}
  }
}

function readStoredRanges() {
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

      if (
        Object.keys(normalizedRange.tasks).length > 0 ||
        normalizedRange.customRanges.length > 0
      ) {
        ranges[monthKey] = normalizedRange
      }

      return ranges
    }, {})
  } catch {
    return {}
  }
}

function normalizeNoteText(noteText) {
  return noteText
    .split('\n')
    .map((line) => line.replace(/^\s*([\u2022*-]|\d+\.)\s*/, '').trim())
    .filter(Boolean)
    .join('\n')
}

function noteLines(noteText) {
  return normalizeNoteText(noteText)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function buildCalendarCells(activeMonth) {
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

function getMonthBoundaryDates(monthDate) {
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

function isRangeTaskValid(rangeTask, monthDate) {
  if (!rangeTask?.start || !rangeTask?.end) {
    return false
  }

  const startDate = new Date(rangeTask.start)
  const endDate = new Date(rangeTask.end)
  
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
    return false
  }
  
  if (startDate > endDate) {
    return false
  }
  
  const sixMonthsLater = new Date(monthDate)
  sixMonthsLater.setMonth(sixMonthsLater.getMonth() + 6)
  
  if (startDate > sixMonthsLater) {
    return false
  }
  
  return true
}

function formatRangeLabel(startDate, endDate) {
  const startDay = getDayNumberFromDateValue(startDate)
  const endDay = getDayNumberFromDateValue(endDate)

  if (!startDay || !endDay) {
    return 'Pick dates'
  }

  return startDay === endDay ? `${startDay}` : `${startDay}-${endDay}`
}

function compareMonthDates(leftMonth, rightMonth) {
  const leftValue = leftMonth.getFullYear() * 12 + leftMonth.getMonth()
  const rightValue = rightMonth.getFullYear() * 12 + rightMonth.getMonth()
  return leftValue - rightValue
}

function getPlanTaskStatus(taskConfig, taskTime) {
  if (taskConfig?.completed) {
    return 'complete'
  }
  
  if (!isValidTimeValue(taskTime)) {
    return 'incomplete'
  }
  
  const now = new Date()
  const [hours, minutes] = taskTime.split(':').map(Number)
  const taskTimeDate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0,
    0
  )
  
  if (now > taskTimeDate) {
    return 'overdue'
  }
  
  return 'incomplete'
}

function getPlanStatusLabel(status) {
  if (status === 'complete') {
    return 'Complete'
  }

  if (status === 'overdue') {
    return 'Not Completed'
  }

  return 'Pending'
}

function getPlanButtonLabel(status) {
  if (status === 'complete') {
    return 'Completed'
  }

  if (status === 'overdue') {
    return 'Not Completed'
  }

  return 'Pending'
}

function formatTimeLabel(timeValue) {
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

function buildMergedPlanItems(planRecord) {
  const tasks = planRecord?.tasks ?? {}
  const custom = Array.isArray(planRecord?.customTasks) ? planRecord.customTasks : []
  const presetItems = planPresetTasks
    .filter((name) => tasks[name])
    .map((name) => {
      const config = tasks[name]
      const status = getPlanTaskStatus(config, config.time)
      return {
        kind: 'preset',
        id: name,
        name,
        time: config.time,
        completed: config.completed,
        status,
        statusLabel: getPlanStatusLabel(status),
        tone: taskToneByName[name] ?? 'sand',
      }
    })
  const customItems = custom.map((ct) => {
    const config = { time: ct.time, completed: ct.completed }
    const status = getPlanTaskStatus(config, ct.time)
    return {
      kind: 'custom',
      id: ct.id,
      name: ct.name,
      time: ct.time,
      completed: ct.completed,
      status,
      statusLabel: getPlanStatusLabel(status),
      tone: 'sand',
    }
  })
  return [...presetItems, ...customItems]
}

function newDayTaskId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `daytask-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function getTodayKey() {
  const today = new Date()
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
}

function isDayComplete(dayTasks, dateKey) {
  const tasks = dayTasks[dateKey]
  if (!tasks || tasks.length === 0) return null
  return tasks.every(task => task.completed)
}

function calculateStreak(dayTasks, activeMonth) {
  const monthStart = new Date(activeMonth.getFullYear(), activeMonth.getMonth(), 1)
  const monthEnd = new Date(activeMonth.getFullYear(), activeMonth.getMonth() + 1, 0)
  const today = new Date()
  
  const effectiveEnd = today > monthEnd ? monthEnd : today
  
  let streak = 0
  let checkDate = new Date(effectiveEnd)
  
  while (checkDate >= monthStart) {
    const dateKey = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`
    const tasks = dayTasks[dateKey]
    
    if (tasks && tasks.length > 0) {
      if (tasks.every(task => task.completed)) {
        streak++
      } else {
        const isToday = dateKey === getTodayKey()
        if (!isToday) {
          break
        }
      }
    }
    
    checkDate.setDate(checkDate.getDate() - 1)
  }

  return streak
}

function buildMonthDayProgress(dayTasks, activeMonth) {
  const year = activeMonth.getFullYear()
  const monthIndex = activeMonth.getMonth()
  const totalDays = new Date(year, monthIndex + 1, 0).getDate()

  return Array.from({ length: totalDays }, (_, index) => {
    const dayNumber = index + 1
    const dateKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`
    const tasks = dayTasks[dateKey] || []
    const isComplete = tasks.length > 0 && tasks.every((task) => task.completed)

    return {
      dayNumber,
      dateKey,
      isComplete,
    }
  })
}

function newCustomTaskId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `custom-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function TabIcon({ type }) {
  if (type === 'note') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 4.75h5.8l4.45 4.45V18.75a1.5 1.5 0 0 1-1.5 1.5h-8.5a1.5 1.5 0 0 1-1.5-1.5v-12.5A1.5 1.5 0 0 1 8 4.75Z" />
        <path d="M13.5 4.75v4.6h4.75" />
      </svg>
    )
  }

  if (type === 'plan') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.75 12.25 10.2 15.7l7.05-7.4" />
        <rect x="4.5" y="4.5" width="15" height="15" rx="2.5" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4.5" y="6.25" width="15" height="12.25" rx="2.5" />
      <path d="M4.5 10h15" />
      <path d="M8 4.5v3.5" />
      <path d="M16 4.5v3.5" />
    </svg>
  )
}

function HowItWorksIcon({ type }) {
  if (type === 'daily') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="4.5" y="5.5" width="15" height="14" rx="2.5" />
        <path d="M8 3.75v3.5" />
        <path d="M16 3.75v3.5" />
        <path d="M4.5 9.5h15" />
        <path d="M8.25 13.25h3.5" />
        <path d="M8.25 16.25h6.5" />
      </svg>
    )
  }

  if (type === 'plan') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="7.5" />
        <path d="M12 8.5v4.1l2.65 1.65" />
      </svg>
    )
  }

  if (type === 'range') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 8.25h7.75" />
        <path d="M11 5.5 13.75 8.25 11 11" />
        <path d="M19 15.75h-7.75" />
        <path d="M13 13 10.25 15.75 13 18.5" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12.15 2.6c1.95 2.2 3.3 4.25 3.3 6.45 0 1.65-.76 2.93-2.06 3.95 2.9-.05 5.51 2.08 5.51 5.44 0 3.37-2.65 5.96-6.47 5.96-4.12 0-7-2.73-7-6.47 0-3.04 1.82-5.42 4.43-7.88 1.03-.98 1.76-2.1 2.29-3.45Z" />
      <path d="M12.1 8.15c1.07 1.17 1.74 2.14 1.74 3.28 0 .82-.34 1.55-.98 2.16 1.78.02 3.19 1.42 3.19 3.35 0 1.95-1.53 3.45-3.79 3.45-2.38 0-4.07-1.54-4.07-3.74 0-1.76 1.08-3.21 2.6-4.71.6-.59 1.03-1.2 1.31-1.79Z" />
    </svg>
  )
}

function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12.15 2.6c1.95 2.2 3.3 4.25 3.3 6.45 0 1.65-.76 2.93-2.06 3.95 2.9-.05 5.51 2.08 5.51 5.44 0 3.37-2.65 5.96-6.47 5.96-4.12 0-7-2.73-7-6.47 0-3.04 1.82-5.42 4.43-7.88 1.03-.98 1.76-2.1 2.29-3.45Z"
        fill="#ff7a12"
      />
      <path
        d="M12.1 8.15c1.07 1.17 1.74 2.14 1.74 3.28 0 .82-.34 1.55-.98 2.16 1.78.02 3.19 1.42 3.19 3.35 0 1.95-1.53 3.45-3.79 3.45-2.38 0-4.07-1.54-4.07-3.74 0-1.76 1.08-3.21 2.6-4.71.6-.59 1.03-1.2 1.31-1.79Z"
        fill="#ffbd4a"
      />
      <path
        d="M12 11.1c.64.72 1.02 1.31 1.02 2 0 .48-.18.89-.55 1.26 1.08.08 1.89.88 1.89 2 0 1.16-.89 2.04-2.23 2.04-1.42 0-2.39-.91-2.39-2.22 0-1.05.64-1.89 1.55-2.78.35-.35.56-.7.71-1.1Z"
        fill="#fff4c8"
      />
    </svg>
  )
}

function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.25" />
      <path d="M12 10.25v5.2" />
      <path d="M12 7.65h.01" />
    </svg>
  )
}

function FlipIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M15.85 8.15A5.9 5.9 0 0 0 6.1 9.8" />
      <path d="M6.15 6.7v3.7h3.7" />
      <path d="M8.15 15.85A5.9 5.9 0 0 0 17.9 14.2" />
      <path d="M17.85 17.3v-3.7h-3.7" />
    </svg>
  )
}

function InfoPopover({ label, title, children, align = 'right' }) {
  return (
    <details className={`info-popover info-popover--${align}`}>
      <summary className="info-popover__trigger" aria-label={label}>
        <InfoIcon />
      </summary>
      <div className="info-popover__panel">
        <strong>{title}</strong>
        <p>{children}</p>
      </div>
    </details>
  )
}

function formatCountdownLabel(timeValue, nowValue) {
  if (!isValidTimeValue(timeValue)) {
    return null
  }

  const now = new Date(nowValue)
  const [hours, minutes] = timeValue.split(':').map(Number)
  const dueMoment = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0,
    0,
  )
  const diff = dueMoment.getTime() - now.getTime()

  if (diff <= 0) {
    return "Time's up"
  }

  const hoursLeft = Math.floor(diff / (1000 * 60 * 60))
  const minutesLeft = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
  const secondsLeft = Math.floor((diff % (1000 * 60)) / 1000)

  return `${String(hoursLeft).padStart(2, '0')}:${String(minutesLeft).padStart(
    2,
    '0',
  )}:${String(secondsLeft).padStart(2, '0')}`
}

function Countdown({ time, active = true }) {
  const [tick, setTick] = useState(() => Date.now())

  useEffect(() => {
    if (!active || !isValidTimeValue(time)) {
      return undefined
    }

    const intervalId = setInterval(() => {
      setTick(Date.now())
    }, 1000)

    return () => clearInterval(intervalId)
  }, [active, time])

  if (!active) {
    return null
  }

  const label = formatCountdownLabel(time, tick)

  if (!label) {
    return null
  }

  return (
    <span
      className={`countdown-timer${label === "Time's up" ? ' countdown-timer--expired' : ''}`}
    >
      {label}
    </span>
  )
}

function AppContent() {
  const { user, logout } = useAuth()
  const [activeMonth, setActiveMonth] = useState(defaultMonth)
  const [activeTab, setActiveTab] = useState('notes')
  const [savedNotes, setSavedNotes] = useState(readStoredNotes)
  const [noteDrafts, setNoteDrafts] = useState(readStoredNotes)
  const [savedPlans, setSavedPlans] = useState(readStoredPlans)
  const [savedRanges, setSavedRanges] = useState(readStoredRanges)
  const [planDraft, setPlanDraft] = useState(createEmptyPlanRecord)
  const [isPlanEditorOpen, setIsPlanEditorOpen] = useState(false)
  const [rangeDraft, setRangeDraft] = useState(createEmptyRangeRecord)
  const [isRangeEditorOpen, setIsRangeEditorOpen] = useState(false)
  const [isEditingNote, setIsEditingNote] = useState(false)
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  )
  const notesInputRef = useRef(null)
  const [customPlanPanelOpen, setCustomPlanPanelOpen] = useState(false)
  const [customPlanNameInput, setCustomPlanNameInput] = useState('')
  const [customPlanTimeInput, setCustomPlanTimeInput] = useState('')
  const [customRangePanelOpen, setCustomRangePanelOpen] = useState(false)
  const [customRangeNameInput, setCustomRangeNameInput] = useState('')
  const [dayTasks, setDayTasks] = useState(readStoredDayTasks)
  const [selectedDay, setSelectedDay] = useState(null)
  const [isDayTaskModalOpen, setIsDayTaskModalOpen] = useState(false)
  const [dayTaskInput, setDayTaskInput] = useState('')
  const [taskAssignedDate, setTaskAssignedDate] = useState(null)
  const [liveNow, setLiveNow] = useState(() => new Date())
  const [isPageLoading, setIsPageLoading] = useState(true)

  useEffect(() => {
    const timerId = setInterval(() => {
      setLiveNow(new Date())
    }, 1000)

    return () => clearInterval(timerId)
  }, [])

  useEffect(() => {
    const loadTimer = setTimeout(() => {
      setIsPageLoading(false)
    }, 800)
    return () => clearTimeout(loadTimer)
  }, [])

  const activeMonthIndex = activeMonth.getMonth()
  const currentStreak = calculateStreak(dayTasks, activeMonth)
  const monthDayProgress = buildMonthDayProgress(dayTasks, activeMonth)
  const completedMonthDays = monthDayProgress.filter((day) => day.isComplete).length
  const pendingMonthDays = monthDayProgress.length - completedMonthDays
  const completionRate =
    monthDayProgress.length > 0
      ? Math.round((completedMonthDays / monthDayProgress.length) * 100)
      : 0
  const liveNowLabel = liveNow.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const todayKey = getTodayKey()
  const currentMonthDate = startOfMonth(new Date())
  const activeYear = activeMonth.getFullYear()
  const activeMonthKey = getMonthKey(activeMonth)
  const monthBoundaryDates = getMonthBoundaryDates(activeMonth)
  const sixMonthMaxDate = (() => {
    const d = new Date(activeMonth)
    d.setMonth(d.getMonth() + 6)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  })()
  const calendarCells = buildCalendarCells(activeMonth)
  const isViewingCurrentMonth = compareMonthDates(activeMonth, currentMonthDate) === 0
  const isTodayInActiveMonth = isDateValueInMonth(todayKey, activeMonth)
  const todayTaskStatus = isDayComplete(dayTasks, todayKey)
  const todayTaskStatusLabel =
    todayTaskStatus === true
      ? 'Today complete'
      : todayTaskStatus === false
        ? 'Today in progress'
        : 'No tasks yet'
  const savedNote = savedNotes[activeMonthKey] ?? ''
  const draftNote = noteDrafts[activeMonthKey] ?? ''
  const noteIsDirty = draftNote !== savedNote
  const savedNoteLines = noteLines(savedNote)
  const savedPlanRecord = savedPlans[activeMonthKey] ?? createEmptyPlanRecord()
  const savedPlanItems = buildMergedPlanItems(savedPlanRecord)
  const planDraftItems = buildMergedPlanItems(planDraft)
  const planHasMissingTimes = planDraftItems.some((item) => !item.time)
  const isPlanReadyToSave = planDraftItems.length > 0 && !planHasMissingTimes
  
  const urgentTasks = savedPlanItems
    .filter((item) => item.time && !item.completed)
    .sort((a, b) => a.time.localeCompare(b.time))
    .slice(0, 4)
    .map((item) => ({
      label: item.name,
      color: item.tone,
      time: item.time,
    }))
  const savedRangeRecord = savedRanges[activeMonthKey] ?? createEmptyRangeRecord()
  const savedPresetRangeItems = rangePresetTasks
    .filter((taskName) => savedRangeRecord.tasks[taskName])
    .map((taskName) => ({
      name: taskName,
      start: savedRangeRecord.tasks[taskName].start,
      end: savedRangeRecord.tasks[taskName].end,
      label: formatRangeLabel(
        savedRangeRecord.tasks[taskName].start,
        savedRangeRecord.tasks[taskName].end,
      ),
      tone: taskToneByName[taskName] ?? 'sand',
    }))
  const savedCustomRangeItems = Array.isArray(savedRangeRecord.customRanges)
    ? savedRangeRecord.customRanges.map((item) => ({
        name: item.name,
        start: item.start,
        end: item.end,
        label: formatRangeLabel(item.start, item.end),
        tone: 'sand',
      }))
    : []
  const savedRangeItems = [...savedPresetRangeItems, ...savedCustomRangeItems]
  const validSavedRangeItems = savedRangeItems.filter((item) =>
    isRangeTaskValid({ start: item.start, end: item.end }, activeMonth),
  )
  const rangeDraftPresetItems = rangePresetTasks
    .filter((taskName) => rangeDraft.tasks[taskName])
    .map((taskName) => ({
      name: taskName,
      start: rangeDraft.tasks[taskName].start,
      end: rangeDraft.tasks[taskName].end,
      label: formatRangeLabel(rangeDraft.tasks[taskName].start, rangeDraft.tasks[taskName].end),
      isValid: isRangeTaskValid(rangeDraft.tasks[taskName], activeMonth),
      tone: taskToneByName[taskName] ?? 'sand',
    }))
  const rangeDraftCustomItems = Array.isArray(rangeDraft.customRanges)
    ? rangeDraft.customRanges.map((item) => ({
        id: item.id,
        name: item.name,
        start: item.start,
        end: item.end,
        label: formatRangeLabel(item.start, item.end),
        isValid: isRangeTaskValid({ start: item.start, end: item.end }, activeMonth),
        tone: 'sand',
      }))
    : []
  const rangeDraftItems = [...rangeDraftPresetItems, ...rangeDraftCustomItems]
  const hasSavedRanges = validSavedRangeItems.length > 0
  const rangeHasInvalidDates = rangeDraftItems.some((item) => !item.isValid)
  const isRangeReadyToSave = rangeDraftItems.length > 0 && !rangeHasInvalidDates
  const monthWindowLabel = `1-${monthBoundaryDates.lastDay}`

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(notesStorageKey, JSON.stringify(savedNotes))
    }
  }, [savedNotes])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(planStorageKey, JSON.stringify(savedPlans))
    }
  }, [savedPlans])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(rangeStorageKey, JSON.stringify(savedRanges))
    }
  }, [savedRanges])

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(dayTasksStorageKey, JSON.stringify(dayTasks))
    }
  }, [dayTasks])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    function updateOnlineStatus() {
      setIsOnline(window.navigator.onLine)
    }

    window.addEventListener('online', updateOnlineStatus)
    window.addEventListener('offline', updateOnlineStatus)

    return () => {
      window.removeEventListener('online', updateOnlineStatus)
      window.removeEventListener('offline', updateOnlineStatus)
    }
  }, [])

  useEffect(() => {
    if (!isEditingNote || !notesInputRef.current) {
      return
    }

    const textarea = notesInputRef.current
    const cursorPosition = textarea.value.length

    textarea.focus()
    textarea.setSelectionRange(cursorPosition, cursorPosition)
  }, [isEditingNote, activeMonthKey])

  function changeMonth(nextMonth) {
    setActiveMonth(nextMonth)
    setIsEditingNote(false)
    setIsPlanEditorOpen(false)
    setIsRangeEditorOpen(false)
  }

  function openPlanEditor() {
    setPlanDraft(clonePlanRecord(savedPlanRecord))
    setCustomPlanPanelOpen(false)
    setCustomPlanNameInput('')
    setCustomPlanTimeInput('')
    setIsPlanEditorOpen(true)
  }

  function closePlanEditor() {
    setPlanDraft(clonePlanRecord(savedPlanRecord))
    setCustomPlanPanelOpen(false)
    setCustomPlanNameInput('')
    setCustomPlanTimeInput('')
    setIsPlanEditorOpen(false)
  }

  function addCustomTaskFromForm() {
    const name = customPlanNameInput.trim().slice(0, 80)
    if (!name) {
      return
    }
    const time = isValidTimeValue(customPlanTimeInput) ? customPlanTimeInput : ''
    setPlanDraft((currentPlan) => {
      const nextPlan = clonePlanRecord(currentPlan)
      nextPlan.customTasks = [
        ...nextPlan.customTasks,
        { id: newCustomTaskId(), name, time, completed: false },
      ]
      return nextPlan
    })
    setCustomPlanNameInput('')
    setCustomPlanTimeInput('')
  }

  function openRangeEditor() {
    setRangeDraft(cloneRangeRecord(savedRangeRecord))
    setIsRangeEditorOpen(true)
  }

  function closeRangeEditor() {
    setRangeDraft(cloneRangeRecord(savedRangeRecord))
    setIsRangeEditorOpen(false)
  }

  function togglePlanTask(taskName) {
    if (!planPresetTasks.includes(taskName)) {
      return
    }
    setPlanDraft((currentPlan) => {
      const nextPlan = clonePlanRecord(currentPlan)

      if (nextPlan.tasks[taskName]) {
        delete nextPlan.tasks[taskName]
      } else {
        nextPlan.tasks[taskName] = { time: '', completed: false }
      }

      return nextPlan
    })
  }

  function updatePlanTime(taskName, timeValue) {
    setPlanDraft((currentPlan) => {
      if (!currentPlan.tasks[taskName]) {
        return currentPlan
      }

      const nextPlan = clonePlanRecord(currentPlan)
      nextPlan.tasks[taskName] = {
        ...nextPlan.tasks[taskName],
        time: timeValue,
      }
      return nextPlan
    })
  }

  function togglePlanCompletion(taskName) {
    setPlanDraft((currentPlan) => {
      if (!currentPlan.tasks[taskName]) {
        return currentPlan
      }

      const nextPlan = clonePlanRecord(currentPlan)
      nextPlan.tasks[taskName] = {
        ...nextPlan.tasks[taskName],
        completed: !nextPlan.tasks[taskName].completed,
      }
      return nextPlan
    })
  }

  function removePlanTask(taskName) {
    setPlanDraft((currentPlan) => {
      const nextPlan = clonePlanRecord(currentPlan)
      delete nextPlan.tasks[taskName]
      return nextPlan
    })
  }

  function updateCustomPlanTime(taskId, timeValue) {
    setPlanDraft((currentPlan) => {
      const nextPlan = clonePlanRecord(currentPlan)
      const idx = nextPlan.customTasks.findIndex((c) => c.id === taskId)
      if (idx === -1) {
        return currentPlan
      }
      nextPlan.customTasks[idx] = {
        ...nextPlan.customTasks[idx],
        time: timeValue,
      }
      return nextPlan
    })
  }

  function removePlanDraftItem(item) {
    if (item.kind === 'preset') {
      removePlanTask(item.name)
      return
    }
    setPlanDraft((currentPlan) => {
      const nextPlan = clonePlanRecord(currentPlan)
      nextPlan.customTasks = nextPlan.customTasks.filter((c) => c.id !== item.id)
      return nextPlan
    })
  }

  function togglePlanDraftItemCompletion(item) {
    if (item.kind === 'preset') {
      togglePlanCompletion(item.name)
      return
    }
    setPlanDraft((currentPlan) => {
      const nextPlan = clonePlanRecord(currentPlan)
      const idx = nextPlan.customTasks.findIndex((c) => c.id === item.id)
      if (idx === -1) {
        return currentPlan
      }
      nextPlan.customTasks[idx] = {
        ...nextPlan.customTasks[idx],
        completed: !nextPlan.customTasks[idx].completed,
      }
      return nextPlan
    })
  }

  function setSavedPlanItemCompletion(item, completed) {
    setSavedPlans((currentPlans) => {
      const currentMonthPlan = currentPlans[activeMonthKey]
      if (!currentMonthPlan) {
        return currentPlans
      }

      if (item.kind === 'preset') {
        if (!currentMonthPlan.tasks?.[item.name]) {
          return currentPlans
        }
        if (Boolean(currentMonthPlan.tasks[item.name].completed) === completed) {
          return currentPlans
        }
        const nextPlans = { ...currentPlans }
        nextPlans[activeMonthKey] = clonePlanRecord(currentMonthPlan)
        nextPlans[activeMonthKey].tasks[item.name] = {
          ...nextPlans[activeMonthKey].tasks[item.name],
          completed,
        }
        return nextPlans
      }

      const list = currentMonthPlan.customTasks
      if (!Array.isArray(list)) {
        return currentPlans
      }
      const idx = list.findIndex((c) => c.id === item.id)
      if (idx === -1) {
        return currentPlans
      }
      if (Boolean(list[idx].completed) === completed) {
        return currentPlans
      }
      const nextPlans = { ...currentPlans }
      nextPlans[activeMonthKey] = clonePlanRecord(currentMonthPlan)
      nextPlans[activeMonthKey].customTasks = [...nextPlans[activeMonthKey].customTasks]
      nextPlans[activeMonthKey].customTasks[idx] = {
        ...nextPlans[activeMonthKey].customTasks[idx],
        completed,
      }
      return nextPlans
    })
  }

  function toggleRangeTask(taskName) {
    setRangeDraft((currentRange) => {
      const nextRange = cloneRangeRecord(currentRange)

      if (nextRange.tasks[taskName]) {
        delete nextRange.tasks[taskName]
      } else {
        nextRange.tasks[taskName] = {
          start: monthBoundaryDates.min,
          end: monthBoundaryDates.min,
        }
      }

      return nextRange
    })
    setCustomRangePanelOpen(false)
    setCustomRangeNameInput('')
  }

  function addCustomRangeFromForm() {
    const name = customRangeNameInput.trim().slice(0, 80)
    if (!name) {
      return
    }
    setRangeDraft((currentRange) => {
      const nextRange = cloneRangeRecord(currentRange)
      nextRange.customRanges = [
        ...nextRange.customRanges,
        { id: newCustomTaskId(), name, start: monthBoundaryDates.min, end: monthBoundaryDates.min },
      ]
      return nextRange
    })
    setCustomRangeNameInput('')
    setCustomRangePanelOpen(false)
  }

  function updateRangeDate(taskName, field, nextValue) {
    setRangeDraft((currentRange) => {
      const nextRange = cloneRangeRecord(currentRange)
      
      if (nextRange.tasks[taskName]) {
        nextRange.tasks[taskName] = {
          ...nextRange.tasks[taskName],
          [field]: nextValue,
        }
      } else if (nextRange.customRanges) {
        const idx = nextRange.customRanges.findIndex((c) => c.name === taskName)
        if (idx !== -1) {
          nextRange.customRanges[idx] = {
            ...nextRange.customRanges[idx],
            [field]: nextValue,
          }
        }
      }

      return nextRange
    })
  }

  function removeRangeTask(taskName) {
    setRangeDraft((currentRange) => {
      const nextRange = cloneRangeRecord(currentRange)
      
      if (nextRange.tasks[taskName]) {
        delete nextRange.tasks[taskName]
      } else if (nextRange.customRanges) {
        nextRange.customRanges = nextRange.customRanges.filter((c) => c.name !== taskName)
      }
      
      return nextRange
    })
  }

  function handleSavePlan() {
    setSavedPlans((currentPlans) => {
      const nextPlans = { ...currentPlans }

      if (planDraftItems.length > 0) {
        nextPlans[activeMonthKey] = {
          tasks: clonePlanTasks(planDraft.tasks),
          customTasks: cloneCustomPlanTasks(planDraft.customTasks),
        }
      } else {
        delete nextPlans[activeMonthKey]
      }

      return nextPlans
    })

    setIsPlanEditorOpen(false)
  }

  function handleSaveRanges() {
    setSavedRanges((currentRanges) => {
      const nextRanges = { ...currentRanges }

      if (rangeDraftItems.length > 0) {
        nextRanges[activeMonthKey] = {
          tasks: cloneRangeTasks(rangeDraft.tasks),
          customRanges: cloneCustomRangeItems(rangeDraft.customRanges),
        }
      } else {
        delete nextRanges[activeMonthKey]
      }

      return nextRanges
    })

    setIsRangeEditorOpen(false)
  }

  function handleSaveNote() {
    const normalizedNote = normalizeNoteText(draftNote)
    const storedValue = normalizedNote ? normalizedNote : ''

    setSavedNotes((currentNotes) => {
      const nextNotes = { ...currentNotes }

      if (normalizedNote) {
        nextNotes[activeMonthKey] = storedValue
      } else {
        delete nextNotes[activeMonthKey]
      }

      return nextNotes
    })

    setNoteDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts }

      if (normalizedNote) {
        nextDrafts[activeMonthKey] = storedValue
      } else {
        delete nextDrafts[activeMonthKey]
      }

      return nextDrafts
    })

    setIsEditingNote(false)
  }

  function openDayTaskModal(dayNumber) {
    setSelectedDay(dayNumber)
    const assignedDate = `${activeYear}-${String(activeMonthIndex + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`
    setTaskAssignedDate(assignedDate)
    setDayTaskInput('')
    setIsDayTaskModalOpen(true)
  }

  function closeDayTaskModal() {
    setIsDayTaskModalOpen(false)
    setSelectedDay(null)
    setTaskAssignedDate(null)
    setDayTaskInput('')
  }

  function getDayTasksKey(dayNumber) {
    return `${activeYear}-${String(activeMonthIndex + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')}`
  }

  function getCurrentDayTasks() {
    if (!selectedDay) return []
    const key = getDayTasksKey(selectedDay)
    return dayTasks[key] || []
  }

  function canCompleteTask(assignedDate) {
    if (!assignedDate) return false
    const today = new Date()
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    return todayStr >= assignedDate
  }

  function addDayTask(assignedDate) {
    const taskText = dayTaskInput.trim()
    if (!taskText) return
    
    const globalKey = assignedDate
    setDayTasks((prev) => {
      const existingTasks = prev[globalKey] || []
      return {
        ...prev,
        [globalKey]: [
          ...existingTasks,
          {
            id: newDayTaskId(),
            text: taskText,
            completed: false,
            assignedDate: globalKey,
          },
        ],
      }
    })
    setDayTaskInput('')
  }

  function removeDayTask(taskId) {
    const key = getDayTasksKey(selectedDay)
    if (!key) return
    setDayTasks((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((t) => t.id !== taskId),
    }))
  }

  function toggleDayTaskCompletion(taskId, assignedDate) {
    const key = assignedDate
    if (!key) return
    
    if (!canCompleteTask(assignedDate)) return
    
    setDayTasks((prev) => ({
      ...prev,
      [key]: (prev[key] || []).map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      ),
    }))
  }

  function isTaskLocked(assignedDate) {
    return !canCompleteTask(assignedDate)
  }

  function handleCancelNote() {
    setNoteDrafts((currentDrafts) => {
      const nextDrafts = { ...currentDrafts }

      if (savedNote) {
        nextDrafts[activeMonthKey] = savedNote
      } else {
        delete nextDrafts[activeMonthKey]
      }

      return nextDrafts
    })

    setIsEditingNote(false)
  }

  return (
    <div className="page-shell">
      <section className="hero-section" aria-labelledby="hero-space-title">
        <header className="hero-header">
<button className="hero-header__logo" onClick={() => window.scrollTo(0, 0)} type="button">
          <svg viewBox="0 0 26 26" fill="none">
            <rect x="2" y="3" width="22" height="20" rx="3" fill="#e68a3a"/>
            <path d="M7 9h12M7 14h8M7 19h5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
          </svg>
          <span className="hero-header__title">TaskCalendar</span>
        </button>
          
          <div className="hero-header__user">
            <span>Welcome, {user?.displayName?.split(' ')[0]}</span>
            <button type="button" className="hero-header__btn" onClick={logout}>Sign out</button>
          </div>
        </header>

        <div className="hero-content">
          {isPageLoading ? (
            <div className="hero-skel">
              <div className="hero-skel__left">
                <span className="hero-skel__eyebrow" />
                <span className="hero-skel__title" />
                <span className="hero-skel__title hero-skel__title--accent" />
                <span className="hero-skel__text" />
                <span className="hero-skel__text hero-skel__text--short" />
                <span className="hero-skel__btn" />
              </div>
              <div className="hero-skel__right">
                <span className="hero-skel__thumb" />
              </div>
            </div>
          ) : (
            <>
              <div className="hero-text">
                <p className="hero-tagline">Your Personal Planning Companion</p>
                <h1 id="hero-space-title">
                  Plan Your Days,<br />
                  <span className="hero-accent">Achieve Your Goals</span>
                </h1>
                <p className="hero-description">
                  Stay organized with smart task planning, track your daily progress, 
                  and build consistent habits with streak tracking.
                </p>
                <div className="hero-cta">
                  <button className="hero-btn-primary" onClick={() => document.querySelector('.calendar-stage')?.scrollIntoView({ behavior: 'smooth' })} type="button">
                    Get Started
                  </button>
                  <span className="hero-hint">Scroll down to begin</span>
                </div>
              </div>

              <div className="hero-visual" aria-label="TaskCalendar preview">
                <div className="hero-image-card">
                  <div className="hero-image-card__shine" aria-hidden="true" />
                  <img
                    className="hero-image-card__image"
                    src="/main-img.png"
                    alt="Task calendar dashboard preview"
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="calendar-stage" aria-labelledby="calendar-title">
        <div className="calendar-intro">
          <h2 className="calendar-intro__title">Plan Your Month</h2>
          <p className="calendar-intro__desc">
            Track daily tasks, set time-based plans, define focus ranges, and build consistent streaks to achieve your goals each month.
          </p>
        </div>

        <div className="calendar-shell">
          <article className="calendar-card">
            <div className="calendar-main-panel">
              <header className="month-banner">
                <div className="month-banner__overlay" />

                <div className="month-banner__top">
                  <span
                    className={`banner-badge ${
                      isOnline ? 'banner-badge--success' : 'banner-badge--offline'
                    }`}
                    title={isOnline ? 'Online' : 'Offline'}
                    aria-label={`Active Month status: ${isOnline ? 'online' : 'offline'}`}
                  >
                    <span
                      className={`badge-orb${isOnline ? '' : ' badge-orb--offline'}`}
                      aria-hidden="true"
                    />
                    <span>Active Month</span>
                  </span>

                  <div className="month-banner__top-actions">
                    <button
                      className="banner-badge banner-badge--accent banner-badge--streak"
                      type="button"
                      onClick={() => changeMonth(currentMonthDate)}
                      title={isViewingCurrentMonth ? todayTaskStatusLabel : 'Jump to current month'}
                    >
                      <span className="badge-icon badge-icon--fire" aria-hidden="true">
                        <FlameIcon />
                      </span>
                      <span>{currentStreak} day streak</span>
                    </button>
                  </div>
                </div>

                <button
                  className="nav-button nav-button--left"
                  type="button"
                  aria-label="Previous month"
                  onClick={() => changeMonth(addMonths(activeMonth, -1))}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M14.75 5.5 8.25 12l6.5 6.5" />
                  </svg>
                </button>

                <div className="month-banner__title" id="calendar-title">
                  <h2>{monthNames[activeMonthIndex]}</h2>
                  <span>{activeYear}</span>
                </div>

                <button
                  className="nav-button nav-button--right"
                  type="button"
                  aria-label="Next month"
                  onClick={() => changeMonth(addMonths(activeMonth, 1))}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9.25 5.5 15.75 12l-6.5 6.5" />
                  </svg>
                </button>
              </header>

              <div className="calendar-grid">
                <div className="calendar-header">
                  {weekDays.map((weekDay) => (
                    <div key={weekDay} className="weekday">
                      {weekDay}
                    </div>
                  ))}
                </div>

                <div className="days-grid">
                  {calendarCells.map((cell) =>
                    cell.isEmpty ? (
                      <div key={cell.key} className="calendar-cell calendar-cell--empty" />
                    ) : (
                      <button
                        key={cell.key}
                        className={`calendar-cell${(dayTasks[getDayTasksKey(cell.dayNumber)]?.length || 0) > 0 ? ' calendar-cell--has-tasks' : ''}`}
                        onClick={() => openDayTaskModal(cell.dayNumber)}
                        type="button"
                        aria-label={`Add tasks for ${cell.dayNumber} ${monthNames[activeMonthIndex]} ${activeYear}`}
                      >
                        <span className="day-chip day-chip--soft">{cell.dayNumber}</span>
                        {(dayTasks[getDayTasksKey(cell.dayNumber)]?.length || 0) > 0 && (
                          <span className="day-task-indicators">
                            {Array.from({ length: Math.min(dayTasks[getDayTasksKey(cell.dayNumber)].length, 3) }).map((_, i) => (
                              <span key={i} className="day-task-dot" />
                            ))}
                          </span>
                        )}
                      </button>
                    ),
                  )}
                </div>

                <footer className="calendar-footer">
                  {urgentTasks.length > 0 ? (
                    <div className="urgent-tasks-grid">
                      {urgentTasks.map((item, index) => (
                        <div key={item.label} className="urgent-task-card" style={{ '--accent-color': item.color === 'accent' ? 'var(--accent)' : item.color === 'sky' ? 'var(--sky)' : item.color === 'mint' ? 'var(--mint)' : item.color === 'rose' ? 'var(--rose)' : '#c4a882' }}>
                          <div className="urgent-task-rank">{index + 1}</div>
                          <div className="urgent-task-info">
                            <span className="urgent-task-name">{item.label}</span>
                            <span className="urgent-task-time">{formatTimeLabel(item.time)}</span>
                          </div>
                          <div className="urgent-task-status"></div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="legend-empty">No urgent tasks</div>
                  )}
                </footer>
              </div>
            </div>

            <aside className="calendar-sidebar" aria-label="Month workspace">
              <div className="sidebar-tabs" role="tablist" aria-label="Workspace tabs">
                {sidebarTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    className={`sidebar-tab${
                      activeTab === tab.id ? ' sidebar-tab--active' : ''
                    }`}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    <TabIcon type={tab.icon} />
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {activeTab === 'notes' ? (
                <div className="sidebar-panel sidebar-panel--notes" role="tabpanel">
                  <div className="sidebar-panel__header sidebar-panel__header--notes">
                    <div>
                      <span className="sidebar-panel__eyebrow">
                        {isTodayInActiveMonth ? 'Current month notes' : 'Archived month notes'}
                      </span>
                      <strong>Notes</strong>
                    </div>

                    {!isEditingNote ? (
                      <div className="notes-header-actions">
                        <button
                          className={savedNoteLines.length > 0 ? 'edit-note-button' : 'add-note-button'}
                          type="button"
                          onClick={() => setIsEditingNote(true)}
                        >
                          {savedNoteLines.length > 0 ? 'Edit note' : 'Add note'}
                        </button>
                      </div>
                    ) : null}
                  </div>

                  <div className="notes-panel-body">
                    <div className="notes-panel-content">
                      {isEditingNote ? (
                        <>
                          <p className="notes-helper">
                            Keep one thought per line so this month stays easy to scan.
                          </p>
                          <textarea
                            ref={notesInputRef}
                            className="notes-input"
                            value={draftNote}
                            onChange={(event) => {
                              const nextValue = event.target.value
                              setNoteDrafts((currentDrafts) => ({
                                ...currentDrafts,
                                [activeMonthKey]: nextValue,
                              }))
                            }}
                            placeholder="Write reminders, goals, or quick ideas for this month."
                          />
                          <div className="note-actions">
                            <button
                              className="edit-note-button"
                              type="button"
                              onClick={handleCancelNote}
                            >
                              Cancel
                            </button>
                            <button
                              className="add-note-button"
                              type="button"
                              onClick={handleSaveNote}
                              disabled={!noteIsDirty}
                            >
                              Save note
                            </button>
                          </div>
                        </>
                      ) : savedNoteLines.length > 0 ? (
                        <>
                          <p className="notes-helper">
                            {savedNoteLines.length} saved line{savedNoteLines.length === 1 ? '' : 's'}
                          </p>
                          <ul className="notes-list">
                            {savedNoteLines.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        </>
                      ) : (
                        <div className="notes-empty-state">
                          <p>
                            Add quick reminders, revision points, or goals for {monthNames[activeMonthIndex]}.
                          </p>
                          <button
                            className="add-note-button"
                            type="button"
                            onClick={() => setIsEditingNote(true)}
                          >
                            Start notes
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="notes-streak-card" aria-label="Monthly day streak progress">
                      <div className="notes-streak-card__top">
                        <div className="notes-streak-card__title-wrap">
                          <span className="notes-streak-card__eyebrow">Live tracker</span>
                          <span className="notes-streak-card__title">LeetCode style month streak</span>
                        </div>
                        <span className="notes-streak-card__live" aria-label="Live update time">
                          Live {liveNowLabel}
                        </span>
                      </div>

                      <div className="notes-streak-metrics" aria-label="Monthly streak summary">
                        <div className="notes-streak-metric">
                          <span>Completed</span>
                          <strong>{completedMonthDays}</strong>
                        </div>
                        <div className="notes-streak-metric">
                          <span>Pending</span>
                          <strong>{pendingMonthDays}</strong>
                        </div>
                        <div className="notes-streak-metric">
                          <span>Completion</span>
                          <strong>{completionRate}%</strong>
                        </div>
                        <div className="notes-streak-metric">
                          <span>Current streak</span>
                          <strong>{currentStreak}d</strong>
                        </div>
                      </div>

                      <div className="notes-streak-weekdays" aria-hidden="true">
                        <span>SUN</span>
                        <span>MON</span>
                        <span>TUE</span>
                        <span>WED</span>
                        <span>THU</span>
                        <span>FRI</span>
                        <span>SAT</span>
                      </div>

                      <div className="notes-streak-grid" role="list">
                        {monthDayProgress.map((day) => (
                          <span
                            key={day.dateKey}
                            role="listitem"
                            className={`notes-streak-day${
                              day.isComplete
                                ? ' notes-streak-day--complete'
                                : ' notes-streak-day--missed'
                            }${day.dateKey === todayKey ? ' notes-streak-day--today' : ''}`}
                            title={`Day ${day.dayNumber}: ${
                              day.isComplete ? 'Completed' : 'Not completed'
                            }`}
                            aria-label={`Day ${day.dayNumber} status: ${
                              day.isComplete ? 'Completed' : 'Not completed'
                            }`}
                          >
                            <span>{day.dayNumber}</span>
                          </span>
                        ))}
                      </div>

                      <div className="notes-streak-legend" aria-label="Streak legend">
                        <span className="notes-streak-legend__item">
                          <i className="notes-streak-legend__swatch notes-streak-legend__swatch--complete" />
                          Solved
                        </span>
                        <span className="notes-streak-legend__item">
                          <i className="notes-streak-legend__swatch notes-streak-legend__swatch--missed" />
                          Unsolved
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {activeTab === 'plan' ? (
                <div className="sidebar-panel sidebar-panel--plan" role="tabpanel">
                  <div className="plan-panel-body">
                    <div className="plan-automation-card">
                      <div className="plan-automation-card__top">
                        <div>
                          <span className="sidebar-panel__eyebrow">{todayTaskStatusLabel}</span>
                          <strong>Monthly plan</strong>
                        </div>
                        <div className="plan-automation-card__actions">
                          <span
                            className={`automation-status-pill ${
                              savedPlanItems.length > 0
                                ? 'automation-status-pill--granted'
                                : 'automation-status-pill--default'
                            }`}
                          >
                            {savedPlanItems.length > 0 ? 'ready' : 'empty'}
                          </span>
                          <InfoPopover
                            label="Plan tips"
                            title="Plan workflow"
                            align="left"
                          >
                            Save tasks with times in the editor, then mark them open or done from this panel.
                          </InfoPopover>
                        </div>
                      </div>
                      <p>
                        {savedPlanItems.length > 0
                          ? `You have ${savedPlanItems.length} task${
                              savedPlanItems.length === 1 ? '' : 's'
                            } lined up for this month.`
                          : 'Set times for your key tasks to build a month plan and highlight urgent work.'}
                      </p>
                      <button className="plan-inline-action" type="button" onClick={openPlanEditor}>
                        {savedPlanItems.length > 0 ? 'Edit plan' : 'Create plan'}
                      </button>
                    </div>

                    {savedPlanItems.length > 0 ? (
                      <div className="plan-summary-list">
                        {savedPlanItems.map((item) => (
                          <div
                            key={`${item.kind}-${item.id}`}
                            className={`plan-summary-row plan-summary-row--${item.status}`}
                            title={item.statusLabel}
                          >
                            <div className="plan-summary-copy">
                              {item.completed ? (
                                <span className="plan-checkmark" aria-hidden="true">
                                  <svg viewBox="0 0 24 24" fill="none">
                                    <path
                                      d="M6.75 12.25 10.2 15.7l7.05-7.4"
                                      stroke="currentColor"
                                      strokeWidth="2.4"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                    />
                                  </svg>
                                </span>
                              ) : (
                                <span
                                  className={`plan-summary-dot plan-summary-dot--${item.tone}`}
                                  aria-hidden="true"
                                />
                              )}
                              <div className="plan-summary-meta">
                                <span className="plan-summary-name">{item.name}</span>
                                <span
                                  className={`plan-summary-time${
                                    item.status === 'overdue'
                                      ? ' time-overdue'
                                      : item.status === 'complete'
                                        ? ' time-complete'
                                        : ''
                                  }`}
                                >
                                  {formatTimeLabel(item.time)}
                                </span>
                                <Countdown time={item.time} active={!item.completed} />
                              </div>
                            </div>

                            <div className="plan-summary-actions">
                              <div className="plan-status-segmented" role="group">
                                <button
                                  type="button"
                                  className={`plan-status-segment plan-status-segment--open${
                                    !item.completed ? ' plan-status-segment--active' : ''
                                  }`}
                                  onClick={() => setSavedPlanItemCompletion(item, false)}
                                >
                                  Open
                                </button>
                                <button
                                  type="button"
                                  className={`plan-status-segment plan-status-segment--done${
                                    item.completed ? ' plan-status-segment--active' : ''
                                  }`}
                                  onClick={() => setSavedPlanItemCompletion(item, true)}
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="plan-empty-state">
                        <p>No plan saved for this month yet.</p>
                        <button className="plan-cta" type="button" onClick={openPlanEditor}>
                          Add your first plan
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {activeTab === 'range' ? (
                <div className="sidebar-panel sidebar-panel--plan" role="tabpanel">
                  <div className="plan-panel-body">
                    <div className="plan-automation-card range-overview-card">
                      <div className="plan-automation-card__top">
                        <div>
                          <span className="sidebar-panel__eyebrow">Window {monthWindowLabel}</span>
                          <strong>Task ranges</strong>
                        </div>
                        <div className="plan-automation-card__actions">
                          <span
                            className={`automation-status-pill ${
                              hasSavedRanges
                                ? 'automation-status-pill--granted'
                                : 'automation-status-pill--default'
                            }`}
                          >
                            {hasSavedRanges ? 'saved' : 'empty'}
                          </span>
                          <InfoPopover
                            label="Range tips"
                            title="Range workflow"
                            align="left"
                          >
                            Pick a start and end date for each focus area. Ranges can extend up to six months.
                          </InfoPopover>
                        </div>
                      </div>
                      <p>
                        {hasSavedRanges
                          ? `You have ${validSavedRangeItems.length} active range${
                              validSavedRangeItems.length === 1 ? '' : 's'
                            } saved for this month.`
                          : 'Create focus windows for skills and routines so the month has a clear rhythm.'}
                      </p>
                      <button className="plan-inline-action" type="button" onClick={openRangeEditor}>
                        {hasSavedRanges ? 'Edit ranges' : 'Create ranges'}
                      </button>
                    </div>

                    {hasSavedRanges ? (
                      <div className="range-cards">
                        {validSavedRangeItems.map((item) => (
                          <div key={`${item.name}-${item.start}-${item.end}`} className="range-card">
                            <div className="range-card__header">
                              <span
                                className={`range-card__dot plan-summary-dot--${item.tone}`}
                                aria-hidden="true"
                              />
                              <span className="range-card__name">{item.name}</span>
                            </div>
                            <div className="range-card__dates" title={item.label}>
                              <span className="range-card__date">
                                {getDayNumberFromDateValue(item.start) ?? '--'}
                              </span>
                              <span className="range-card__separator">to</span>
                              <span className="range-card__date">
                                {getDayNumberFromDateValue(item.end) ?? '--'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="plan-empty-state">
                        <p>No ranges saved for this month yet.</p>
                        <button className="plan-cta" type="button" onClick={openRangeEditor}>
                          Set focus ranges
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </aside>
          </article>
        </div>
      </section>

      <section className="features-section">
        <div className="features-shell">
          <div className="features-intro">
            <div>
              <span className="features-eyebrow">How It Works</span>
              <h3 className="features-title" id="features-title">
                One clear workflow for planning, tracking, and staying consistent
              </h3>
              <p className="features-lead">
                Everything stays inside one calendar workspace so you can move from quick capture
                to detailed planning without losing context.
              </p>
            </div>

            <div className="features-stats" aria-label="Workflow summary">
              <div className="features-stat">
                <strong>4</strong>
                <span>core flows</span>
              </div>
              <div className="features-stat">
                <strong>1</strong>
                <span>shared workspace</span>
              </div>
              <div className="features-stat">
                <strong>Daily</strong>
                <span>habit building</span>
              </div>
            </div>
          </div>

          <div className="features-grid">
            {featureSteps.map((feature) => (
              <article key={feature.id} className={`feature-card feature-card--${feature.tone}`}>
                <div className="feature-card__top">
                  <span className="feature-step">{feature.step}</span>
                  <span className={`feature-icon-wrap feature-icon-wrap--${feature.tone}`}>
                    <HowItWorksIcon type={feature.icon} />
                  </span>
                </div>
                <h4>{feature.title}</h4>
                <p>{feature.description}</p>
                <span className="feature-card__hint">{feature.hint}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="app-footer" aria-labelledby="footer-title">
        <div className="app-footer__shell">
          <div className="app-footer__brand app-footer__card">
            <h4 className="app-footer__logo" id="footer-title">
              TufTask<span>.</span>
            </h4>
            <p className="app-footer__description">
              One workspace to capture tasks, schedule focus, and keep your momentum clear every
              day.
            </p>
            <span className="app-footer__badge">Built for steady daily consistency</span>
          </div>

          <nav className="app-footer__links app-footer__card" aria-label="Footer quick links">
            <span className="app-footer__eyebrow">Quick links</span>
            <a href="#hero-space-title">Home</a>
            <a href="#calendar-title">Calendar</a>
            <a href="#features-title">How It Works</a>
          </nav>

          <div className="app-footer__cta app-footer__card">
            <span className="app-footer__eyebrow">Next step</span>
            <p>Ready to focus on your next task?</p>
            <a href="#calendar-title">Open monthly planner</a>
          </div>
        </div>

        <div className="app-footer__bottom">
          <p>&copy; {new Date().getFullYear()} TufTask. All rights reserved.</p>
          <p>Crafted with a warm, calm planning theme.</p>
        </div>
      </footer>

      {isPlanEditorOpen ? (
        <div
          className="planner-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closePlanEditor()
            }
          }}
        >
          <div
            className="planner-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-editor-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="planner-modal__header">
              <div>
                <h3 id="plan-editor-title">Task plan</h3>
                <p>
                  {monthNames[activeMonthIndex]} {activeYear} - select presets, add custom tasks
                  with name and time, then save.
                </p>
              </div>
              <button className="planner-close" type="button" onClick={closePlanEditor}>
                Close
              </button>
            </header>

            <div className="planner-modal__body">
              <div className="planner-section">
                <span className="planner-section__label">Choose tasks</span>
                <div className="planner-task-grid">
                  {planPresetTasks.map((taskName) => (
                    <button
                      key={taskName}
                      type="button"
                      className={`planner-task-card${
                        planDraft.tasks[taskName] ? ' planner-task-card--active' : ''
                      }`}
                      onClick={() => togglePlanTask(taskName)}
                    >
                      {taskName}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`planner-task-card planner-task-card--custom${
                      customPlanPanelOpen ? ' planner-task-card--active' : ''
                    }`}
                    onClick={() => setCustomPlanPanelOpen((open) => !open)}
                  >
                    Custom task
                  </button>
                </div>
                {customPlanPanelOpen ? (
                  <div className="planner-custom-task-panel">
                    <p className="planner-custom-task-panel__hint">
                      Add your own line item with a name and time. You can add several.
                    </p>
                    <div className="planner-custom-task-panel__fields">
                      <label className="planner-field planner-field--inline">
                        <span className="planner-field__label">Task name</span>
                        <input
                          className="planner-field__input"
                          value={customPlanNameInput}
                          onChange={(event) => setCustomPlanNameInput(event.target.value)}
                          placeholder="e.g. Team sync"
                          maxLength={80}
                          autoComplete="off"
                        />
                      </label>
                      <label className="planner-field planner-field--inline">
                        <span className="planner-field__label">Time</span>
                        <input
                          type="time"
                          className="planner-field__input"
                          value={customPlanTimeInput}
                          onChange={(event) => setCustomPlanTimeInput(event.target.value)}
                        />
                      </label>
                      <button
                        className="plan-inline-action planner-custom-task-panel__add"
                        type="button"
                        onClick={addCustomTaskFromForm}
                        disabled={!customPlanNameInput.trim()}
                      >
                        Add to plan
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {planDraftItems.length > 0 ? (
                <div className="planner-section">
                  <span className="planner-section__label">Times</span>
                  <div className="planner-plan-list">
                    {planDraftItems.map((item) => (
                      <div
                        key={`${item.kind}-${item.id}`}
                        className={`planner-plan-row planner-plan-row--${item.status}`}
                      >
                        <div className="planner-plan-row__title">
                          <span
                            className={`plan-summary-dot plan-summary-dot--${item.tone}`}
                            aria-hidden="true"
                          />
                          {item.name}
                        </div>
                        <div className="planner-plan-row__controls">
                          <label className="planner-time-field">
                            <span>Time</span>
                            <input
                              type="time"
                              value={item.time}
                              onChange={(event) =>
                                item.kind === 'preset'
                                  ? updatePlanTime(item.name, event.target.value)
                                  : updateCustomPlanTime(item.id, event.target.value)
                              }
                            />
                          </label>
                          <span className="planner-time-preview">{formatTimeLabel(item.time)}</span>
                          <button
                            type="button"
                            className={`plan-status-toggle plan-status-toggle--${
                              item.status === 'complete' ? 'complete' : 'pending'
                            }`}
                            onClick={() => togglePlanDraftItemCompletion(item)}
                          >
                            {getPlanButtonLabel(item.status)}
                          </button>
                          <button
                            type="button"
                            className="planner-remove"
                            onClick={() => removePlanDraftItem(item)}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="planner-empty-message">Select at least one task above.</p>
              )}

              {planHasMissingTimes && planDraftItems.length > 0 ? (
                <p className="planner-empty-message planner-empty-message--warning">
                  Set a time for every selected task before saving.
                </p>
              ) : null}
            </div>

            <footer className="planner-modal__footer">
              <button className="secondary-action" type="button" onClick={closePlanEditor}>
                Cancel
              </button>
              <button
                className="primary-action"
                type="button"
                onClick={handleSavePlan}
                disabled={!isPlanReadyToSave}
              >
                Save plan
              </button>
            </footer>
          </div>
        </div>
      ) : null}

{isDayTaskModalOpen && (
        <div 
          className="planner-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDayTaskModal()
          }}
        >
          <div className="planner-modal">
            <header className="planner-modal__header">
              <div>
                <h3 id="day-task-modal-title">Tasks for Day {selectedDay}</h3>
                <p>{monthNames[activeMonthIndex]} {activeYear} - add tasks for this day</p>
              </div>
              <button className="planner-close" type="button" onClick={closeDayTaskModal}>
                Close
              </button>
            </header>

            <div className="planner-modal__body">
              <div className="day-task-input-row">
                <input
                  type="text"
                  className="planner-field__input day-task-text-input"
                  value={dayTaskInput}
                  onChange={(e) => setDayTaskInput(e.target.value)}
                  placeholder="Add a task for this day..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && dayTaskInput.trim()) {
                      addDayTask(taskAssignedDate)
                    }
                  }}
                  autoFocus
                />
                <button
                  type="button"
                  className="primary-action day-task-add-btn"
                  onClick={() => {
                    if (dayTaskInput.trim()) {
                      addDayTask(taskAssignedDate)
                    }
                  }}
                  disabled={!dayTaskInput.trim()}
                >
                  Add
                </button>
              </div>

              <div className="day-task-list">
                {getCurrentDayTasks().length === 0 ? (
                  <p className="planner-empty-message">No tasks for this day. Add one above!</p>
                ) : (
                  getCurrentDayTasks().map((task) => {
                    const locked = isTaskLocked(task.assignedDate)
                    return (
                      <div
                        key={task.id}
                        className={`day-task-item ${task.completed ? 'day-task-item--completed' : ''} ${locked ? 'day-task-item--locked' : ''}`}
                      >
                        <label className="day-task-checkbox">
                          <input
                            type="checkbox"
                            checked={task.completed}
                            onChange={() => toggleDayTaskCompletion(task.id, task.assignedDate)}
                            disabled={locked}
                          />
                          <span className="day-task-checkmark" />
                        </label>
                        <div className="day-task-content">
                          <span className="day-task-text">{task.text}</span>
                          <span className="day-task-due-date">
                            {locked ? (
                              <span className="task-locked-label">Locked</span>
                            ) : (
                              <span className="task-ready-label">Ready</span>
                            )}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="planner-remove day-task-remove"
                          onClick={() => removeDayTask(task.id)}
                        >
                          Remove
                        </button>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {isRangeEditorOpen && (
        <div
          className="planner-modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeRangeEditor()
            }
          }}
        >
          <div
            className="planner-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="range-editor-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="planner-modal__header">
              <div>
                <h3 id="range-editor-title">Task Range</h3>
                <p>
                  {monthNames[activeMonthIndex]} {activeYear} - set start and end dates for each task to plan your focus periods.
                </p>
              </div>
              <button className="planner-close" type="button" onClick={closeRangeEditor}>
                Close
              </button>
            </header>

            <div className="planner-modal__body">
              <div className="planner-section">
                <span className="planner-section__label">Select Tasks</span>
                <div className="planner-task-grid">
                  {rangePresetTasks.map((taskName) => (
                    <button
                      key={taskName}
                      type="button"
                      className={`planner-task-card planner-task-card--range ${
                        rangeDraft.tasks[taskName] ? 'planner-task-card--active' : ''
                      }`}
                      onClick={() => toggleRangeTask(taskName)}
                    >
                      <span
                        className={`plan-summary-dot plan-summary-dot--${taskToneByName[taskName]}`}
                      />
                      {taskName}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`planner-task-card planner-task-card--custom planner-task-card--range ${
                      customRangePanelOpen ? 'planner-task-card--active' : ''
                    }`}
                    onClick={() => setCustomRangePanelOpen((open) => !open)}
                  >
                    + Add Custom
                  </button>
                </div>
              </div>

              {customRangePanelOpen ? (
                <div className="planner-custom-task-panel">
                  <p className="planner-custom-task-panel__hint">
                    Add a custom task name and it will appear in the list below.
                  </p>
                  <div className="planner-custom-task-panel__fields">
                    <div className="planner-field planner-field--inline">
                      <input
                        type="text"
                        className="planner-field__input"
                        value={customRangeNameInput}
                        onChange={(e) => setCustomRangeNameInput(e.target.value)}
                        placeholder="e.g., Gym, Food, Reading"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && customRangeNameInput.trim()) {
                            addCustomRangeFromForm()
                          }
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      className="plan-inline-action planner-custom-task-panel__add"
                      onClick={() => {
                        if (customRangeNameInput.trim()) {
                          addCustomRangeFromForm()
                        }
                      }}
                      disabled={!customRangeNameInput.trim()}
                    >
                      Add
                    </button>
                  </div>
                </div>
              ) : null}

              {rangeDraftItems.length > 0 ? (
                <div className="planner-section">
                  <span className="planner-section__label">Set Date Ranges</span>
                  <div className="planner-plan-list">
                    {rangeDraftItems.map((item) => {
                      const rangeData = rangeDraft.tasks[item.name] || rangeDraft.customRanges?.find(c => c.name === item.name)
                      return (
                        <div key={item.name} className="planner-plan-row range-plan-row">
                          <div className="planner-plan-row__title">
                            <span
                              className={`plan-summary-dot plan-summary-dot--${item.tone}`}
                            />
                            {item.name}
                          </div>
                          <div className="range-plan-controls">
                            <div className="range-date-grid">
                              <div className="range-date-field">
                                <span>Start</span>
                                <input
                                  type="date"
                                  min={monthBoundaryDates.min}
                                  max={sixMonthMaxDate}
                                  value={rangeData?.start || ''}
                                  onChange={(event) =>
                                    updateRangeDate(item.name, 'start', event.target.value)
                                  }
                                />
                              </div>
                              <div className="range-date-field">
                                <span>End</span>
                                <input
                                  type="date"
                                  min={monthBoundaryDates.min}
                                  max={sixMonthMaxDate}
                                  value={rangeData?.end || ''}
                                  onChange={(event) =>
                                    updateRangeDate(item.name, 'end', event.target.value)
                                  }
                                />
                              </div>
                            </div>
                            <span className={`range-status-badge ${item.isValid ? 'valid' : 'invalid'}`}>
                              {item.isValid ? item.label : 'Set range'}
                            </span>
                            <button
                              type="button"
                              className="planner-remove"
                              onClick={() => removeRangeTask(item.name)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <p className="planner-empty-message">Select at least one task above.</p>
              )}

              {rangeHasInvalidDates && rangeDraftItems.length > 0 ? (
                <p className="planner-empty-message planner-empty-message--warning">
                  Set valid date ranges within 6 months to continue.
                </p>
              ) : null}
            </div>

            <footer className="planner-modal__footer">
              <button className="secondary-action" type="button" onClick={closeRangeEditor}>
                Cancel
              </button>
              <button
                className="primary-action"
                type="button"
                onClick={handleSaveRanges}
                disabled={!isRangeReadyToSave}
              >
                Save ranges
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  )
}

function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="shimmer-container">
        <div className="shimmer-card">
          <div className="shimmer-header">
            <div className="shimmer shimmer-logo" />
            <div className="shimmer shimmer-badge" />
          </div>
          <div className="shimmer-content">
            <div className="shimmer shimmer-title" />
            <div className="shimmer shimmer-text" />
            <div className="shimmer shimmer-text shimmer-text--short" />
          </div>
          <div className="shimmer-grid">
            {Array.from({ length: 7 }).map((_, i) => (
              <div key={i} className="shimmer shimmer-cell" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Login />
  }

  return <AppContent />
}

export default App
