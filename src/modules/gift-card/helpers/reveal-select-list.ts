// On its first open the shared select scrolls the page to the selected option before it sizes,
// and on mobile flips, its list. Once the list is in place, return the page to where it was and
// move it only as far as the selected option and the whole list need.
export function revealOpenSelectList (event: Event): void {
  const select = event.currentTarget as HTMLElement;
  const pageTop = window.scrollY;

  requestAnimationFrame(() => {
    const trigger = select.querySelector('[role="combobox"]');
    if (trigger?.getAttribute('aria-expanded') !== 'true') return;

    window.scrollTo(window.scrollX, pageTop);
    const optionId = trigger.getAttribute('aria-activedescendant');
    if (optionId) document.getElementById(optionId)?.scrollIntoView({ block: 'nearest' });
    select.querySelector('.sf-select__dropdown')?.scrollIntoView({ block: 'nearest' });
  });
}
