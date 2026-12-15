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
		// Side by side (lg), cards in a row share the tallest one's height: the
		// list fills its card instead of stopping at 20rem, which stays its
		// minimum. Stacked on smaller screens, 20rem is the cap. The basis is
		// 0px, not flex-1's 0%: a percentage counts as the content size while
		// the card's height is unknown, and the whole list would set it.
		<ul className="-mx-2 max-h-80 divide-y overflow-y-auto lg:max-h-none lg:min-h-80 lg:grow lg:basis-0">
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
