# TaskCalendar TODO

## 1. Current Priorities

### 1.1 Notes Panel UX Stabilization
- [ ] Keep the notes panel height fixed per breakpoint (desktop/tablet/mobile).
- [ ] Ensure notes text area/list always scrolls inside the panel.
- [ ] Prevent notes content from increasing overall page height.
- [ ] Keep streak card visually anchored at the bottom of notes panel.
- [ ] Verify no extra empty space appears below streak section.

### 1.2 Urgent Tasks Row Alignment
- [ ] Keep urgent tasks in a clean single horizontal row where possible.
- [ ] Add controlled horizontal scrolling fallback on narrow widths.
- [ ] Ensure all urgent task cards have consistent heights.
- [ ] Align urgent task row baseline with notes panel visual rhythm.

### 1.3 Calendar + Sidebar Height Consistency
- [ ] Keep left calendar panel and right sidebar visually balanced.
- [ ] Avoid clipping calendar cells or footer task chips.
- [ ] Avoid overflow caused by nested flex/grid conflicts.

## 2. UI Polish Backlog

### 2.1 Header and Branding
- [ ] Review logo icon size and spacing at small screen widths.
- [ ] Ensure header text does not wrap awkwardly.
- [ ] Keep profile/sign-out controls aligned and responsive.

### 2.2 Notes Readability
- [ ] Normalize notes list line-height and bullet spacing.
- [ ] Improve scrollbar contrast for notes list.
- [ ] Add subtle divider between notes area and streak card.

### 2.3 Streak Card Visual Consistency
- [ ] Keep metric cards equal height.
- [ ] Ensure weekday labels and day grid align consistently.
- [ ] Keep legend compact without overlap at small widths.

## 3. Technical Cleanup

### 3.1 CSS Refactor
- [ ] Remove duplicate/legacy style blocks for header/logo.
- [ ] Consolidate repeated rules for notes panel classes.
- [ ] Group breakpoint-specific overrides together.
- [ ] Add comments for complex layout constraints.

### 3.2 Component Boundaries
- [ ] Extract notes panel into dedicated component.
- [ ] Extract streak card into dedicated component.
- [ ] Extract urgent tasks row into dedicated component.

### 3.3 State and Data Structure
- [ ] Move storage key constants into one config file.
- [ ] Add helper utils for month/day key formatting.
- [ ] Keep note/plan/range normalization utilities unit-testable.

## 4. Quality and Testing

### 4.1 Manual Test Checklist
- [ ] Desktop: notes panel scrolls and does not stretch page.
- [ ] Tablet: notes and streak alignment remains stable.
- [ ] Mobile: fixed notes section remains usable and scrollable.
- [ ] Empty notes state renders without layout jump.
- [ ] Large notes content does not break streak position.

### 4.2 Automated Validation
- [ ] Add lint script verification to pre-commit checks.
- [ ] Add snapshot test for notes panel structure.
- [ ] Add visual regression checklist for key breakpoints.

## 5. Performance and Accessibility

### 5.1 Performance
- [ ] Minimize layout thrashing from dynamic height updates.
- [ ] Audit heavy box-shadow/gradient usage on low-end devices.

### 5.2 Accessibility
- [ ] Ensure all scrollable regions are keyboard accessible.
- [ ] Ensure tab order for notes actions is logical.
- [ ] Verify contrast for text and controls in notes/streak panel.
- [ ] Ensure icon-only controls have clear accessible labels.

## 6. Release Readiness
- [ ] Run final build: `npm run build`.
- [ ] Run dev smoke test: `npm run dev`.
- [ ] Verify no console errors in major screens.
- [ ] Final cross-browser check (Chrome, Edge, Firefox).

## 7. Notes
- Keep this file updated after each layout/style change.
- Mark completed tasks with `[x]` and include date in commit message.
