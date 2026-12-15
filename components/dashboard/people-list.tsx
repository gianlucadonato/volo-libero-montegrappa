import Link from "next/link";
import type { ReactNode } from "react";

/** A scrolling list of people, each linking to their admin page. */
export function PeopleList({
	people,
	empty,
}: {
	people: { id: string; name: string; detail: ReactNode }[];
	empty: ReactNode;
}) {
	if (people.length === 0) {
		return <p className="text-sm text-muted-foreground">{empty}</p>;
	}
	return (
		<ul className="-mx-2 max-h-80 divide-y overflow-y-auto">
			{people.map((person) => (
				<li key={person.id}>
					<Link
						href={`/admin/users/${person.id}`}
						className="flex flex-col gap-0.5 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
					>
						<span className="font-medium">{person.name}</span>
						<span className="min-w-0 truncate text-sm text-muted-foreground">
							{person.detail}
						</span>
					</Link>
				</li>
			))}
		</ul>
	);
}
