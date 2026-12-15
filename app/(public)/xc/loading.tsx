import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<div>
			<Skeleton className="h-80 w-full rounded-none md:h-96" />
			<div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2">
				<Skeleton className="h-64 w-full rounded-3xl" />
				<Skeleton className="h-64 w-full rounded-3xl" />
			</div>
			<div className="mx-auto grid max-w-6xl gap-6 px-4 md:grid-cols-3">
				<Skeleton className="h-96 w-full rounded-3xl" />
				<Skeleton className="h-96 w-full rounded-3xl" />
				<Skeleton className="h-96 w-full rounded-3xl" />
			</div>
		</div>
	);
}
