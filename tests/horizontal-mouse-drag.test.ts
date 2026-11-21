import { describe, expect, it } from 'vitest';
import { enableHorizontalMouseDrag } from '../src/components/horizontal-mouse-drag';

function fixture() {
  const document = new EventTarget();
  const element = Object.assign(new EventTarget(), { ownerDocument: document, style: { cursor: '', userSelect: '' }, scrollLeft: 0, scrollWidth: 1000, clientWidth: 400 }) as unknown as HTMLElement;
  const mouse = (target: EventTarget, type: string, x: number, button = 0, detail = 1) => {
    const event = Object.assign(new Event(type, { cancelable: true }), { clientX: x, button, detail });
    target.dispatchEvent(event); return event;
  };
  return { element, document, mouse };
}
describe('horizontal mouse dragging', () => {
  it('scrolls on drag and suppresses its click without blocking a later click or keyboard activation', () => {
    const { element, document, mouse } = fixture(); const cleanup = enableHorizontalMouseDrag(element);
    mouse(element, 'mousedown', 300); mouse(document, 'mousemove', 100); mouse(document, 'mouseup', 100);
    expect(element.scrollLeft).toBe(200);
    expect(mouse(element, 'click', 100, 0, 0).defaultPrevented).toBe(false);
    expect(mouse(element, 'click', 100).defaultPrevented).toBe(true);
    mouse(element, 'mousedown', 100); mouse(document, 'mousemove', 98); mouse(document, 'mouseup', 98);
    expect(mouse(element, 'click', 98).defaultPrevented).toBe(false);
    expect(element.scrollLeft).toBe(200); cleanup();
  });
  it('ignores other mouse buttons and removes listeners and styles on cleanup', () => {
    const { element, document, mouse } = fixture(); const cleanup = enableHorizontalMouseDrag(element);
    mouse(element, 'mousedown', 300, 2); mouse(document, 'mousemove', 100);
    expect(element.scrollLeft).toBe(0);
    mouse(element, 'mousedown', 300); cleanup(); mouse(document, 'mousemove', 100);
    expect(element.scrollLeft).toBe(0); expect(element.style.cursor).toBe(''); expect(element.style.userSelect).toBe('');
  });
  it('does not intercept clicks when content fits', () => {
    const { element, document, mouse } = fixture(); element.scrollLeft = 0;
    Object.defineProperty(element, 'scrollWidth', { value: 400 });
    const cleanup = enableHorizontalMouseDrag(element);
    mouse(element, 'mousedown', 300); mouse(document, 'mousemove', 100); mouse(document, 'mouseup', 100);
    expect(element.scrollLeft).toBe(0); expect(mouse(element, 'click', 100).defaultPrevented).toBe(false); cleanup();
  });
});
