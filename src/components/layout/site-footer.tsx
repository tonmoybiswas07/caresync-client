import { Logo } from "@/components/shared/logo";
import { siteConfig } from "@/config/site";
import { Container } from "./container";

/** Footer for public pages. */
export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-card/60">
      <Container className="flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Logo showWordmark={false} />
          <div>
            <p className="font-heading text-sm font-semibold text-foreground">{siteConfig.name}</p>
            <p className="text-xs text-muted-foreground">
              Next-gen telehealth &amp; specialist care booking
            </p>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Temporary setup page · Stage 04 · Frontend foundation
        </p>
      </Container>
    </footer>
  );
}
