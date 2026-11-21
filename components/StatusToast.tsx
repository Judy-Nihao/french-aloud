import { CircleAlert, CircleCheck, LoaderCircle } from "lucide-react";

export type StatusToastState = "loading" | "success" | "error";
export type StatusToastMessage = {
  state: StatusToastState;
  message: string;
};

export const StatusToast = ({
  status,
}: {
  status: StatusToastMessage | null;
}) => {
  if (!status) return null;

  const StatusIcon =
    status.state === "loading"
      ? LoaderCircle
      : status.state === "error"
        ? CircleAlert
        : CircleCheck;

  return (
    <div className="pointer-events-none fixed inset-x-3 top-[calc(env(safe-area-inset-top,0px)+0.75rem)] z-30 flex justify-center">
      <div
        className={`status-toast flex max-w-md min-w-0 items-start gap-2.5 rounded-control border px-4 py-3 text-sm leading-5 shadow-drawer ${status.state === "error" ? "border-error-border bg-error-surface text-error" : "border-border bg-surface text-body"}`}
        role={status.state === "error" ? "alert" : "status"}
      >
        <StatusIcon
          className={`mt-0.5 h-4 w-4 shrink-0 ${status.state === "loading" ? "animate-spin motion-reduce:animate-none" : status.state === "success" ? "text-success" : ""}`}
          aria-hidden="true"
        />
        <span className="min-w-0 break-words">{status.message}</span>
      </div>
    </div>
  );
};
