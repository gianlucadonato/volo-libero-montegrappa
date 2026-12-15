import { Skeleton } from "@/components/ui/skeleton";

export default async function Loading() {
	return (
		<div className="flex flex-col gap-5">
			<Skeleton className="h-80 w-full rounded-none md:h-[28rem]" />

			<div className="container mx-auto">
				<Skeleton className="mb-10 h-[500px] w-full rounded-lg" />
				<Skeleton className="h-[500px] w-full rounded-lg" />
			</div>
		</div>
	);
}
