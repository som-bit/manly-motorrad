import type { FieldErrors } from "@/lib/owner-product-form";

/** aria props tying an input to its inline error (see FieldError). */
export function invalidProps(id: string, errors: FieldErrors) {
  return errors[id] ? { "aria-invalid": true, "aria-describedby": `${id}-error` } : {};
}

/** The backend's (or the form's) message for one input, shown right beside it. */
export function FieldError({ id, errors }: { id: string; errors: FieldErrors }) {
  return errors[id] ? <span id={`${id}-error`} className="field-error">{errors[id]}</span> : null;
}
