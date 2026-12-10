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
export function christmasDeliveryAvailable (options: ConstructorTimezoneOption[], time: string, now: Date): boolean {
  return options.some(({ value }) => {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: value, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(now);
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value || '';
    return `${get('month')}-${get('day')} ${get('hour')}:${get('minute')}` < `12-25 ${time}`;
  });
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
