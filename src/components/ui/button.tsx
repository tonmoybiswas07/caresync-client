import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

/**
 * CareSync button.
 *
 * Solid fills use the `-strong` brand shades because the base primary
 * (#0D9488) does not reach 4.5:1 contrast with white text for small labels.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/30 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary-strong text-primary-foreground shadow-xs hover:bg-primary-stronger active:bg-primary-stronger",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary-strong active:bg-secondary-strong",
        outline:
          "border-input bg-card text-foreground hover:bg-muted active:bg-muted aria-expanded:bg-muted",
        ghost: "text-foreground hover:bg-muted active:bg-muted aria-expanded:bg-muted",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive-strong active:bg-destructive-strong",
        "destructive-outline":
          "border-destructive/40 bg-card text-destructive-strong hover:bg-destructive-subtle active:bg-destructive-subtle",
        link: "text-primary-strong underline-offset-4 hover:underline",
      },
      size: {
        xs: "h-8 gap-1.5 rounded-md px-2.5 text-xs",
        sm: "h-9 gap-1.5 px-3 text-sm",
        default: "h-10 gap-2 px-4 text-sm",
        lg: "h-11 gap-2 px-5 text-[0.9375rem]",
        icon: "size-10",
        "icon-sm": "size-8",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
