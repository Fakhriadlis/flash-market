import type { ZodError } from "zod";

export type ActionResult<T = void> =
  | { success: true; data: T }
  | {
      success: false;
      error: string;
      fieldErrors?: Record<string, string[] | undefined>;
    };

export function ok<T>(data: T): ActionResult<T> {
  return { success: true, data };
}

export function fail<T = never>(
  error: string,
  fieldErrors?: Record<string, string[] | undefined>,
): ActionResult<T> {
  return { success: false, error, fieldErrors };
}

export function formatZodError<T = never>(error: ZodError): ActionResult<T> {
  const flattened = error.flatten();
  const firstFieldError = Object.values(flattened.fieldErrors)
    .flat()
    .find((msg): msg is string => typeof msg === "string" && msg.length > 0);
  const firstFormError = flattened.formErrors[0];

  return fail(
    firstFieldError ?? firstFormError ?? "Data yang dikirim tidak valid.",
    flattened.fieldErrors,
  );
}
