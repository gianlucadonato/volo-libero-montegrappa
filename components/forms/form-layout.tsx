import { Loader2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Switch } from "@/components/ui/switch";

/** A titled card grouping related fields. */
export function FormSection({
	title,
	description,
	children,
}: {
	title: string;
	description?: string;
	children: ReactNode;
}) {
	return (
		<section className="rounded-3xl border bg-card p-6 shadow-sm md:p-8">
			<h2 className="font-heading text-xl uppercase">{title}</h2>
			{description && (
				<p className="mt-1 text-sm text-muted-foreground">{description}</p>
			)}
			<div className="mt-6 space-y-6">{children}</div>
		</section>
	);
}

/** A switch with its label and hint on the left, as a full-width row. */
export function SwitchRow({
	id,
	label,
	description,
	checked,
	disabled,
	onCheckedChange,
}: {
	id: string;
	label: string;
	description: string;
	checked: boolean;
	disabled?: boolean;
	onCheckedChange: (checked: boolean) => void;
}) {
	return (
		<div className="flex items-start justify-between gap-4 rounded-2xl border p-4">
			<div>
				<label htmlFor={id} className="text-sm font-semibold">
					{label}
				</label>
				<p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
			</div>
			<Switch
				id={id}
				checked={checked}
				disabled={disabled}
				onCheckedChange={onCheckedChange}
			/>
		</div>
	);
}

/** The asterisk after the label of a required field. */
export const Required = () => (
	<span className="text-red-600" aria-hidden="true">
		{" "}
		*
	</span>
);

/** The uploaded cover, shown whole, with a button to remove it. */
export function CoverPreview({
	src,
	removeLabel,
	onRemove,
}: {
	src: string;
	removeLabel: string;
	onRemove: () => void;
}) {
	return (
		<div className="flex flex-col items-start gap-3">
			<div className="relative aspect-4/3 w-full max-w-md overflow-hidden rounded-2xl bg-muted">
				<Image
					src={src}
					alt=""
					fill
					sizes="448px"
					className="object-contain"
					priority
				/>
			</div>
			<button
				type="button"
				onClick={onRemove}
				className="inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors hover:bg-muted"
			>
				<X className="size-4" aria-hidden="true" />
				{removeLabel}
			</button>
		</div>
	);
}

/** Cancel and submit, in view while scrolling a long form. */
export function FormSaveBar({
	hint,
	cancelHref,
	cancelLabel,
	submitLabel,
	busy,
}: {
	hint: string;
	cancelHref: string;
	cancelLabel: string;
	submitLabel: string;
	busy: boolean;
}) {
	return (
		<div className="sticky bottom-0 z-10 -mx-4 border-t bg-background/90 px-4 py-4 backdrop-blur md:mx-0 md:rounded-2xl md:border md:px-6">
			<div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
				<p className="text-center text-xs text-muted-foreground sm:text-left">
					{hint}
				</p>
				<div className="flex flex-col-reverse gap-3 sm:flex-row">
					<Link
						href={cancelHref}
						className="inline-flex h-11 items-center justify-center rounded-full border px-6 font-semibold transition-colors hover:bg-muted"
					>
						{cancelLabel}
					</Link>
					<button
						type="submit"
						disabled={busy}
						className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-brand-navy px-6 font-bold text-white transition-colors hover:bg-brand-ink focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none disabled:opacity-60"
					>
						{busy && <Loader2 className="size-4 animate-spin" />}
						{submitLabel}
					</button>
				</div>
			</div>
		</div>
	);
}
