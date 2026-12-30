"use client";

import {
  autoUpdate, flip, hide, offset, safePolygon, shift, useDismiss,
  useClick, useDelayGroup, useFloating, useFocus, useHover, useInteractions,
} from "@floating-ui/react";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./help.module.css";

/** Pair with visible guidance for touch and for controls that cannot receive focus. */
export function useHint(text: string, { clickable = false, gap = 10, portal = false } = {}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const { refs: { setReference, setFloating }, floatingStyles, middlewareData, context } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: "bottom",
    strategy: "fixed",
    middleware: [
      offset(gap),
      flip({ padding: 12 }),
      shift({ padding: 12, crossAxis: true }),
      hide(),
    ],
    whileElementsMounted: autoUpdate,
  });
  // Close the previous hint on keyboard or pointer changes, retaining the normal hover delay.
  const { initialDelay } = useDelayGroup(context);
  const { getReferenceProps, getFloatingProps } = useInteractions([
    useHover(context, { mouseOnly: true, delay: initialDelay || { open: 350 }, handleClose: safePolygon() }),
    useFocus(context),
    useClick(context, { enabled: clickable }),
    useDismiss(context),
  ]);

  // Keep a description in the server HTML and while the visual bubble is closed.
  const description = open ? (
    <span
      id={id}
      role="tooltip"
      ref={setFloating}
      style={floatingStyles}
      hidden={middlewareData.hide?.referenceHidden}
      className={styles.hint}
      {...getFloatingProps()}
    >
      {text}
    </span>
  ) : (
    <span hidden id={id}>{text}</span>
  );
  return {
    triggerProps: { ref: setReference, "aria-describedby": id, ...getReferenceProps() },
    description: open && portal ? createPortal(description, document.body) : description,
  };
}
