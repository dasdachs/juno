import { addDays, differenceInCalendarDays } from 'date-fns';
import type { CycleData, CyclePrediction, UserProfile } from './types';

/** A start supplied at setup or restored, rather than built from daily logs. */
export const isSuppliedStart = (cycle: CycleData) => !cycle.derived?.start;

// ============================================
// CONSTANTS
// ============================================

const DEFAULT_CYCLE_LENGTH = 28;
const DEFAULT_PERIOD_LENGTH = 5;

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Values are ordered oldest first. Each older value gets two-thirds
 * the weight of the value after it.
 */
function calculateWeightedAverage(values: number[]): number {
  if (values.length === 0) return 0;
  if (values.length === 1) return values[0];

  const weights = values.map((_, i) => Math.pow(1.5, i - (values.length - 1)));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const weightedSum = values.reduce((sum, val, i) => sum + val * weights[i], 0);

  return Math.round(weightedSum / totalWeight);
}

/**
 * Calculate standard deviation for confidence assessment
 */
function calculateStdDev(values: number[]): number {
  if (values.length < 2) return 0;

  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map((v) => Math.pow(v - mean, 2));
  const variance = squaredDiffs.reduce((a, b) => a + b, 0) / values.length;

  return Math.sqrt(variance);
}

/**
 * Determine confidence level based on data quality
 */
function determineConfidence(
  cycleCount: number,
  stdDev: number
): 'low' | 'medium' | 'high' {
  if (cycleCount >= 6 && stdDev < 2) {
    return 'high';
  }
  if (cycleCount >= 3 && stdDev < 4) {
    return 'medium';
  }
  return 'low';
}

// ============================================
// MAIN PREDICTION FUNCTIONS
// ============================================

export interface PredictionInput {
  cycles: CycleData[];
  profile: UserProfile;
}

/**
 * Predict the next menstrual cycle based on historical data
 *
 * Algorithm:
 * 1. Uses up to 12 of the most recent completed cycles
 * 2. Applies weighted moving average with recency bias
 * 3. Calculates confidence based on cycle consistency
 */
export function predictNextCycle(input: PredictionInput): CyclePrediction | null {
  const { profile } = input;
  const cycles = [...input.cycles].sort((a, b) => a.startDate - b.startDate);
  const currentCycle = cycles[cycles.length - 1];
  if (!currentCycle) {
    return null;
  }

  // Filter cycles with valid cycle lengths and get most recent
  const completedCycles = cycles
    .filter((c) => c.cycleLength && c.cycleLength > 0)
    .slice(-12);

  // Get cycle and period lengths
  const cycleLengths = completedCycles.map((c) => c.cycleLength!);
  const periodLengths = completedCycles
    .filter((c) => c.periodLength && c.periodLength > 0)
    .map((c) => c.periodLength!);

  // Calculate averages with fallbacks
  const avgCycleLength =
    cycleLengths.length > 0
      ? calculateWeightedAverage(cycleLengths)
      : profile.averageCycleLength || DEFAULT_CYCLE_LENGTH;

  const avgPeriodLength =
    periodLengths.length > 0
      ? calculateWeightedAverage(periodLengths)
      : profile.averagePeriodLength || DEFAULT_PERIOD_LENGTH;

  const nextPeriodStart = startOfDay(addDays(currentCycle.startDate, avgCycleLength).getTime());
  const nextPeriodEnd = startOfDay(addDays(nextPeriodStart, avgPeriodLength).getTime());

  // Determine confidence
  const stdDev = calculateStdDev(cycleLengths);
  const confidence = determineConfidence(completedCycles.length, stdDev);

  return {
    nextPeriodStart,
    nextPeriodEnd,
    cycleLength: avgCycleLength,
    periodLength: avgPeriodLength,
    confidence,
    basedOnCycles: completedCycles.length,
  };
}

/**
 * Get the current day of the cycle (1-indexed)
 */
export function getCurrentCycleDay(cycleStartDate: number, today = Date.now()): number {
  return getCycleDayForDate(today, cycleStartDate);
}

/**
 * Get days until the estimated start, with negative days for a past estimate.
 */
export function getDaysUntilNextPeriod(
  currentCycleStart: number,
  avgCycleLength: number,
  today = Date.now()
): number {
  return differenceInCalendarDays(addDays(currentCycleStart, avgCycleLength), today);
}

/**
 * Check if a given date falls within the predicted period
 */
export function isDateInPredictedPeriod(
  date: number,
  prediction: CyclePrediction
): boolean {
  const dateStart = startOfDay(date);
  const periodStart = startOfDay(prediction.nextPeriodStart);
  const periodEnd = startOfDay(prediction.nextPeriodEnd);

  return dateStart >= periodStart && dateStart < periodEnd;
}

/**
 * Get the cycle day for a specific date
 */
export function getCycleDayForDate(
  date: number,
  cycleStartDate: number
): number {
  return differenceInCalendarDays(date, cycleStartDate) + 1;
}

// ============================================
// DATE UTILITIES
// ============================================

/**
 * Get the start of day (midnight) for a timestamp
 */
export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/**
 * Check if two timestamps are on the same day
 */
export function isSameDay(timestamp1: number, timestamp2: number): boolean {
  return startOfDay(timestamp1) === startOfDay(timestamp2);
}

/**
 * Get date range for a month (first day to last day)
 */
export function getMonthDateRange(
  year: number,
  month: number
): { start: number; end: number } {
  const start = new Date(year, month, 1).getTime();
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999).getTime();
  return { start, end };
}

/**
 * Calculate statistics for cycle history
 */
export interface CycleStatistics {
  averageCycleLength: number;
  averagePeriodLength: number;
  shortestCycle: number;
  longestCycle: number;
  cycleLengthVariation: number;
  totalCyclesTracked: number;
}

export function calculateCycleStatistics(cycles: CycleData[]): CycleStatistics | null {
  const completedCycles = cycles
    .filter((c) => c.cycleLength && c.cycleLength > 0)
    .sort((a, b) => a.startDate - b.startDate);

  if (completedCycles.length === 0) {
    return null;
  }

  const cycleLengths = completedCycles.map((c) => c.cycleLength!);
  const periodLengths = completedCycles
    .filter((c) => c.periodLength && c.periodLength > 0)
    .map((c) => c.periodLength!);

  const avgCycleLength = calculateWeightedAverage(cycleLengths);
  const avgPeriodLength =
    periodLengths.length > 0
      ? calculateWeightedAverage(periodLengths)
      : DEFAULT_PERIOD_LENGTH;

  return {
    averageCycleLength: avgCycleLength,
    averagePeriodLength: avgPeriodLength,
    shortestCycle: Math.min(...cycleLengths),
    longestCycle: Math.max(...cycleLengths),
    cycleLengthVariation: calculateStdDev(cycleLengths),
    totalCyclesTracked: completedCycles.length,
  };
}
