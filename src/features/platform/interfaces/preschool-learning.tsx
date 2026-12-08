import { RecreatedFigure } from "@/components/ui/recreated-figure";
import { preschoolLearning } from "@/content/interface-samples";
import { AppWindow } from "./app-window";

type Student = (typeof preschoolLearning.students)[number];

const { columns, import: imported } = preschoolLearning;
const row =
  "grid gap-x-4 gap-y-0.5 px-4 py-2.5 @2xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] @2xl:items-center";

function Cell({ label, children }: { label: string; children: string }) {
  return (
    <span className="tabular-nums">
      <span className="mr-1.5 text-app-dim @2xl:hidden">{label}</span>
      {children}
    </span>
  );
}

function StudentRow({ student }: { student: Student }) {
  return (
    <li className={row}>
      <span className="flex items-center gap-2.5 font-semibold">
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-full bg-app-panel text-xs"
        >
          {student.initials}
        </span>
        {student.name}
      </span>
      <Cell label={columns.username}>{student.username}</Cell>
      <Cell label={columns.team}>{student.team}</Cell>
      <Cell label={columns.joined}>{student.joined}</Cell>
      <Cell label={columns.lastSignIn}>{student.lastSignIn}</Cell>
    </li>
  );
}

function ImportResult() {
  return (
    <div className="m-4 rounded-md border border-app-line bg-app-panel p-3">
      <p className="font-semibold">{imported.title}</p>
      <p>{imported.added}</p>
      <ul className="mt-2 flex flex-col gap-1">
        {imported.failures.map((failure) => (
          <li key={failure.row}>
            <span className="font-semibold text-app-alert">{failure.row}</span> {failure.reason}
          </li>
        ))}
      </ul>
      <p className="mt-2 font-semibold underline underline-offset-2">{imported.fix}</p>
    </div>
  );
}

export function PreschoolLearning() {
  return (
    <RecreatedFigure summary={preschoolLearning.summary}>
      <AppWindow title={preschoolLearning.windowTitle}>
        <div className="flex flex-wrap items-center gap-3 border-b border-app-line px-4 py-3">
          <p className="mr-auto text-base font-semibold">{preschoolLearning.page}</p>
          <span className="rounded-sm border border-app-ink px-3 py-1.5 font-semibold">
            {preschoolLearning.actions.importList}
          </span>
          <span className="rounded-sm bg-amber px-3 py-1.5 font-semibold text-app-ink">
            {preschoolLearning.actions.create}
          </span>
        </div>
        <ImportResult />
        <p className="mx-4 mb-3 rounded-sm border border-app-line px-3 py-1.5 text-app-dim">
          {preschoolLearning.search}
        </p>
        <ul className="divide-y divide-app-line border-t border-app-line">
          <li className={`${row} hidden font-semibold text-app-dim @2xl:grid`}>
            {Object.values(columns).map((column) => (
              <span key={column}>{column}</span>
            ))}
          </li>
          {preschoolLearning.students.map((student) => (
            <StudentRow key={student.username} student={student} />
          ))}
        </ul>
      </AppWindow>
    </RecreatedFigure>
  );
}
