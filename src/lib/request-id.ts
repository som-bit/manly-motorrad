export const REQUEST_ID_HEADER = "X-Request-Id";
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function validRequestId(value: string | null | undefined) {
  return value && uuidV4.test(value) ? value : undefined;
}
