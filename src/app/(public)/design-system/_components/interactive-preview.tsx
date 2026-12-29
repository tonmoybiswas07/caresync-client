"use client";

import { Bell, Info, MoreHorizontal, Search } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { SearchInput } from "@/components/shared/search-input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { TYPOGRAPHY } from "@/constants/typography";
import { FormPreview } from "./form-preview";

/** Simulated request used by the confirmation demo (no network call). */
function simulateRequest() {
  return new Promise<void>((resolve) => setTimeout(resolve, 900));
}

function ControlsPanel() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const [page, setPage] = useState(3);
  const [notifyByEmail, setNotifyByEmail] = useState(true);
  const [contactMethod, setContactMethod] = useState("email");

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-6">
        <div className="space-y-2">
          <p className={TYPOGRAPHY.label}>SearchInput</p>
          <SearchInput
            value={query}
            onChange={setQuery}
            onSubmit={(value) => setSubmittedQuery(value)}
            label="Search preview"
            placeholder="Search placeholder…"
          />
          <p className="text-xs text-muted-foreground" role="status" aria-live="polite">
            {submittedQuery !== null
              ? `Submitted query: “${submittedQuery || "(empty)"}” — preview only.`
              : "Press Enter to submit the controlled search field."}
          </p>
        </div>

        <div className="space-y-3">
          <p className={TYPOGRAPHY.label}>PaginationControls</p>
          <div className="rounded-xl border border-border p-4">
            <PaginationControls
              page={page}
              totalPages={12}
              totalItems={118}
              pageSize={10}
              onPageChange={setPage}
            />
          </div>
        </div>

        <div className="space-y-3">
          <p className={TYPOGRAPHY.label}>Checkbox &amp; Radio Group</p>
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="preview-email-updates"
              checked={notifyByEmail}
              onCheckedChange={(checked) => setNotifyByEmail(checked === true)}
            />
            <Label htmlFor="preview-email-updates">Email updates (preview)</Label>
          </div>

          <RadioGroup
            value={contactMethod}
            onValueChange={(value) => setContactMethod(value ?? "email")}
            aria-label="Preferred contact method (preview)"
          >
            <div className="flex items-center gap-2.5">
              <RadioGroupItem value="email" id="preview-contact-email" />
              <Label htmlFor="preview-contact-email">Email</Label>
            </div>
            <div className="flex items-center gap-2.5">
              <RadioGroupItem value="phone" id="preview-contact-phone" />
              <Label htmlFor="preview-contact-phone">Phone</Label>
            </div>
          </RadioGroup>
        </div>
      </div>

      <div className="space-y-5">
        <p className={TYPOGRAPHY.label}>Input states</p>
        <div className="space-y-2">
          <Label htmlFor="preview-default-input">Default input</Label>
          <Input id="preview-default-input" placeholder="Placeholder text" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="preview-invalid-input">Invalid input</Label>
          <Input
            id="preview-invalid-input"
            defaultValue="Not an email"
            aria-invalid="true"
            aria-describedby="preview-invalid-input-error"
          />
          <p id="preview-invalid-input-error" className={TYPOGRAPHY.error}>
            Enter a valid email address.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="preview-disabled-input">Disabled input</Label>
          <Input id="preview-disabled-input" placeholder="Unavailable" disabled />
        </div>
        <div className="space-y-2">
          <Label htmlFor="preview-textarea">Textarea</Label>
          <Textarea id="preview-textarea" placeholder="Supporting text…" rows={3} />
        </div>
      </div>
    </div>
  );
}

function OverlaysPanel() {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmResult, setConfirmResult] = useState<string | null>(null);
  const [menuResult, setMenuResult] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" onClick={() => setConfirmOpen(true)}>
          Open confirm dialog
        </Button>

        <Button type="button" variant="destructive-outline" onClick={() => setDeleteOpen(true)}>
          Open destructive dialog
        </Button>

        <Button type="button" variant="outline" onClick={() => setDialogOpen(true)}>
          Open dialog
        </Button>

        <Button type="button" variant="outline" onClick={() => setSheetOpen(true)}>
          Open sheet
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger render={<Button type="button" variant="outline" />}>
            <MoreHorizontal className="size-4" aria-hidden="true" />
            Dropdown menu
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Preview actions</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setMenuResult("First preview action selected.")}>
                First action
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setMenuResult("Second preview action selected.")}>
                Second action
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onClick={() => setMenuResult("Destructive preview action selected.")}
              >
                Delete preview item
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip>
          <TooltipTrigger
            render={
              <Button type="button" variant="outline" size="icon" aria-label="More information" />
            }
          >
            <Info className="size-4" aria-hidden="true" />
          </TooltipTrigger>
          <TooltipContent>Tooltip content shown on hover or focus.</TooltipContent>
        </Tooltip>
      </div>

      <div className="space-y-1 text-sm text-muted-foreground" role="status" aria-live="polite">
        {confirmResult ? <p>{confirmResult}</p> : null}
        {menuResult ? <p>{menuResult}</p> : null}
        {!confirmResult && !menuResult ? (
          <p>Confirmation and menu selections are reported here. Preview only — no data changes.</p>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm this preview action?"
        description="This dialog simulates a request that takes about a second. The button shows a loading state until it finishes, then the dialog closes."
        confirmLabel="Confirm action"
        onConfirm={async () => {
          await simulateRequest();
          setConfirmResult("Confirm dialog resolved after the simulated request.");
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        tone="destructive"
        title="Delete this preview item?"
        description="Destructive confirmations use the red action style. This is a preview and removes nothing."
        confirmLabel="Delete item"
        cancelLabel="Keep item"
        onConfirm={async () => {
          await simulateRequest();
          setConfirmResult("Destructive dialog resolved after the simulated request.");
        }}
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dialog title</DialogTitle>
            <DialogDescription>
              A standard modal dialog for focused content or short forms. Press Escape or use the
              close button to dismiss it.
            </DialogDescription>
          </DialogHeader>
          <p className="text-sm leading-6 text-muted-foreground">
            Dialog body content goes here. Focus is trapped while open and returned when closed.
          </p>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="right">
          <SheetHeader>
            <SheetTitle>Sheet title</SheetTitle>
            <SheetDescription>
              Side panels are used for the mobile public menu and the mobile dashboard navigation.
            </SheetDescription>
          </SheetHeader>
          <div className="flex-1 px-5 text-sm leading-6 text-muted-foreground">
            Sheet body content goes here. Press Escape, click outside, or use the close button to
            dismiss it.
          </div>
          <SheetFooter>
            <Button type="button" onClick={() => setSheetOpen(false)}>
              Done
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/**
 * Client-side interactive examples for the dev-only design system preview.
 * Everything here is illustrative and does not touch the CareSync API.
 */
export function InteractivePreview() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Interactive components</CardTitle>
        <CardDescription>
          Forms, controls, and overlays are fully interactive on this preview page. No data is
          sent, stored, or changed.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="forms" className="gap-6">
          <TabsList className="w-full flex-wrap justify-start max-sm:h-auto! sm:w-auto">
            <TabsTrigger value="forms">
              <Bell className="size-4" aria-hidden="true" />
              Form foundation
            </TabsTrigger>
            <TabsTrigger value="controls">
              <Search className="size-4" aria-hidden="true" />
              Inputs &amp; navigation
            </TabsTrigger>
            <TabsTrigger value="overlays">Overlays</TabsTrigger>
          </TabsList>

          <TabsContent value="forms">
            <FormPreview />
          </TabsContent>
          <TabsContent value="controls">
            <ControlsPanel />
          </TabsContent>
          <TabsContent value="overlays">
            <OverlaysPanel />
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
