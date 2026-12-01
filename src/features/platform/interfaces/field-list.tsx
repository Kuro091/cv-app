import { cn } from "@/lib/cn";

type Field = { label: string; value: string };

export function FieldList({ fields, className }: { fields: readonly Field[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1", className)}>
      {fields.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-app-dim">{label}</dt>
          <dd className="font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
