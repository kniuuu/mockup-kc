# Project Rules & UI Workflow

## 1. Mandatory Design System Compliance

-   Before creating, modifying, or refactoring any UI, you MUST read and
    follow the root `DESIGN.md`.
-   Treat `DESIGN.md` as the single source of truth for the project's UI
    and design standards.
-   Never introduce design decisions that conflict with `DESIGN.md`.
-   If an existing implementation conflicts with `DESIGN.md`, follow
    `DESIGN.md` unless the user explicitly requests otherwise.
-   Do not modify `DESIGN.md` unless explicitly requested by the user.

## 2. UI Design Skills Orchestration

When the relevant UI skills are available, apply them in this order:

1.  **ui-ux-pro-max**
    -   Select the most appropriate page structure, layout, and UI
        template based on the business requirements.
    -   Use its structural and UX recommendations only.
    -   Ignore its default colors, fonts, and branding styles.
2.  **impeccable**
    -   Refine layout balance, spacing, alignment, visual hierarchy, and
        grid consistency.
    -   Ensure the interface feels polished and professional.
3.  **ui-unslop**
    -   Audit and fix Vietnamese typography issues, inconsistent
        spacing, text overflow, broken layouts, chart/graph rendering
        issues, and inconsistent components.
    -   Ensure all colors, typography, and logos follow the MSB
        standards defined in `DESIGN.md`.

Do not claim to have used a skill if it is unavailable.

## 3. Preserve Existing Product Logic

-   Understand the existing screen, components, data structures, and
    business logic before making changes.
-   Preserve existing functionality, fields, validation rules,
    interactions, and workflows unless the user explicitly requests a
    functional change.
-   Do not remove or invent features without explicit approval.
-   Prefer modifying existing components and patterns over rebuilding
    unrelated parts.
-   Keep changes within the scope of the user's request.
-   Do not redesign unrelated screens or navigation.

## 4. Mandatory UI Self-Review

After implementing UI code and before reporting completion:

-   Re-read the "Mandatory UI Self-Review Checklist" section in
    `DESIGN.md`.
-   Verify the implementation against every applicable checklist item.
-   Fix identified issues before considering the task complete.
-   If any requirement cannot be satisfied, clearly report the
    limitation.

## 5. Completion Report

When finished, briefly report: - What UI changes were implemented. -
Which existing features and business logic were preserved. - Whether the
`DESIGN.md` checklist was completed. - Any remaining issues or
limitations.
