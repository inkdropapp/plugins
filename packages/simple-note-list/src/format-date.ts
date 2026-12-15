type TimeStep = {
  unit: Intl.RelativeTimeFormatUnit
  /** How many of this unit make one of the next larger unit. */
  amountPerNextUnit: number
}

const TIME_STEPS: ReadonlyArray<TimeStep> = [
  { unit: 'second', amountPerNextUnit: 60 },
  { unit: 'minute', amountPerNextUnit: 60 },
  { unit: 'hour', amountPerNextUnit: 24 },
  { unit: 'day', amountPerNextUnit: Number.POSITIVE_INFINITY }
]

const MILLISECONDS_PER_SECOND = 1000

const SECONDS_PER_MINUTE = 60

const durationFormatters = new Map<string, Intl.NumberFormat>()
const relativeTimeFormatters = new Map<string, Intl.RelativeTimeFormat>()

/**
 * Formats how long ago a timestamp is in a compact form, such as "5m", "3h" or "12d". Days are
 * the largest unit. Less than a minute, and a timestamp in the future, is "now".
 *
 * @param timestamp - The moment to describe, in milliseconds
 * @param now - The moment to measure from, in milliseconds
 * @param locale - A BCP 47 language tag
 * @returns The formatted time that has passed
 */
export function formatElapsedTime(timestamp: number, now: number, locale: string): string {
  const elapsedSeconds = (now - timestamp) / MILLISECONDS_PER_SECOND
  if (elapsedSeconds < SECONDS_PER_MINUTE) {
    return relativeTimeFormatterFor(locale).format(0, 'second')
  }
  const { amount, unit } = largestUnitFor(elapsedSeconds)
  return durationFormatterFor(locale, unit).format(amount)
}

/**
 * Formats a timestamp as `YYYY-MM-DD` in the local time zone.
 *
 * @param timestamp - The moment to format, in milliseconds
 * @returns The formatted date
 */
export function formatLocalDate(timestamp: number): string {
  const local = new Date(timestamp)
  return [local.getFullYear(), local.getMonth() + 1, local.getDate()]
    .map(part => String(part).padStart(2, '0'))
    .join('-')
}

function largestUnitFor(seconds: number): { amount: number; unit: Intl.RelativeTimeFormatUnit } {
  let amount = seconds
  for (const step of TIME_STEPS) {
    if (amount < step.amountPerNextUnit) {
      return { amount: Math.trunc(amount), unit: step.unit }
    }
    amount /= step.amountPerNextUnit
  }
  return { amount: Math.trunc(amount), unit: 'day' }
}

function durationFormatterFor(
  locale: string,
  unit: Intl.RelativeTimeFormatUnit
): Intl.NumberFormat {
  const cacheKey = `${locale}:${unit}`
  const cached = durationFormatters.get(cacheKey)
  if (cached) {
    return cached
  }
  const formatter = new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'narrow' })
  durationFormatters.set(cacheKey, formatter)
  return formatter
}

function relativeTimeFormatterFor(locale: string): Intl.RelativeTimeFormat {
  const cached = relativeTimeFormatters.get(locale)
  if (cached) {
    return cached
  }
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  relativeTimeFormatters.set(locale, formatter)
  return formatter
}
