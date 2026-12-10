import React, { useEffect } from "react";
import { Loader2, RefreshCcw } from "lucide-react";
import { useFetchServices } from "@/hooks/useServices";
import { FormSelect } from "./FormFields";

interface OccasionSelectProps {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

// The occasion list comes from the API, so it can be slow or fail — say so and
// offer a retry instead of showing an empty dropdown. Controlled (not
// `register`) so a value pre-filled from a "Book This Service" link still shows
// once the options arrive.
export const OccasionSelect: React.FC<OccasionSelectProps> = ({ value, onChange, error }) => {
  const { data: services, isFetching, refetch } = useFetchServices();
  const hasServices = Boolean(services?.length);

  // A pre-filled occasion that no longer exists would pass the "required"
  // check while showing nothing selected.
  useEffect(() => {
    if (value && services?.length && !services.some((s) => s.title === value)) {
      onChange("");
    }
  }, [value, services, onChange]);

  const placeholder = hasServices
    ? "Select Occasion"
    : isFetching
      ? "Loading occasions..."
      : "Occasions unavailable";

  return (
    <div className="flex flex-col space-y-2">
      <FormSelect
        label="Occasion *"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={!hasServices}
        aria-busy={!hasServices && isFetching}
        options={[
          { value: "", label: placeholder },
          ...(services ?? []).map((s) => ({ value: s.title, label: s.title })),
        ]}
        error={hasServices ? error : undefined}
      />

      {!hasServices && isFetching && (
        <p role="status" className="flex items-center gap-2 text-xs text-gray-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Loading occasions...
        </p>
      )}

      {!hasServices && !isFetching && (
        <div role="alert" className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-red-500">We couldn&apos;t load the occasions.</span>
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex items-center gap-1 font-medium text-brand-end hover:underline"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Try again
          </button>
        </div>
      )}
    </div>
  );
};
