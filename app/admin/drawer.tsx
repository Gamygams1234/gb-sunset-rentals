"use client";
import { useRef } from "react";
export function Drawer({
  title,
  label,
  children,
}: {
  title: string;
  label: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog
        ref={ref}
        aria-label={title}
        className="drawer"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div>
          <div className="drawerTitle">
            <h2>{title}</h2>
            <button type="button" onClick={() => ref.current?.close()}>
              Close ×
            </button>
          </div>
          {children}
        </div>
      </dialog>
    </>
  );
}
