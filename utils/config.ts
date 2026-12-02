import { Filter } from "./types";

export const REFRESH_INTERVAL = 20000;

export const FILTER_LABELS: Record<Filter, string> = {
	all: "Everyone",
	waiting: "Not here yet",
	in: "Checked in",
	consent: "No consent form",
};
