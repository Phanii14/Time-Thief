export const CATEGORIES = [
  'Studying',
  'Work',
  'Exercise',
  'Sleep',
  'Social Media',
  'Entertainment',
  'Travel',
  'Eating',
  'Personal',
  'Other',
];

export const ACTIVITY_TYPES = [
  { value: 'productive', label: 'Productive' },
  { value: 'personal', label: 'Personal' },
  { value: 'leisure', label: 'Leisure' },
];

export const CATEGORY_META = {
  Studying: {
    color: '#8b5cf6',
    badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
    defaultType: 'productive',
  },
  Work: {
    color: '#6366f1',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    defaultType: 'productive',
  },
  Exercise: {
    color: '#10b981',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    defaultType: 'productive',
  },
  Sleep: {
    color: '#3b82f6',
    badge: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
    defaultType: 'personal',
  },
  'Social Media': {
    color: '#f43f5e',
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    defaultType: 'leisure',
  },
  Entertainment: {
    color: '#f59e0b',
    badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    defaultType: 'leisure',
  },
  Travel: {
    color: '#06b6d4',
    badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
    defaultType: 'personal',
  },
  Eating: {
    color: '#84cc16',
    badge: 'bg-lime-500/15 text-lime-300 border-lime-500/30',
    defaultType: 'personal',
  },
  Personal: {
    color: '#a855f7',
    badge: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    defaultType: 'personal',
  },
  Other: {
    color: '#64748b',
    badge: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
    defaultType: 'personal',
  },
};

export const COMMON_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Dubai',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];
