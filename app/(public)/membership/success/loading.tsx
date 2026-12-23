import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
	return (
		<div className="bg-slate-50">
			<Skeleton className="h-96 w-full rounded-none" />
			<div className="mx-auto max-w-3xl space-y-6 px-4 py-12 md:py-16">
				<Skeleton className="h-64 rounded-3xl" />
				<Skeleton className="h-52 rounded-3xl" />
			</div>
		</div>
	);
}
