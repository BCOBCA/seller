# Overview — reference-specific overrides

The user's supplied Seller dashboard image overrides the generated master palette,
marketing layout suggestions, font recommendations, and icon recommendations.
Preserve the existing React Native stack and Lucide icon family; add no dependency.

- Red business banner (#DC2938), white text, lightweight vector shop illustration.
- White panels on cool off-white (#F5F5FA); soft borders, restrained shadows.
- Four semantic metrics: red orders, blue shipping, green completion, orange returns.
- Existing system typography; 16–18px section headers, 40px revenue, tabular figures.
- 4/8px spacing rhythm, 12–16px panel gaps, 12–14px corner radii.
- Two chart/task columns at 760px+, stacked below; 2x2 metrics below 760px.
- Six shortcuts on desktop, 3x2 on mobile. Unsupported actions show disabled/Sắp có.
- One scoped horizontal table region on narrow screens; no page overflow.
- Native Pressable semantics and pressed feedback, visible keyboard focus, labels
  for icon controls, real empty states. Chart labels adapt to available width.
- 7/30-day filtering changes actual order metrics and revenue; no fictional data.

The current overview is light theme only. Do not introduce a theme switch or global
brand/font changes as part of this page redesign.
