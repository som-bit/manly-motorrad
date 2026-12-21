const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const dayTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export const workshopDate = (iso: string) => day.format(new Date(iso));
export const workshopDateTime = (iso: string) => dayTime.format(new Date(iso));
