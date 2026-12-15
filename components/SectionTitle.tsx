import { cn } from "@/lib/utils";

/**
 * The site's section heading: uppercase, centred, with the second part on the
 * lime highlight. `inline` keeps both parts on one line when there is room.
 */
export default function SectionTitle({
	title,
	highlight,
	inline = false,
	className,
}: {
	title: string;
	highlight: string;
	inline?: boolean;
	className?: string;
}) {
	return (
		<h2
			className={cn(
				"text-center font-heading text-2xl uppercase sm:text-3xl",
				className,
			)}
		>
			<span className={inline ? "mr-2" : "block"}>{title}</span>
			<span className="highlight">{highlight}</span>
		</h2>
	);
}
