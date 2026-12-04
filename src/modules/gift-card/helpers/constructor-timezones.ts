export interface ConstructorTimezoneOption {
  value: string,
  label: string
}

function canonicalTimezone (zone: string): string | undefined {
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
