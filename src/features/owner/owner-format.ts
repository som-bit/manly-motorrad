const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dayTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export const workshopDate = (iso: string) => day.format(new Date(iso));
export const workshopDateTime = (iso: string) => dayTime.format(new Date(iso));
/** "Aug_2026-27" style ids and snake_case codes read badly; this turns `ready_for_dispatch` into "Ready for dispatch". */
export function sentence(code: string) {
  const words = code.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
