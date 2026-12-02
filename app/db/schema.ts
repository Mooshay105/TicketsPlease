import { int, numeric, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const attendeesTable = sqliteTable("attendees", {
	id: int().primaryKey({ autoIncrement: true }),
	firstName: text().notNull(),
	lastName: text().notNull(),
	dateOfBirth: int().notNull(),
	checkedIn: numeric().notNull(),
	hasParentalConcent: numeric().notNull(),
});
