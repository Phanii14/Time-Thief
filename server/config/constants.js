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

export const ACTIVITY_TYPES = ['productive', 'personal', 'leisure'];

export const GOAL_FREQUENCIES = ['daily', 'weekly'];
export const GOAL_TYPES = ['target', 'limit'];

export const CATEGORY_DEFAULT_TYPE = {
  Studying: 'productive',
  Work: 'productive',
  Exercise: 'productive',
  Sleep: 'personal',
  'Social Media': 'leisure',
  Entertainment: 'leisure',
  Travel: 'personal',
  Eating: 'personal',
  Personal: 'personal',
  Other: 'personal',
};

export const UNPRODUCTIVE_CATEGORIES = new Set(['Social Media', 'Entertainment']);
export const SECONDS_IN_DAY = 86400;
