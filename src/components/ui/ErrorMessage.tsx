import { CircleAlert } from "lucide-react";

interface ErrorMessageProps {
  message: string;
  title?: string;
}

export function ErrorMessage({ message, title = "Something went wrong" }: ErrorMessageProps) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-red-800/15 bg-red-50/80 px-4 py-3 text-red-900"
      role="alert"
    >
      <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-5">{message}</p>
      </div>
    </div>
  );
}
