export function enableHorizontalMouseDrag(element: HTMLElement) {
  const document = element.ownerDocument;
  const originalCursor = element.style.cursor;
  const originalSelection = element.style.userSelect;
  let active = false;
  let dragged = false;
  let startX = 0;
  let startScroll = 0;
  const down = (event: MouseEvent) => {
    if (event.button !== 0 || element.scrollWidth <= element.clientWidth) return;
    active = true; dragged = false; startX = event.clientX; startScroll = element.scrollLeft;
    element.style.cursor = 'grabbing'; element.style.userSelect = 'none';
  };
  const move = (event: MouseEvent) => {
    if (!active) return;
    const distance = startX - event.clientX;
    if (Math.abs(distance) > 4) dragged = true;
    if (!dragged) return;
    event.preventDefault(); element.scrollLeft = startScroll + distance;
  };
  const up = () => { active = false; element.style.cursor = 'grab'; element.style.userSelect = originalSelection; };
  const click = (event: MouseEvent) => {
    if (!dragged || event.detail === 0) return;
    event.preventDefault(); event.stopImmediatePropagation(); dragged = false;
  };
  element.style.cursor = 'grab';
  element.addEventListener('mousedown', down);
  element.addEventListener('click', click, true);
  document.addEventListener('mousemove', move);
  document.addEventListener('mouseup', up);
  return () => {
    element.removeEventListener('mousedown', down);
    element.removeEventListener('click', click, true);
    document.removeEventListener('mousemove', move);
    document.removeEventListener('mouseup', up);
    element.style.cursor = originalCursor; element.style.userSelect = originalSelection;
  };
}
