import { Metadata } from "next";
import AttendeeList from "./components/AttendeeList";

export const metadata: Metadata = {
	title: "Check-in desk | KiwiHacks",
	description: "Find attendees and check them in at the KiwiHacks door.",
};

export default function Home() {
	return (
		<main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
			<AttendeeList />
		</main>
	);
}
