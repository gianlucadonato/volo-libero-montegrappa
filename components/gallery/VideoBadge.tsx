import { Play } from "lucide-react";
import formatDuration from "@/helpers/formatDuration";

/** Marks a thumbnail as a video, with its length. */
export default function VideoBadge({ duration }: { duration: number | null }) {
	return (
		<span className="pointer-events-none absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-brand-ink/75 px-2 py-1 text-xs font-semibold text-white tabular-nums">
			<Play className="size-3 fill-current" aria-hidden="true" />
			{duration !== null && formatDuration(duration)}
		</span>
	);
}
