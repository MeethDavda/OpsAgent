"use client";

import { useEffect, useState } from "react";
import {
  getRunbooks,
  createRunbook,
  updateRunbook,
  deleteRunbook,
  type Runbook,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const EMPTY_FORM = { trigger: "", steps: "" };

export default function RunbooksPage() {
  const [runbooks, setRunbooks] = useState<Runbook[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Runbook | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    getRunbooks().then(setRunbooks);
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setOpen(true);
  }

  function openEdit(rb: Runbook) {
    setEditing(rb);
    setForm({ trigger: rb.trigger, steps: rb.steps });
    setOpen(true);
  }

  async function handleSave() {
    if (editing) {
      const updated = await updateRunbook(editing.id, form);
      setRunbooks((prev) =>
        prev.map((r) => (r.id === editing.id ? updated : r))
      );
    } else {
      const created = await createRunbook(form);
      setRunbooks((prev) => [...prev, created]);
    }
    setOpen(false);
  }

  async function handleDelete(id: string) {
    await deleteRunbook(id);
    setRunbooks((prev) => prev.filter((r) => r.id !== id));
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Runbooks</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Remediation playbooks used by the agent
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="rounded-full bg-foreground text-background hover:bg-foreground/80 px-5"
        >
          + New Runbook
        </Button>
      </div>

      <div className="space-y-3">
        {runbooks.map((rb) => (
          <div
            key={rb.id}
            className="flex items-start justify-between rounded-xl border border-border bg-card px-5 py-4"
          >
            <div className="space-y-1">
              <p className="font-medium">{rb.trigger}</p>
              <p className="text-sm text-muted-foreground">{rb.steps}</p>
            </div>
            <div className="flex gap-2 ml-4 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full text-xs"
                onClick={() => openEdit(rb)}
              >
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full text-xs text-destructive hover:text-destructive"
                onClick={() => handleDelete(rb.id)}
              >
                Delete
              </Button>
            </div>
          </div>
        ))}

        {runbooks.length === 0 && (
          <div className="rounded-xl border border-border py-12 text-center text-sm text-muted-foreground">
            No runbooks yet. Create one to get started.
          </div>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Runbook" : "New Runbook"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="trigger">Trigger</Label>
              <Input
                id="trigger"
                placeholder="e.g. HighCPU"
                value={form.trigger}
                onChange={(e) => setForm({ ...form, trigger: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="steps">Steps</Label>
              <Input
                id="steps"
                placeholder="e.g. restart_service → scale_up to 3 replicas"
                value={form.steps}
                onChange={(e) => setForm({ ...form, steps: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!form.trigger || !form.steps}
              className="rounded-full bg-foreground text-background"
            >
              {editing ? "Save changes" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
