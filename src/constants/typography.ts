/**
 * CareSync typography scale.
 *
 * Class strings are shared by reusable components and pages so headings, body
 * copy, labels and error messages stay consistent. See `docs/design-system.md`.
 */
export const TYPOGRAPHY = {
  /** One h1 per page. */
  pageTitle: "font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl",
  /** Supporting sentence under a page title. */
  pageDescription: "max-w-2xl text-base leading-7 text-muted-foreground",
  /** h2 for major page sections. */
  sectionTitle: "font-heading text-lg font-semibold tracking-tight text-foreground sm:text-xl",
  /** Muted sentence under a section heading. */
  sectionDescription: "max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base",
  /** h3 for cards and compact panels. */
  cardTitle: "font-heading text-base font-semibold tracking-tight text-foreground",
  /** Default reading copy. */
  body: "text-sm leading-6 text-foreground sm:text-base sm:leading-7",
  /** Secondary copy, hints and descriptions. */
  supporting: "text-sm leading-6 text-muted-foreground",
  /** Small metadata and captions. */
  caption: "text-xs leading-5 text-muted-foreground",
  /** Uppercase accent label above headings. */
  eyebrow: "text-xs font-semibold tracking-wider text-primary-strong uppercase",
  /** Form labels and compact control text. */
  label: "text-sm leading-none font-medium text-foreground",
  /** Validation and inline error copy. */
  error: "text-sm leading-5 font-medium text-destructive",
} as const;

export type TypographyKey = keyof typeof TYPOGRAPHY;
