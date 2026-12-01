type Props = {
  items: string[];
};

export function StackTags({ items }: Props) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item} className="rounded-sm bg-flap px-2.5 py-1 text-sm text-ink">
          {item}
        </li>
      ))}
    </ul>
  );
}
