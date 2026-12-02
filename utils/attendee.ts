import { Attendee } from "./types";

/**
 * Reads a numeric 0/1 database flag as a boolean.
 * @param value The raw column value.
 * @returns True when the flag is set.
 */
export function isFlagSet(value: unknown): boolean {
	return String(value) === "1";
}

/**
 * Works out an attendee's age in whole years.
 * @param dateOfBirth The stored date of birth, as YYYY-MM-DD.
 * @param today The date to measure against.
 * @returns The age, or null when the date cannot be read.
 */
export function ageOn(dateOfBirth: unknown, today = new Date()): number | null {
	const dob = new Date(String(dateOfBirth));
	if (Number.isNaN(dob.getTime())) return null;
	let age = today.getFullYear() - dob.getFullYear();
	const beforeBirthday =
		today.getMonth() < dob.getMonth() ||
		(today.getMonth() === dob.getMonth() && today.getDate() < dob.getDate());
	if (beforeBirthday) age -= 1;
	return age;
}

/**
 * Formats a stored date of birth for display.
 * @param dateOfBirth The stored date of birth, as YYYY-MM-DD.
 * @returns A short date such as "12 Jun 2010", or the raw value if unreadable.
 */
export function formatDob(dateOfBirth: unknown): string {
	const dob = new Date(String(dateOfBirth));
	if (Number.isNaN(dob.getTime())) return String(dateOfBirth);
	return dob.toLocaleDateString("en-NZ", {
		day: "numeric",
		month: "short",
		year: "numeric",
		timeZone: "UTC",
	});
}

/**
 * Joins an attendee's first and last name.
 * @param attendee The attendee.
 * @returns The full name.
 */
export function fullName(attendee: Attendee): string {
	return [attendee.firstName, attendee.lastName]
		.filter((part) => part && part.length > 0)
		.join(" ");
}

/**
 * Pads a ticket number to three digits.
 * @param id The attendee id.
 * @returns The ticket number, such as "007".
 */
export function padTicketNumber(id: number): string {
	return String(id).padStart(3, "0");
}
