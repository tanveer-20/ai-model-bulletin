import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** A passing message. As a popover it shows above an open dialog instead of behind it. */
export function Toast({ children }: { children: ReactNode }) {
  const toast = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = toast.current;
    if (!element?.showPopover) return;
    element.popover = 'manual';
    element.showPopover();
  }, []);

  return (
    <div ref={toast} className="toast" role="status">
      {children}
    </div>
  );
}
