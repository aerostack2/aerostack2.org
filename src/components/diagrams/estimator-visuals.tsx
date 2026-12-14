import { Fragment } from "react";
import { cn } from "@/lib/cn";

type Kind = "estimated" | "fixed" | "identity";

interface Cell {
  kind: Kind;
  note: string;
}

interface Column {
  plugin: string;
  cells: [Cell, Cell, Cell];
}

const FRAMES = ["earth", "map", "odom", "base_link"];
const TRANSFORMS = ["earth → map", "map → odom", "odom → base_link"];

// From the plugin READMEs in as2_state_estimator/plugins. Fixed and identity
// links are published as static transforms, estimated ones on /tf.
const COLUMNS: Column[] = [
  {
    plugin: "ground_truth",
    cells: [
      { kind: "fixed", note: "First pose" },
      { kind: "identity", note: "Identity" },
      { kind: "estimated", note: "The whole pose" },
    ],
  },
  {
    plugin: "raw_odometry",
    cells: [
      { kind: "fixed", note: "Identity or first GPS fix" },
      { kind: "identity", note: "Identity" },
      { kind: "estimated", note: "The platform's odometry" },
    ],
  },
  {
    plugin: "simple_ekf",
    cells: [
      { kind: "fixed", note: "First pose of a source, level" },
      { kind: "estimated", note: "Absolute corrections" },
      { kind: "estimated", note: "IMU and drifting sources" },
    ],
  },
];

// Every row has a fixed height so the tree's line runs on unbroken.
const FRAME_ROW = "h-10";
const LINK_ROW = "h-14";

const line = "absolute left-9 w-px bg-fd-border";

function Pill({ cell }: { cell: Cell }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs",
        cell.kind === "estimated" && "bg-fd-primary/10 text-fd-primary",
        cell.kind === "fixed" &&
          "border border-fd-border bg-fd-background text-fd-foreground",
        cell.kind === "identity" &&
          "border border-dashed border-fd-border text-fd-muted-foreground",
      )}
    >
      {cell.kind === "estimated" && (
        <span className="size-1.5 shrink-0 rounded-full bg-fd-primary" />
      )}
      {cell.note}
    </span>
  );
}

function Frame({ name }: { name: string }) {
  return (
    <span className="relative z-10 inline-flex items-center rounded-lg border border-fd-border bg-fd-card px-2.5 py-1.5 font-mono text-xs whitespace-nowrap text-fd-foreground shadow-sm">
      {name}
    </span>
  );
}

/**
 * The TF tree the state estimator owns, earth → map → odom → base_link, with
 * what each plugin puts in each link beside it.
 */
export function EstimatorTransforms() {
  return (
    <figure className="not-prose my-6">
      <div className="overflow-hidden rounded-xl border border-fd-border bg-fd-card">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-fd-border">
                <th className="w-32 px-4 py-2.5 text-start text-xs font-medium text-fd-muted-foreground">
                  TF tree
                </th>
                {COLUMNS.map((column) => (
                  <th
                    key={column.plugin}
                    className="px-3 py-2.5 text-start font-mono text-xs font-medium text-fd-foreground"
                  >
                    {column.plugin}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FRAMES.map((frame, index) => {
                const first = index === 0;
                const last = index === FRAMES.length - 1;
                return (
                  <Fragment key={frame}>
                    <tr className={FRAME_ROW}>
                      <td className="relative px-4">
                        {/* The line runs on behind the box, so it meets it
                            without a gap. */}
                        <span
                          className={cn(
                            line,
                            first ? "top-1/2" : "top-0",
                            last ? "bottom-1/2" : "bottom-0",
                          )}
                        />
                        <Frame name={frame} />
                      </td>
                      <td colSpan={COLUMNS.length} />
                    </tr>
                    {!last && (
                      <tr className={LINK_ROW}>
                        <th scope="row" className="relative px-4">
                          <span className={cn(line, "inset-y-0")} />
                          <span className="sr-only">{TRANSFORMS[index]}</span>
                        </th>
                        {COLUMNS.map((column) => (
                          <td key={column.plugin} className="px-3">
                            <Pill cell={column.cells[index]} />
                          </td>
                        ))}
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-fd-border bg-fd-background/60 px-4 py-2.5 text-xs text-fd-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Pill cell={{ kind: "estimated", note: "Estimated" }} /> updated
            while flying, on /tf
          </span>
          <span className="flex items-center gap-1.5">
            <Pill cell={{ kind: "fixed", note: "Fixed" }} /> set once at the
            start, on /tf_static
          </span>
          <span className="flex items-center gap-1.5">
            <Pill cell={{ kind: "identity", note: "Identity" }} /> left as
            identity, on /tf_static
          </span>
        </div>
      </div>
      <figcaption className="mt-2 text-center text-sm text-fd-muted-foreground">
        What each plugin puts in the TF tree. Only the EKF corrects map → odom.
      </figcaption>
    </figure>
  );
}
