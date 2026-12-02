import { attendeesTable } from "@/app/db/schema";

export type Attendee = typeof attendeesTable.$inferSelect;

/** Which slice of the attendee list is shown. */
export type Filter = "all" | "waiting" | "in" | "consent";

/** A short message shown after a check-in change, with an optional undo. */
export type Notice = {
	/** The text shown to the volunteer. */
	text: string;
	/** Reverses the change that produced the notice. */
	undo?: () => void;
};

/** The fields a volunteer can change when editing an attendee. */
export type AttendeeDetails = {
	/** The attendee's first name. */
	firstName: string;
	/** The attendee's last name, which may be empty. */
	lastName: string;
	/** The date of birth, as YYYY-MM-DD. */
	dateOfBirth: string;
	/** Whether the attendee is at the venue. */
	checkedIn: boolean;
	/** Whether a parental consent form has been received. */
	hasParentalConsent: boolean;
};
