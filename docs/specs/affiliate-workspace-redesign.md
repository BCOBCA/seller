# Seller Affiliate workspace redesign

Match the supplied screenshot: compact icon heading and primary Add action; four tinted summary cards; peach commission notice; pill tabs; desktop sidebar status/rate filters; product search/category/sort toolbar; selectable product table with image/name/category, price, commission, status and real edit/history actions; numbered paging with range count. Mobile stacks the filters and product cards without overflow.

Preserve shop funding semantics: seller pays commission costs, platform sponsorship is separate. Four summary tiles retain both settled and pending shop costs (main value + caption). No invented trend data. Keep the existing details explanation available behind an expandable notice. Keep enrollment, bulk edits, audit history, order and commission tabs, loading/errors/empty states, suspension protections and page size20.

Implementation: summary/notice; product browser + controls; integrate existing screen logic; server sort by newest enrollment/name ascending/effective selling price using existing CatalogQuery.Sort values; focused UI/query/ownership-sort regression; typecheck/lint and browser verification. No schema changes, dependencies or real financial mutations.
