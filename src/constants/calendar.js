export const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const monthNames = [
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

export const sidebarTabs = [
  { id: 'notes', label: 'Notes', icon: 'note' },
  { id: 'plan', label: 'Plan', icon: 'plan' },
  { id: 'range', label: 'Range', icon: 'range' },
]

export const legendItems = [
  { label: 'DSA Mastery', color: 'accent', target: '0/6d' },
  { label: 'Web Development', color: 'sky', target: '0/5d' },
  { label: 'Reading', color: 'mint', target: '0/5d' },
]

const getUserId = () => {
  if (typeof window === 'undefined') return 'default'
  try {
    const user = JSON.parse(window.localStorage.getItem('firebase-user'))
    return user?.uid?.slice(0, 8) || 'default'
  } catch {
    return 'default'
  }
}

export const getStorageKey = (baseKey) => `${baseKey}-${getUserId()}`

export const getNotesStorageKey = () => getStorageKey('tuftask-notes')
export const getPlanStorageKey = () => getStorageKey('tuftask-plans')
export const getRangeStorageKey = () => getStorageKey('tuftask-ranges')
export const getDayTasksStorageKey = () => getStorageKey('tuftask-tasks')

export const taskCatalog = [
  'DSA Mastery',
  'Web Development',
  'System Design',
  'Reading',
  'Exercise',
  'Custom Task',
]

export const taskToneByName = {
  'DSA Mastery': 'accent',
  'Web Development': 'sky',
  'System Design': 'mocha',
  Reading: 'mint',
  Exercise: 'rose',
  'Custom Task': 'sand',
}

