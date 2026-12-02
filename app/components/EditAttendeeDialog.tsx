"use client";

import { fullName, isFlagSet, padTicketNumber } from "@/utils/attendee";
import { Attendee, AttendeeDetails } from "@/utils/types";
import { useEffect, useRef, useState } from "react";

interface EditAttendeeDialogProps {
	attendee: Attendee;
	onSave: (details: AttendeeDetails) => Promise<string | null>;
	onClose: () => void;
}

export default function EditAttendeeDialog({
	attendee,
	onSave,
	onClose,
}: EditAttendeeDialogProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const [details, setDetails] = useState<AttendeeDetails>({
		firstName: attendee.firstName,
		lastName: attendee.lastName,
		dateOfBirth: String(attendee.dateOfBirth),
		checkedIn: isFlagSet(attendee.checkedIn),
		hasParentalConsent: isFlagSet(attendee.hasParentalConcent),
	});
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		const dialog = dialogRef.current;
		dialog?.showModal();
		return () => dialog?.close();
	}, []);

	function update<K extends keyof AttendeeDetails>(key: K, value: AttendeeDetails[K]) {
		setDetails((prev) => ({ ...prev, [key]: value }));
	}

	async function submit(event: React.FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setError(null);
		try {
			const message = await onSave(details);
			if (message) setError(message);
		} catch {
			setError("Couldn't save the changes. Check the connection and try again.");
		} finally {
			setSaving(false);
		}
	}

	return (
		<dialog
			ref={dialogRef}
			onClose={onClose}
			onClick={(event) => {
				if (event.target === dialogRef.current) onClose();
			}}
			aria-labelledby="edit-attendee-title"
			className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-paper p-0 text-ink backdrop:bg-ink/50 backdrop:backdrop-blur-sm"
		>
			<form onSubmit={submit} className="flex flex-col gap-5 p-6">
				<div>
					<p className="text-sm text-muted">Ticket {padTicketNumber(attendee.id)}</p>
					<h2 id="edit-attendee-title" className="font-display text-2xl font-bold">
						Edit {fullName(attendee)}
					</h2>
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-semibold">First name</span>
						<input
							required
							autoFocus
							value={details.firstName}
							onChange={(e) => update("firstName", e.target.value)}
							className="w-full rounded-lg border-2 border-line bg-card px-3 py-2.5 text-base outline-none focus:border-fern focus:ring-4 focus:ring-fern/20"
						/>
					</label>
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-semibold">Last name</span>
						<input
							value={details.lastName}
							onChange={(e) => update("lastName", e.target.value)}
							className="w-full rounded-lg border-2 border-line bg-card px-3 py-2.5 text-base outline-none focus:border-fern focus:ring-4 focus:ring-fern/20"
						/>
					</label>
					<label className="flex flex-col gap-1.5 sm:col-span-2">
						<span className="text-sm font-semibold">Date of birth</span>
						<input
							required
							type="date"
							value={details.dateOfBirth}
							onChange={(e) => update("dateOfBirth", e.target.value)}
							className="w-full rounded-lg border-2 border-line bg-card px-3 py-2.5 text-base outline-none focus:border-fern focus:ring-4 focus:ring-fern/20"
						/>
					</label>
				</div>

				<div className="flex flex-col gap-3 rounded-xl bg-card p-4">
					<label className="flex items-center gap-3">
						<input
							type="checkbox"
							checked={details.hasParentalConsent}
							onChange={(e) => update("hasParentalConsent", e.target.checked)}
							className="size-5 accent-fern"
						/>
						<span>Parental consent form received</span>
					</label>
					<label className="flex items-center gap-3">
						<input
							type="checkbox"
							checked={details.checkedIn}
							onChange={(e) => update("checkedIn", e.target.checked)}
							className="size-5 accent-fern"
						/>
						<span>Checked in</span>
					</label>
				</div>

				{error && (
					<p
						role="alert"
						className="rounded-lg bg-pohutukawa-soft px-3 py-2 text-sm font-semibold text-pohutukawa"
					>
						{error}
					</p>
				)}

				<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
					<button
						type="button"
						onClick={onClose}
						className="rounded-lg px-4 py-2.5 font-semibold text-muted outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-fern/30"
					>
						Cancel
					</button>
					<button
						type="submit"
						disabled={saving}
						className="rounded-lg bg-fern px-5 py-2.5 font-semibold text-white outline-none hover:bg-ink focus-visible:ring-4 focus-visible:ring-fern/30 disabled:opacity-50"
					>
						{saving ? "Saving…" : "Save changes"}
					</button>
				</div>
			</form>
		</dialog>
	);
}
