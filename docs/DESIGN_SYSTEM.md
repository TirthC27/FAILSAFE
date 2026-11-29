# FAILSAFE design system

The UI gives operators a quiet place to compare versions, read evidence, and review changes. The Design Lab establishes the visual and interaction rules for future pages.

## Interaction principles

- Keep a familiar anchor during a transformation. The allocation row keeps its icon, label, and trigger while its details expand underneath. This adapts the spatial continuity of Toolbar Morph.
- Attach feedback to the control that caused it. A slider thumb follows its value, the selected segment moves between positions, and a tooltip emerges beside its trigger. Spatial Tooltip and Graph Slider inform proximity and precision.
- Give sensitive actions a deliberate second step. The confirmation asks what will be saved and moves focus to Cancel. It restores focus after completion or dismissal. The explicit commitment is informed by Hold Enter to confirm. [Rauno Freiberg’s Craft](https://rauno.me/craft)
- Keep operational status readable in text. The geometric marks reinforce the six states, and the offset planes sit in a captioned study outside the workbench. [Motion for React](https://motion.dev/) · [Animate UI](https://animate-ui.com/)

## Color

The component CSS owns the tokens. The dark palette is the default. The light preview uses the same semantic roles.

| Role | Dark | Light | Usage |
| --- | --- | --- | --- |
| Canvas | `#111111` | `#F4F3F0` | Main page |
| Surface | `#202020` | `#FFFEFA` | Workbench sections |
| Elevated | `#292B30` | `#E8EAF0` | Selection, tooltip, confirmation |
| Inset | `#17181A` | `#EEEDE9` | Input wells and inspector rows |
| Primary text | `#E8E8E8` | `#20232B` | Titles, values, primary labels |
| Secondary text | `#B2B4BB` | `#4D5361` | Descriptive copy and field labels |
| Muted text | `#969AA5` | `#555D6E` | Metadata and captions |
| Divider | `#383A41` | `#D3D4D8` | Decorative borders and separators |
| Control outline | `#6E727F` | `#777F8D` | Interactive boundaries |
| Hover surface | `#2D3038` | `#EBEEF3` | Hovered rows and controls |
| Accent | `#969FBA` | `#4B587A` | Focus rings, emphasis, primary fill |
| Accent ink | `#161921` | `#FFFFFF` | Text on accent fill |
| Risk | `#B76E6E` | `#9F4747` | Risk palette and accents |
| Error text | `#E6A0A0` | `#853939` | Failure and error messages |
| Success | `#93BA9F` | `#326447` | Confirmed outcomes |
| Warning | `#D4B383` | `#75551F` | Paused and blocked states |
| Disabled | `#81848D` | `#767A83` | Inactive controls |

Use a 4.5:1 minimum contrast ratio for normal text and 3:1 for large text and essential UI boundaries. Use the accent ring for focus and the stronger control outline for boundaries where shape communicates affordance. Give risk, success, and warning a visible label or icon. Preserve these checks when placing text on a new surface.

Primary, secondary, muted, accent, error, success and warning text across the four main surfaces measures at least 5.03:1 in dark and 5.50:1 in light. Primary button text measures 6.66:1 in dark and 7.06:1 in light.

## Typography and layout

- Use self-hosted Geist Sans for navigation, headings and prose, and Geist Mono with tabular figures for trace IDs, timestamps and metrics. Fall back to system sans and monospace during font load.
- Set display headings at 52–108 px with tight tracking, section headings at 20–29 px, panel headings at 16 px, and body copy at 13–17 px. Reserve 10–12 px type for concise metadata and captions.
- Use 8 px for related items, 16 px for control groups, 24 px for panel padding, and 32–52 px between larger sections. The page frame has fluid 20–60 px gutters and a 1280 px maximum.
- Use 1 px rules, 6–9 px control and inspector radii, 12 px panel radii, and a 16 px outer radius. Add depth with inset and elevated fills. Reserve shadows for overlays that need separation.
- Use a display heading and one short introduction at page level. Group a task's controls within one section, then use borders and whitespace to distinguish related evidence. Keep the inspection trigger above its details and let content flow below it. Wrap long IDs and allow horizontal scrolling inside JSON blocks.
- For future application shells, use a 224–264 px desktop navigation rail and collapse it into a labelled drawer when content needs the space. The Lab uses Streamlit’s existing navigation and adjusts to the width available inside it.
- At 680 px of component width, stack the hero and workbench. At 480 px, stack the smaller workbench panels and type specimens, and tighten the gutters.

## Motion

| Interaction | Preset |
| --- | --- |
| Hover | Surface and text change on the target |
| Press | Scale to 0.976 with a 560 stiffness / 38 damping spring |
| Enter, exit and short text reveals | 180 ms ease-out with up to 5 px of movement when direction matters |
| Layout and expansion | 340 stiffness / 35 damping, with an opacity transition on contents |
| Precision feedback | 440 stiffness / 42 damping on the rendered thumb and fill. The value updates directly from the native input |
| Numerical change | 240 ms transition between complete formatted samples. Each visible number derives from an actual supplied value |
| Outcome feedback | Label and geometric mark first, with a short 220 ms emphasis |
| Decorative study | One 1.2 second sequence on mount, with manual replay |

Use springs for direct manipulation and changes with a spatial relationship. Use short opacity changes for entering information. Reserve the subtle repeating symbol treatment for the running state, and keep all animations out of the Python callback path. System reduced motion removes translation, scaling, easing, and looping from the previews. The Lab toggle provides the same behavior on demand.

## Primitives

| Primitive | Contract |
| --- | --- |
| Morphing container | A keyboard-operable disclosure with a stable trigger and interruptible body transition |
| Animated number | An actual sample formatted as integer, percentage, currency, tokens, or milliseconds. Percentage values use a 0–100 scale |
| Precision slider | A native bounded range input with a visual spring and exact keyboard increments. Changes are local by default |
| Segmented control | A native radio group for a single selection with a moving selection indicator |
| Expandable inspector | A disclosure for labelled metadata and structured JSON, rendered as text |
| Spatial tooltip | A short, contextual description for hover and focus, dismissible with Escape |
| Execution status | Idle, running, paused, completed, blocked, or failed. Supply a state from evidence in operational contexts |
| Confirmation control | A prompt with a distinct confirm action and a cancellation path. Authorization and verification remain responsibilities of the calling workflow |
