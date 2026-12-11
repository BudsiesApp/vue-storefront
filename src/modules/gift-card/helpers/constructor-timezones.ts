export interface ConstructorTimezoneOption {
  value: string,
  label: string
}

export function canonicalTimezone (zone: string): string | undefined {
  try {
    return new Intl.DateTimeFormat('en', { timeZone: zone }).resolvedOptions().timeZone;
  } catch (_) {
    return undefined;
  }
}

export function normalizeConstructorTimezone (options: ConstructorTimezoneOption[], zone?: string): string {
  if (zone && options.some(option => option.value === zone)) {
    return zone;
  }
  const canonical = zone ? canonicalTimezone(zone) : undefined;
  if (!canonical) {
    return '';
  }
  return options.find(option => canonicalTimezone(option.value) === canonical)?.value || '';
}

/** Christmas is offered until the configured delivery time has passed in every offered zone. */
export function constructorSeasonYear (options: ConstructorTimezoneOption[], time: string, now: Date, seasonYear?: number): number | undefined {
  for (const { value } of options) {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: value, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(now);
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value || '';
    const year = Number(get('year'));
    const local = `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')}`;
    if ((seasonYear === undefined || year === seasonYear) && local >= `${year}-10-25 00:00` && local < `${year}-12-25 ${time}`) return year;
  }
  return undefined;
}

export function christmasDeliveryAvailable (options: ConstructorTimezoneOption[], time: string, now: Date, seasonYear?: number): boolean {
  return constructorSeasonYear(options, time, now, seasonYear) !== undefined;
}

export function constructorToday (zone: string, now: Date): string {
  if (!zone) return '';
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function validConstructorDate (date: string, zone: string, now: Date): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !zone) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date && date >= constructorToday(zone, now);
}

/** Magento's HH:mm delivery time as a short 12-hour label: 07:00 → 7am, 13:30 → 1:30pm. */
export function formatConstructorDeliveryTime (time: string): string {
  const [hour, minute] = time.split(':').map(Number);
  const suffix = hour < 12 ? 'am' : 'pm';
  return `${hour % 12 || 12}${minute ? `:${String(minute).padStart(2, '0')}` : ''}${suffix}`;
}

/** The Creativity Kit still ships by Christmas when ordered from October 25 through December 15, US Eastern. */
export function creativityKitInSeason (now: Date): boolean {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', month: '2-digit', day: '2-digit' }).format(now);
  return date >= '10-25' && date <= '12-15';
}
