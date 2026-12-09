"use client";

import { memo, useCallback } from "react";
import { useAtom, useAtomValue } from "jotai";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { deleteDialogOpenAtom, currentNoteAtom } from "@/store/noteAtom";
import { deleteNote } from "@/lib/storage";
import { CONFIRM_DIALOG } from "@/lib/dialog-styles";
import { SolarIcon } from "@/lib/icons";
import toast from "react-hot-toast";
import { transitionPush } from "@/lib/view-transition";

export const DeleteDialog = memo(function DeleteDialog() {
  const [open, setOpen] = useAtom(deleteDialogOpenAtom);
  const note = useAtomValue(currentNoteAtom);
  const router = useRouter();

  // handler for confirm delete
  const handleConfirm = useCallback(async () => {
    if (!note) return;
    try {
      await deleteNote(note.id);
      setOpen(false);
      transitionPush(router, "/");
      toast.success("Note deleted successfully", { id: "deleted" });
    } catch {
      toast.error("Failed to delete note", { id: "error" });
    }
  }, [note, setOpen, router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className={CONFIRM_DIALOG.content}>
        <DialogHeader>
          <DialogTitle className={CONFIRM_DIALOG.title}>Delete note</DialogTitle>
        </DialogHeader>
        <DialogDescription className={CONFIRM_DIALOG.description}>
          This removes the note and its tags from this device. It cannot be
          undone.
        </DialogDescription>
        <div className={CONFIRM_DIALOG.footer}>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            className={CONFIRM_DIALOG.cancel}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleConfirm}
            className={CONFIRM_DIALOG.confirm}
          >
            <SolarIcon icon="delete" className="size-3.5" />
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});
