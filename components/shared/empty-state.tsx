import Link from "next/link";
import { Compass } from "lucide-react";

import { buttonVariants } from "@/components/shared/button";
import { Panel } from "@/components/shared/panel";

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Panel className="mx-auto max-w-2xl p-8 text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent">
        <Compass className="h-6 w-6 text-foreground" />
      </div>
      <h2 className="text-2xl font-semibold text-foreground">{title}</h2>
      <p className="mt-3 text-sm leading-7 text-muted-foreground">{description}</p>
      <div className="mt-6">
        <Link href="/" className={buttonVariants({ variant: "primary", size: "md" })}>
          Go Back Home
        </Link>
      </div>
    </Panel>
  );
}
