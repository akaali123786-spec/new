import React from "react";
import clsx from "clsx";

export function Prose<T extends React.ElementType = "div">({
  as,
  className,
  ...props
}: Omit<React.ComponentPropsWithoutRef<T>, "as" | "className"> & {
  as?: T;
  className?: string;
}) {
  let Component = as ?? "div";

  return (
    <Component
      className={clsx(
        className,
        "prose prose-zinc dark:prose-invert",
        // Apply max-width directly, remove mx-auto
        "max-w-[68rem] pl-4 md:pl-6 lg:pl-8",
        "[&>:first-child]:mt-0 [&>:last-child]:mb-0",
        "prose-base lg:prose-lg", // Base typography size
        // Lead paragraph style
        "[&_p.lead]:text-lg [&_p.lead]:text-zinc-600 [&_p.lead]:dark:text-zinc-400"
      )}
      {...props}
    />
  );
}
