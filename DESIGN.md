# DESIGN.md --- MSB Standard & UI Skill Orchestration

This document defines the mandatory UI and design standards for the
entire project.

All UI implementation, modification, and refactoring tasks MUST follow
these rules.

------------------------------------------------------------------------

## 1. Rule Hierarchy

When designing or implementing UI, follow this priority order:

1.  **MSB Brand Identity** --- Colors, typography, logo, and brand
    standards are non-negotiable.
2.  **UI Unslop Rules** --- Fix typography, chart/graph rendering,
    spacing inconsistencies, text overflow, and broken layouts.
3.  **Impeccable Layout** --- Ensure balanced composition, consistent
    grids, proper spacing, and visual hierarchy.
4.  **UI UX Pro Max** --- Use only its recommended page structures and
    templates that fit the business requirements. NEVER apply its
    default colors, fonts, or branding over MSB standards.

If any recommendations conflict, the higher-priority rule always wins.

------------------------------------------------------------------------

## 2. MSB Brand Identity (Strict Standards)

### 2.1. MSB Logo

-   Always use the official MSB logo asset available in the project.
-   Maintain a minimum clear space around the logo equal to the height
    of the letter "M".
-   Never recolor, stretch, distort, add shadows, or alter the logo.
-   Never place the logo on a low-contrast background.
-   Standard header logo height: 32px--40px.
-   Align the logo horizontally with the main navigation and header
    content.

### 2.2. MSB Color Palette

Use the following colors consistently throughout the application.

  -----------------------------------------------------------------------
  Token                   Color                   Usage
  ----------------------- ----------------------- -----------------------
  Primary Brand           `#F36F21`               Primary CTA, active
                                                  states, important
                                                  highlights

  Primary Hover           `#D95B12`               Hover and pressed
                                                  states

  Secondary Accent        `#E31837`               Important warnings and
                                                  selected brand accents

  Main Canvas             `#F8F9FA` / `#FFFFFF`   Main application
                                                  background

  Card Surface            `#FFFFFF`               Cards, panels, dialogs

  Border                  `#E5E7EB`               Subtle borders and
                                                  dividers

  Primary Text            `#111827`               Main headings and
                                                  content

  Secondary Text          `#4B5563`               Supporting information

  Muted Text              `#9CA3AF`               Placeholders and
                                                  secondary labels

  Neutral Chart           `#64748B`               Neutral chart series

  Blue Chart              `#1E3A8A`               Additional chart series
                                                  when needed
  -----------------------------------------------------------------------

Rules: - Do not introduce unrelated purple, green, or blue palettes from
external templates. - Use semantic colors for success, warning, error,
and informational states where necessary, while maintaining consistency
with the MSB brand. - Do not use MSB red or orange indiscriminately.
Apply them according to their intended meaning. - Maintain sufficient
contrast between text, backgrounds, borders, and interactive elements. -
Prefer a clean, bright, professional banking interface.

### 2.3. Typography

Allowed primary font families:

-   `Inter`
-   `Plus Jakarta Sans`
-   `Be Vietnam Pro`

Rules: - Use a font that fully supports Vietnamese characters and
diacritics. - Never use fonts that cause Vietnamese accent marks to
shift, overlap, or misalign. - Maintain consistent font weights and line
heights across headings, body text, labels, and tables. - Financial
figures, currency values, percentages, and numeric table columns MUST
use:

`font-variant-numeric: tabular-nums;`

------------------------------------------------------------------------

## 3. Layout & Spacing Standards

### 3.1. Container & Grid

-   Recommended desktop content max-width: `1280px`.
-   Center the main content container when appropriate.
-   Desktop horizontal padding: `24px`.
-   Mobile horizontal padding: `16px`.
-   Adapt the layout to the actual application shell and existing
    navigation structure.
-   Do not force a fixed max-width when a full-width data table, graph,
    or workspace requires more space.

### 3.2. Spacing System (8pt Grid)

Use consistent spacing values:

-   `8px`
-   `12px`
-   `16px`
-   `24px`
-   `32px`
-   `48px`

Avoid arbitrary spacing values unless required by a specific component
or existing design convention.

### 3.3. Cards & Alignment

-   Cards in the same row should have consistent heights when their
    content structure allows it.
-   Use consistent internal padding for cards at the same hierarchy
    level: `20px` or `24px`.
-   Align CTAs at the bottom of cards in the same row.
-   Maintain consistent gaps between card content, headings,
    descriptions, and actions.
-   Avoid unnecessary nested cards and excessive borders.

### 3.4. Tables & Data-Dense Interfaces

-   Keep table headers, rows, and columns consistently aligned.
-   Prevent text clipping, overlapping, and unnecessary wrapping.
-   Use clear visual hierarchy between primary and secondary
    information.
-   Align numeric values consistently.
-   Keep row actions and interactive controls visually consistent.
-   For detail panels and drawers, maintain clear separation between the
    main list and selected-item details.
-   Preserve existing table interactions, sorting, filtering, selection,
    and pagination where applicable.

### 3.5. Responsive Layout

-   Ensure the interface remains usable on different screen sizes.
-   Prevent horizontal overflow unless it is intentionally required for
    data-dense tables.
-   Keep primary actions accessible.
-   Adapt multi-column layouts into appropriate responsive structures
    instead of simply shrinking all elements.

------------------------------------------------------------------------

## 4. Charts & Knowledge Graph Standards

### 4.1. Charts

Use only the approved MSB chart palette:

-   Orange: `#F36F21`
-   Red: `#E31837`
-   Neutral Gray: `#64748B`
-   Dark Blue: `#1E3A8A`

Rules: - Axis labels and legends must never overlap. - Format large
numbers compactly where appropriate, e.g. `10tr`, `1.5tỷ`, `10M`,
`1.5B`. - Define an appropriate chart container height, for example
`280px`. - Prevent chart clipping, distortion, and overflow. - Ensure
tooltips and data labels remain readable. - Use color, labels, and
legends together to distinguish data series. Do not rely on color alone.

### 4.2. Knowledge Graph

-   Ensure nodes, edges, labels, and relationship directions are
    rendered correctly.
-   Prevent overlapping labels and unreadable node text.
-   Maintain sufficient spacing between nodes.
-   Ensure graph controls, zoom, pan, and filters remain usable.
-   Distinguish different node and relationship types through consistent
    visual encoding.
-   Provide clear legends where multiple entity or relationship types
    exist.
-   Prevent graph content from overflowing or being clipped by its
    container.
-   Preserve graph interactions and business logic.

------------------------------------------------------------------------

## 5. Component & Interaction Consistency

-   Reuse existing project components and design tokens whenever
    possible.
-   Follow existing interaction patterns for buttons, inputs, dropdowns,
    tabs, drawers, dialogs, and tooltips.
-   Maintain consistent button sizes, border radii, and interaction
    states.
-   Primary actions must be visually distinguishable from secondary
    actions.
-   Disabled controls must look clearly disabled and must not appear
    interactive.
-   Provide appropriate hover, focus, active, loading, empty, success,
    and error states.
-   Do not introduce unnecessary animations or decorative elements.
-   Ensure all interactive controls have meaningful behavior.

------------------------------------------------------------------------

## 6. Existing Product Logic Preservation

This is an existing enterprise application. UI improvements must not
unintentionally change product behavior.

Before modifying a screen:

1.  Inspect the existing implementation.
2.  Understand its current fields, data structures, interactions, and
    business rules.
3.  Identify exactly which UI elements the user wants to change.
4.  Preserve all unrelated functionality.

Unless explicitly requested: - Do not remove existing fields or
actions. - Do not change validation rules. - Do not change API
integrations or data models. - Do not change permissions or access
control. - Do not change workflows or status transitions. - Do not
redesign unrelated screens. - Do not replace existing functionality with
static mock data.

When a requested UI change requires a potential business logic change,
clarify or explicitly report the impact instead of silently changing it.

------------------------------------------------------------------------

## 7. Mandatory UI Self-Review Checklist

Before reporting any UI task as completed, review all items below.

### 7.1. Vietnamese Typography

-   Are all Vietnamese characters and diacritics rendered correctly?
-   Are there any font fallback issues or misaligned accent marks?
-   Are line heights and text baselines consistent?

### 7.2. MSB Brand Compliance

-   Are all colors consistent with the approved MSB palette?
-   Are there any unintended purple, green, or default template colors?
-   Is the official MSB logo used correctly?
-   Is the logo proportion and clear space respected?

### 7.3. Spacing & Alignment

-   Are gaps consistent with the defined spacing system?
-   Are cards, tables, forms, and panels properly aligned?
-   Are card heights and paddings consistent where applicable?
-   Are buttons and actions aligned correctly?

### 7.4. Charts & Knowledge Graph

-   Are charts and graphs rendered correctly?
-   Are labels, legends, nodes, and edges readable?
-   Is any text clipped or overlapping?
-   Are numeric values formatted and aligned correctly?

### 7.5. Layout & Responsiveness

-   Is there any text overflow or broken layout?
-   Are dialogs, drawers, and panels displayed correctly?
-   Does the layout adapt appropriately to different screen sizes?
-   Are all interactive controls usable?

### 7.6. Product Logic Preservation

-   Are all existing features and actions preserved?
-   Are existing fields, validation rules, and business logic unchanged?
-   Have unrelated screens or workflows remained untouched?

**Do not report the UI task as complete until all applicable checklist
items have been reviewed and issues have been fixed.**

------------------------------------------------------------------------

## 8. Final Principle

The goal is to create a consistent, polished, enterprise-grade MSB
interface.

Every screen must feel like part of the same product: - Consistent MSB
branding. - Consistent typography and spacing. - Clear information
hierarchy. - Reliable charts, tables, and Knowledge Graph
visualization. - Predictable interactions. - No unnecessary redesign or
loss of existing functionality.
