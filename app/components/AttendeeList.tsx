"use client";

import { getAttendees, setCheckedIn, setParentalConsent, updateAttendee } from "@/utils/actions";
import { ageOn, formatDob, fullName, isFlagSet, padTicketNumber } from "@/utils/attendee";
import { FILTER_LABELS, REFRESH_INTERVAL } from "@/utils/config";
import { Attendee, AttendeeDetails, Filter, Notice } from "@/utils/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EditAttendeeDialog from "./EditAttendeeDialog";

export default function AttendeeList() {
	const [attendees, setAttendees] = useState<Attendee[] | null>(null);
	const [loadError, setLoadError] = useState(false);
	const [query, setQuery] = useState("");
	const [filter, setFilter] = useState<Filter>("all");
	const [pending, setPending] = useState<Set<number>>(new Set());
	const [notice, setNotice] = useState<Notice | null>(null);
	const [justPunched, setJustPunched] = useState<number | null>(null);
	const [editing, setEditing] = useState<Attendee | null>(null);
	const searchRef = useRef<HTMLInputElement>(null);

	const loadAttendees = useCallback(async () => {
		try {
			const res = await getAttendees();
			setAttendees(res);
			setLoadError(false);
		} catch {
			setLoadError(true);
		}
	}, []);

	useEffect(() => {
		const first = setTimeout(loadAttendees, 0);
		const timer = setInterval(loadAttendees, REFRESH_INTERVAL);
		return () => {
			clearTimeout(first);
			clearInterval(timer);
		};
	}, [loadAttendees]);

	useEffect(() => {
		function onKey(event: KeyboardEvent) {
			const target = event.target as HTMLElement | null;
			const typing = target?.closest("input, textarea, select, dialog") !== null;
			if (event.key === "/" && !typing) {
				event.preventDefault();
				searchRef.current?.focus();
			}
		}
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, []);

	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(null), 6000);
		return () => clearTimeout(timer);
	}, [notice]);

	const counts = useMemo(() => {
		const list = attendees ?? [];
		const checkedIn = list.filter((a) => isFlagSet(a.checkedIn)).length;
		return {
			all: list.length,
			in: checkedIn,
			waiting: list.length - checkedIn,
			consent: list.filter((a) => !isFlagSet(a.hasParentalConcent)).length,
		};
	}, [attendees]);

	const visible = useMemo(() => {
		const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
		return (attendees ?? [])
			.filter((a) => {
				if (filter === "waiting") return !isFlagSet(a.checkedIn);
				if (filter === "in") return isFlagSet(a.checkedIn);
				if (filter === "consent") return !isFlagSet(a.hasParentalConcent);
				return true;
			})
			.filter((a) => {
				if (terms.length === 0) return true;
				const haystack = `${fullName(a)} ${a.id} ${padTicketNumber(a.id)}`.toLowerCase();
				return terms.every((term) => haystack.includes(term));
			})
			.sort((a, b) => fullName(a).localeCompare(fullName(b)));
	}, [attendees, filter, query]);

	function setFlag(
		id: number,
		field: "checkedIn" | "hasParentalConcent",
		value: boolean,
	) {
		setAttendees(
			(prev) =>
				prev?.map((a) => (a.id === id ? { ...a, [field]: value ? "1" : "0" } : a)) ??
				prev,
		);
	}

	async function runUpdate(
		attendee: Attendee,
		field: "checkedIn" | "hasParentalConcent",
		next: boolean,
		save: (id: number, value: boolean) => Promise<void>,
		message: string,
		undo: () => void,
	) {
		setPending((prev) => new Set(prev).add(attendee.id));
		setFlag(attendee.id, field, next);
		try {
			await save(attendee.id, next);
			setNotice({ text: message, undo });
			return true;
		} catch {
			setFlag(attendee.id, field, !next);
			setNotice({
				text: `Couldn't update ${fullName(attendee)}. Check the connection and try again.`,
			});
			return false;
		} finally {
			setPending((prev) => {
				const copy = new Set(prev);
				copy.delete(attendee.id);
				return copy;
			});
		}
	}

	async function toggle(attendee: Attendee, next: boolean) {
		const name = fullName(attendee);
		if (next) setJustPunched(attendee.id);
		const saved = await runUpdate(
			attendee,
			"checkedIn",
			next,
			setCheckedIn,
			next ? `${name} is checked in.` : `${name} is no longer checked in.`,
			() => toggle(attendee, !next),
		);
		if (saved && next) {
			setQuery("");
			searchRef.current?.focus();
		}
	}

	async function recordConsent(attendee: Attendee, next: boolean) {
		const name = fullName(attendee);
		await runUpdate(
			attendee,
			"hasParentalConcent",
			next,
			setParentalConsent,
			next ? `Consent form recorded for ${name}.` : `Consent form removed for ${name}.`,
			() => recordConsent(attendee, !next),
		);
	}

	function detailsOf(attendee: Attendee): AttendeeDetails {
		return {
			firstName: attendee.firstName,
			lastName: attendee.lastName,
			dateOfBirth: String(attendee.dateOfBirth),
			checkedIn: isFlagSet(attendee.checkedIn),
			hasParentalConsent: isFlagSet(attendee.hasParentalConcent),
		};
	}

	async function saveDetails(attendee: Attendee, details: AttendeeDetails, previous: AttendeeDetails) {
		const error = await updateAttendee(attendee.id, details);
		if (error) return error;
		const updated: Attendee = {
			...attendee,
			firstName: details.firstName.trim(),
			lastName: details.lastName.trim(),
			dateOfBirth: details.dateOfBirth as unknown as number,
			checkedIn: details.checkedIn ? "1" : "0",
			hasParentalConcent: details.hasParentalConsent ? "1" : "0",
		};
		setAttendees((prev) => prev?.map((a) => (a.id === attendee.id ? updated : a)) ?? prev);
		setEditing(null);
		setNotice({
			text: `Saved changes to ${fullName(updated)}.`,
			undo: async () => {
				const failed = await saveDetails(updated, previous, details);
				if (failed) setNotice({ text: `Couldn't undo the changes to ${fullName(updated)}.` });
			},
		});
		return null;
	}

	function onSearchKey(event: React.KeyboardEvent<HTMLInputElement>) {
		if (event.key === "Escape") setQuery("");
		if (
			event.key === "Enter" &&
			visible.length === 1 &&
			!isFlagSet(visible[0].checkedIn)
		) {
			toggle(visible[0], true);
		}
	}

	const progress = counts.all > 0 ? (counts.in / counts.all) * 100 : 0;

	return (
		<div className="flex flex-col gap-6">
			<header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<p className="font-display text-lg font-semibold text-fern">KiwiHacks</p>
					<h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
						Check-in desk
					</h1>
				</div>
				<div className="sm:w-64" aria-live="polite">
					<p className="text-muted">
						<span className="font-display text-3xl font-bold text-ink tabular-nums">
							{counts.in}
						</span>{" "}
						of <span className="tabular-nums">{counts.all}</span> here
					</p>
					<div
						className="mt-2 h-2.5 overflow-hidden rounded-full bg-line"
						role="progressbar"
						aria-label="Attendees checked in"
						aria-valuemin={0}
						aria-valuemax={counts.all}
						aria-valuenow={counts.in}
					>
						<div
							className="h-full rounded-full bg-fern transition-[width] duration-500"
							style={{ width: `${progress}%` }}
						/>
					</div>
				</div>
			</header>

			<div className="sticky top-0 z-10 -mx-4 flex flex-col gap-3 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:px-8">
				<label className="relative block">
					<span className="sr-only">Search attendees</span>
					<input
						ref={searchRef}
						autoFocus
						type="search"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						onKeyDown={onSearchKey}
						placeholder="Type a name or ticket number"
						className="w-full rounded-xl border-2 border-ink/80 bg-card px-4 py-3.5 pr-12 text-lg outline-none placeholder:text-muted focus:border-fern focus:ring-4 focus:ring-fern/20"
					/>
					<kbd className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 rounded border border-line px-2 py-0.5 text-sm text-muted sm:block">
						/
					</kbd>
				</label>
				<div
					className="flex gap-2 overflow-x-auto pb-1"
					role="tablist"
					aria-label="Filter attendees"
				>
					{(Object.keys(FILTER_LABELS) as Filter[]).map((key) => {
						const active = filter === key;
						const warn = key === "consent" && counts.consent > 0;
						return (
							<button
								key={key}
								role="tab"
								aria-selected={active}
								onClick={() => setFilter(key)}
								className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-fern/30 ${
									active
										? "border-ink bg-ink text-paper"
										: "border-line bg-card text-ink hover:border-ink/50"
								}`}
							>
								{FILTER_LABELS[key]}
								<span
									className={`rounded-full px-1.5 text-xs tabular-nums ${
										warn && !active
											? "bg-pohutukawa-soft text-pohutukawa"
											: active
												? "bg-paper/20"
												: "bg-paper text-muted"
									}`}
								>
									{counts[key]}
								</span>
							</button>
						);
					})}
				</div>
			</div>

			{attendees === null && !loadError && (
				<p className="py-16 text-center text-muted">Loading the attendee list…</p>
			)}

			{loadError && (
				<div className="rounded-xl border-2 border-pohutukawa bg-pohutukawa-soft p-4">
					<p className="font-semibold text-pohutukawa">
						The attendee list didn&apos;t load.
					</p>
					<p className="mt-1 text-sm">Check the venue Wi-Fi, then try again.</p>
					<button
						onClick={loadAttendees}
						className="mt-3 rounded-lg bg-ink px-4 py-2 font-semibold text-paper outline-none focus-visible:ring-4 focus-visible:ring-fern/30"
					>
						Try again
					</button>
				</div>
			)}

			{attendees !== null && visible.length === 0 && (
				<div className="py-16 text-center">
					<p className="font-display text-2xl font-bold">
						No one matches “{query || FILTER_LABELS[filter]}”
					</p>
					<p className="mt-2 text-muted">
						Check the spelling, try their ticket number, or{" "}
						<button
							className="font-semibold text-fern underline underline-offset-2"
							onClick={() => {
								setQuery("");
								setFilter("all");
							}}
						>
							show everyone
						</button>
						.
					</p>
				</div>
			)}

			<ul className="flex flex-col gap-3">
				{visible.map((attendee) => {
					const here = isFlagSet(attendee.checkedIn);
					const consent = isFlagSet(attendee.hasParentalConcent);
					const age = ageOn(attendee.dateOfBirth);
					const busy = pending.has(attendee.id);
					return (
						<li
							key={attendee.id}
							className={`ticket flex rounded-xl drop-shadow-[0_0_1px_rgb(23_38_31/0.5)] ${here ? "opacity-80" : ""}`}
						>
							<div className="ticket-stub flex shrink-0 flex-col items-center justify-center gap-2 py-4">
								<span className="text-xs text-muted">Ticket</span>
								<span className="font-display text-xl font-bold tabular-nums">
									{padTicketNumber(attendee.id)}
								</span>
								<span
									aria-hidden
									className={`size-4 rounded-full border border-line ${
										here
											? `punch bg-paper ${justPunched === attendee.id ? "punch-in" : ""}`
											: "bg-transparent"
									}`}
								/>
							</div>
							<div className="flex min-w-0 flex-1 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-4 sm:pl-6">
								<div className="min-w-0 flex-1">
									<p className="truncate font-display text-xl font-bold">
										{fullName(attendee)}
									</p>
									<p className="text-sm text-muted">
										{age !== null
											? `${age} years old, born ${formatDob(attendee.dateOfBirth)}`
											: formatDob(attendee.dateOfBirth)}
									</p>
									<div className="mt-2 flex flex-wrap gap-2 text-sm font-semibold">
										{here ? (
											<span className="rounded-md bg-fern-soft px-2 py-0.5 text-fern">
												Checked in
											</span>
										) : (
											<span className="rounded-md bg-kowhai-soft px-2 py-0.5 text-ink">
												Not here yet
											</span>
										)}
										{!consent && (
											<span className="rounded-md bg-pohutukawa-soft px-2 py-0.5 text-pohutukawa">
												No parental consent form
											</span>
										)}
										{attendee.lastName === "" && (
											<span className="rounded-md bg-pohutukawa-soft px-2 py-0.5 text-pohutukawa">
												No last name
											</span>
										)}
									</div>
								</div>
								<div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
									{!consent && (
										<button
											disabled={busy}
											onClick={() => recordConsent(attendee, true)}
											className="w-full rounded-lg bg-fern px-5 py-2.5 font-semibold text-white outline-none hover:bg-ink focus-visible:ring-4 focus-visible:ring-fern/30 disabled:opacity-50 sm:w-auto"
										>
											Add consent form
										</button>
									)}
									{here ? (
										<button
											disabled={busy}
											onClick={() => toggle(attendee, false)}
											className="rounded-lg px-3 py-2 text-sm font-semibold text-muted underline underline-offset-2 outline-none hover:text-ink focus-visible:ring-4 focus-visible:ring-fern/30 disabled:opacity-50"
										>
											Undo check-in
										</button>
									) : consent ? (
										<button
											disabled={busy}
											onClick={() => toggle(attendee, true)}
											className="w-full rounded-lg bg-fern px-5 py-2.5 font-semibold text-white outline-none hover:bg-ink focus-visible:ring-4 focus-visible:ring-fern/30 disabled:opacity-50 sm:w-auto"
										>
											Check in
										</button>
									) : (
										<button
											disabled={busy}
											onClick={() => toggle(attendee, true)}
											className="w-full rounded-lg border-2 border-pohutukawa px-4 py-2 font-semibold text-pohutukawa outline-none hover:bg-pohutukawa-soft focus-visible:ring-4 focus-visible:ring-pohutukawa/30 disabled:opacity-50 sm:w-auto"
										>
											Check in without form
										</button>
									)}
									<button
										disabled={busy}
										onClick={() => setEditing(attendee)}
										aria-label={`Edit ${fullName(attendee)}`}
										className="rounded-lg border-2 border-line px-4 py-2 font-semibold text-ink outline-none hover:border-ink/50 focus-visible:ring-4 focus-visible:ring-fern/30 disabled:opacity-50"
									>
										Edit
									</button>
								</div>
							</div>
						</li>
					);
				})}
			</ul>

			{editing && (
				<EditAttendeeDialog
					key={editing.id}
					attendee={editing}
					onSave={(details) => saveDetails(editing, details, detailsOf(editing))}
					onClose={() => setEditing(null)}
				/>
			)}

			<div
				aria-live="polite"
				className="pointer-events-none fixed inset-x-0 bottom-4 flex justify-center px-4"
			>
				{notice && (
					<div className="pointer-events-auto flex items-center gap-4 rounded-xl bg-ink px-4 py-3 text-paper shadow-lg">
						<span>{notice.text}</span>
						{notice.undo && (
							<button
								onClick={() => {
									notice.undo?.();
									setNotice(null);
								}}
								className="rounded-md font-semibold text-kowhai underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-kowhai"
							>
								Undo
							</button>
						)}
					</div>
				)}
			</div>
		</div>
	);
}
