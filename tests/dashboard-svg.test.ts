import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { RevenueArtwork } from '../src/components/dashboard/RevenueArtwork';
import { RevenueChart, StatusChart } from '../src/components/dashboard/RevenueChart';

vi.mock('react-native', () => ({
  Platform: { OS: 'web' },
  StyleSheet: { create: (styles: unknown) => styles, absoluteFill: {} },
  View: ({ children }: { children: React.ReactNode }) => React.createElement('div', null, children),
  Pressable: ({ children }: { children: React.ReactNode }) => React.createElement('button', null, children),
  Text: ({ children }: { children: React.ReactNode }) => React.createElement('span', null, children),
}));

// SVG web shapes forward remaining props to DOM elements, including `accessible`.
vi.mock('react-native-svg', () => ({
  default: 'svg', Circle: 'circle', Defs: 'defs', G: 'g',
  LinearGradient: 'linearGradient', Line: 'line', Path: 'path', Rect: 'rect', Stop: 'stop', Text: 'text',
}));
vi.mock('lucide-react-native', () => ({ ChartNoAxesCombined: () => null, ChevronLeft: () => null, ChevronRight: () => null, ArrowRight: () => null }));

it('renders decorative dashboard SVGs hidden from screen readers without DOM warnings', () => {
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const markup = renderToStaticMarkup(React.createElement(React.Fragment, null,
      React.createElement(RevenueArtwork),
      React.createElement(RevenueChart, { days: [
        { date: '2026-11-13', revenue: 0 },
        { date: '2026-11-14', revenue: 100000 },
        { date: '2026-11-15', revenue: 0 },
      ] }),
      React.createElement(StatusChart, { statuses: [{ key: 'completed', label: 'Hoàn thành', count: 2 }], onSelect: () => {} }),
    ));
    expect(errors.mock.calls).toEqual([]);
    expect(markup.match(/<svg\b[^>]*aria-hidden="true"/g)).toHaveLength(3);
    expect(markup).not.toMatch(/\saccessible=/);
  } finally {
    errors.mockRestore();
  }
});
