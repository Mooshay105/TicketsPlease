"use server";

import { attendeesTable } from "@/app/db/schema";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "./db";
import { Attendee, AttendeeDetails } from "./types";

/**
 * Loads every attendee on the list.
 * @returns All attendee rows.
 */
export async function getAttendees(): Promise<Attendee[]> {
	return await db.select().from(attendeesTable);
}

/**
 * Marks an attendee as checked in or not checked in.
 * @param id The attendee's ticket number.
 * @param checkedIn Whether the attendee is now at the venue.
 */
export async function setCheckedIn(id: number, checkedIn: boolean): Promise<void> {
	await db
		.update(attendeesTable)
		.set({ checkedIn: checkedIn ? "1" : "0" })
		.where(eq(attendeesTable.id, id));
}

/**
 * Records whether an attendee has handed in a parental consent form.
 * @param id The attendee's ticket number.
 * @param hasConsent Whether the form has been received.
 */
export async function setParentalConsent(id: number, hasConsent: boolean): Promise<void> {
	await db
		.update(attendeesTable)
		.set({ hasParentalConcent: hasConsent ? "1" : "0" })
		.where(eq(attendeesTable.id, id));
}

/** Rules an edited attendee's details must meet before they are saved. */
const attendeeDetailsSchema = z.object({
	firstName: z.string().trim().min(1, "Enter a first name."),
	lastName: z.string().trim(),
	dateOfBirth: z.iso.date("Enter a date of birth."),
	checkedIn: z.boolean(),
	hasParentalConsent: z.boolean(),
});

/**
 * Saves edited details for an attendee.
 * @param id The attendee's ticket number.
 * @param details The new name, date of birth, check-in and consent values.
 * @returns An error message when the details are invalid, otherwise null.
 */
export async function updateAttendee(id: number, details: AttendeeDetails): Promise<string | null> {
	const parsed = attendeeDetailsSchema.safeParse(details);
	if (!parsed.success) return parsed.error.issues[0]?.message ?? "Check the details and try again.";
	const data = parsed.data;
	await db
		.update(attendeesTable)
		.set({
			firstName: data.firstName,
			lastName: data.lastName,
			dateOfBirth: sql`${data.dateOfBirth}`,
			checkedIn: data.checkedIn ? "1" : "0",
			hasParentalConcent: data.hasParentalConsent ? "1" : "0",
		})
		.where(eq(attendeesTable.id, id));
	return null;
}
