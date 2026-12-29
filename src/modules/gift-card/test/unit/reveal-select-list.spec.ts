import { revealOpenSelectList } from '../../helpers/reveal-select-list';

describe('revealOpenSelectList', () => {
  let select: HTMLElement;
  let scrolled: string[];

  beforeEach(() => {
    document.body.innerHTML = `
      <div class="sf-select">
        <div role="combobox" aria-expanded="false" aria-activedescendant="option-2"></div>
        <div class="sf-select__dropdown"><ul><li id="option-1"></li><li id="option-2"></li></ul></div>
      </div>`;
    select = document.querySelector('.sf-select') as HTMLElement;
    scrolled = [];
    HTMLElement.prototype.scrollIntoView = jest.fn(function (this: HTMLElement) {
      scrolled.push(this.id || this.className);
    });
    window.scrollTo = jest.fn() as any;
  });

  afterEach(() => jest.restoreAllMocks());

  function open (opened: boolean) {
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'currentTarget', { value: select });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => {
      select.querySelector('[role="combobox"]')?.setAttribute('aria-expanded', String(opened));
      Object.defineProperty(window, 'scrollY', { configurable: true, value: 2000 });
      callback(0);
      return 0;
    });
    revealOpenSelectList(event);
  }

  it('returns the page to where it was, then shows the selected option and the whole list', () => {
    open(true);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 500);
    expect(scrolled).toEqual(['option-2', 'sf-select__dropdown']);
  });

  it('leaves the page alone when the click closed the list', () => {
    open(false);
    expect(window.scrollTo).not.toHaveBeenCalled();
    expect(scrolled).toEqual([]);
  });
});
