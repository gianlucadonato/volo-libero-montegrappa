import { Skeleton } from "@/components/ui/skeleton";

export default async function Loading() {
	return (
		<div className="mb-8 flex flex-col gap-1">
			<Skeleton className="h-64 w-full rounded-none md:h-80" />
			<Skeleton className="h-[500px] w-full rounded-lg" />
			<Skeleton className="h-[32px] w-full rounded-lg" />
		</div>
	);
}
