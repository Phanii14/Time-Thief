import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compute24HourBreakdown,
  computeDaySummary,
  computeRangeAnalytics,
  computeTimeThiefReport,
} from '../services/analyticsService.js';
import { enrichGoalsWithProgress } from '../services/goalService.js';
import { getDayWindow } from '../utils/timeUtils.js';

test('computeDaySummary clips midnight-crossing activities and never double-counts overlaps', () => {
  const dayWindow = getDayWindow('2026-11-30', 'UTC');
  const activities = [
    // Crosses midnight: 2 hours in 2026-11-30 (22:00 - 24:00)
    {
      id: 'a1',
      title: 'Night Sleep',
      category: 'Sleep',
      activity_type: 'personal',
      start_time: '2026-11-30T22:00:00.000Z',
      end_time: '2026-12-01T06:00:00.000Z',
    },
    // Study 09:00 - 12:00 (3h)
    {
      id: 'a2',
      title: 'Algorithms Study',
      category: 'Studying',
      activity_type: 'productive',
      start_time: '2026-11-30T09:00:00.000Z',
      end_time: '2026-11-30T12:00:00.000Z',
    },
    // Overlapping Social Media 11:00 - 13:00 (only 12:00-13:00 should be newly counted = 1h)
    {
      id: 'a3',
      title: 'Scrolling Reels',
      category: 'Social Media',
      activity_type: 'leisure',
      start_time: '2026-11-30T11:00:00.000Z',
      end_time: '2026-11-30T13:00:00.000Z',
    },
  ];

  const summary = computeDaySummary(activities, dayWindow, 8, 'UTC');
  assert.equal(summary.totalTrackedHours, 6); // 2h + 3h + 1h = 6h, NOT 7h
  assert.equal(summary.productiveHours, 3);
  assert.equal(summary.unproductiveHours, 1);
  assert.equal(summary.unallocatedHours, 18);
  assert.equal(summary.productivityPercentage, 50);
});

test('compute24HourBreakdown reconciles strictly to 24 hours', () => {
  const dayWindow = getDayWindow('2026-11-30', 'UTC');
  const activities = [
    {
      id: '1',
      title: 'Sleep',
      category: 'Sleep',
      activity_type: 'personal',
      start_time: '2026-11-30T00:00:00.000Z',
      end_time: '2026-11-30T07:30:00.000Z',
    },
    {
      id: '2',
      title: 'Deep Work',
      category: 'Work',
      activity_type: 'productive',
      start_time: '2026-11-30T09:00:00.000Z',
      end_time: '2026-11-30T13:00:00.000Z',
    },
    {
      id: '3',
      title: 'Gym',
      category: 'Exercise',
      activity_type: 'productive',
      start_time: '2026-11-30T18:00:00.000Z',
      end_time: '2026-11-30T19:00:00.000Z',
    },
  ];

  const result = compute24HourBreakdown(activities, dayWindow, 'UTC');
  assert.equal(result.totalReconciledHours, 24);
  assert.equal(result.trackedHours, 12.5);
  assert.equal(result.untrackedHours, 11.5);

  const totalBucketSeconds = result.breakdown.reduce((acc, b) => acc + b.seconds, 0);
  assert.equal(totalBucketSeconds, 86400);
});

test('computeTimeThiefReport generates insights purely from actual records', () => {
  const now = new Date('2026-12-01T12:00:00.000Z');
  const activities = [
    // Last week Studying: 5 hours
    {
      id: 'p1',
      title: 'Prev Study',
      category: 'Studying',
      activity_type: 'productive',
      start_time: '2026-11-22T10:00:00.000Z',
      end_time: '2026-11-22T15:00:00.000Z',
    },
    // This week Studying: 4 hours (-20%)
    {
      id: 'c1',
      title: 'Current Study',
      category: 'Studying',
      activity_type: 'productive',
      start_time: '2026-11-30T09:00:00.000Z',
      end_time: '2026-11-30T13:00:00.000Z',
    },
    // This week Social Media: 2 hours
    {
      id: 'c2',
      title: 'Twitter & YouTube Shorts',
      category: 'Social Media',
      activity_type: 'leisure',
      start_time: '2026-11-30T21:00:00.000Z',
      end_time: '2026-11-30T23:00:00.000Z',
    },
  ];

  const report = computeTimeThiefReport(activities, now, 'UTC');
  assert.equal(report.hasEnoughData, true);
  assert.equal(report.summary.thisWeekHours, 6);

  const messages = report.insights.map((i) => i.message).join(' | ');
  assert.match(messages, /2 hours on Social Media this week/);
  assert.match(messages, /studying time decreased by 20%/);
  assert.match(messages, /Monday/);

  // Empty data produces no fabricated insights
  const emptyReport = computeTimeThiefReport([], now, 'UTC');
  assert.equal(emptyReport.hasEnoughData, false);
  assert.equal(emptyReport.insights.length, 0);
});

test('enrichGoalsWithProgress calculates target/limit progress and daily streaks', () => {
  const now = new Date('2026-12-01T18:00:00.000Z');
  const goals = [
    {
      id: 'g1',
      title: 'Study 2h daily',
      category: 'Studying',
      goal_type: 'target',
      target_duration_seconds: 7200,
      frequency: 'daily',
    },
    {
      id: 'g2',
      title: 'Limit Social Media to 1h',
      category: 'Social Media',
      goal_type: 'limit',
      target_duration_seconds: 3600,
      frequency: 'daily',
    },
  ];

  const activities = [
    // Yesterday: 2h Study
    {
      id: 'a1',
      category: 'Studying',
      activity_type: 'productive',
      start_time: '2026-11-30T10:00:00.000Z',
      end_time: '2026-11-30T12:00:00.000Z',
    },
    // Today: 2.5h Study, 1.5h Social Media (exceeds 1h limit)
    {
      id: 'a2',
      category: 'Studying',
      activity_type: 'productive',
      start_time: '2026-12-01T09:00:00.000Z',
      end_time: '2026-12-01T11:30:00.000Z',
    },
    {
      id: 'a3',
      category: 'Social Media',
      activity_type: 'leisure',
      start_time: '2026-12-01T13:00:00.000Z',
      end_time: '2026-12-01T14:30:00.000Z',
    },
  ];

  const enriched = enrichGoalsWithProgress(goals, activities, now, 'UTC');
  const studyGoal = enriched.find((g) => g.id === 'g1');
  const socialGoal = enriched.find((g) => g.id === 'g2');

  assert.equal(studyGoal.progress_percentage, 100);
  assert.equal(studyGoal.is_completed, true);
  assert.equal(studyGoal.streak, 2);

  assert.equal(socialGoal.is_exceeded, true);
  assert.equal(socialGoal.progress_percentage, 150);
  assert.equal(socialGoal.is_completed, false);
});

test('computeRangeAnalytics aggregates multi-day averages and most-used category', () => {
  const activities = [
    {
      id: '1',
      category: 'Work',
      activity_type: 'productive',
      start_time: '2026-11-30T09:00:00.000Z',
      end_time: '2026-11-30T13:00:00.000Z',
    },
    {
      id: '2',
      category: 'Entertainment',
      activity_type: 'leisure',
      start_time: '2026-12-01T20:00:00.000Z',
      end_time: '2026-12-01T22:00:00.000Z',
    },
  ];

  const analytics = computeRangeAnalytics(
    activities,
    '2026-11-30',
    '2026-12-01',
    'UTC',
    ['Entertainment']
  );

  assert.equal(analytics.dayCount, 2);
  assert.equal(analytics.totalTrackedHours, 6);
  assert.equal(analytics.averageDailyTrackedHours, 3);
  assert.equal(analytics.wasteHours, 2);
  assert.equal(analytics.mostUsedCategory.category, 'Work');
});
