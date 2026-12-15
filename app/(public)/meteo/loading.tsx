import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<div>
			<Skeleton className="h-64 w-full rounded-none md:h-80" />
			<div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
				<div className="grid gap-6 md:grid-cols-2">
					<Skeleton className="h-96 w-full rounded-3xl" />
					<Skeleton className="h-96 w-full rounded-3xl" />
				</div>
			</div>
		</div>
	);
}
