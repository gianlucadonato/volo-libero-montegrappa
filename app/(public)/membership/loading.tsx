import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<div className="bg-slate-50">
			<Skeleton className="h-64 w-full rounded-none md:h-80" />
			<div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:py-16 lg:grid-cols-[1fr_24rem]">
				<Skeleton className="h-[500px] rounded-3xl lg:order-last" />
				<Skeleton className="h-[500px] rounded-3xl" />
			</div>
		</div>
	);
}
