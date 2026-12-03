import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon.tsx";

export type ModalView = {
  key: string;
  title: string;
  variant?: "paper" | "brass" | "plate" | "photograph";
  size?: "small" | "wide";
  headerContent?: ReactNode;
  content: ReactNode;
};

export function Modal({ view, onClose }: { view: ModalView | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const restoreTo = useRef<HTMLElement | null>(null);
  const isOpen = view !== null;

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (isOpen && !element.open) {
      restoreTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      element.showModal();
    } else if (!isOpen && element.open) {
      element.close();
      if (restoreTo.current?.isConnected) restoreTo.current.focus({ preventScroll: true });
    }
  }, [isOpen]);

  useLayoutEffect(() => {
    if (view?.key && dialog.current) {
      dialog.current.scrollTop = 0;
      heading.current?.focus({ preventScroll: true });
    }
  }, [view?.key]);

  return (
    <dialog ref={dialog} aria-labelledby="modal-heading" className="modal" data-variant={view?.variant ?? "paper"} data-size={view?.size}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {view && (
        <div className="modal-inner">
          <div className="modal-top">
            <header className="modal-header">
              <h2 id="modal-heading" ref={heading} tabIndex={-1}>{view.title}</h2>
              <button className="icon-button close-button" type="button" onClick={onClose} aria-label="Close dialog"><Icon name="close" /></button>
            </header>
            {view.headerContent}
          </div>
          <div className="modal-body">{view.content}</div>
        </div>
      )}
    </dialog>
  );
}
