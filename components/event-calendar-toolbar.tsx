import type { CalendarController } from "@fullcalendar/react";
import {
	EventCalendarNextIcon,
	EventCalendarPrevIcon,
} from "@/components/event-calendar-icons";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface EventCalendarToolbarProps {
	className?: string;
	controller: CalendarController;
	availableViews: string[];
	addButton?: {
		isPrimary?: boolean;
		text?: string;
		hint?: string;
		click?: (ev: MouseEvent) => void;
	};
}

export function EventCalendarToolbar({
	className,
	controller,
	availableViews,
	addButton,
}: EventCalendarToolbarProps) {
	const buttons = controller.getButtonState();

	return (
		<div
			className={cn(
				// Phones: arrows and title on one line, view tabs wrap below.
				// Wider: arrows left, title centred, tabs right.
				"flex flex-wrap items-center justify-between gap-3 sm:grid sm:grid-cols-[1fr_auto_1fr]",
				className,
			)}
		>
			{addButton && (
				<Button
					onClick={(ev) => addButton.click?.(ev.nativeEvent)}
					aria-label={addButton.hint}
				>
					{addButton.text}
				</Button>
			)}
			<ButtonGroup className="sm:justify-self-start">
				<Button
					onClick={() => controller.prev()}
					disabled={buttons.prev.isDisabled}
					aria-label={buttons.prev.hint}
					variant="outline"
					size="icon"
				>
					<EventCalendarPrevIcon />
				</Button>
				<Button
					onClick={() => controller.today()}
					aria-label={buttons.today.hint}
					variant="outline"
				>
					{buttons.today.text}
				</Button>
				<Button
					onClick={() => controller.next()}
					disabled={buttons.next.isDisabled}
					aria-label={buttons.next.hint}
					variant="outline"
					size="icon"
				>
					<EventCalendarNextIcon />
				</Button>
			</ButtonGroup>
			<div className="whitespace-nowrap text-lg font-semibold sm:justify-self-center sm:text-xl">
				{controller.view?.title}
			</div>
			<Tabs
				className="sm:justify-self-end"
				value={controller.view?.type ?? availableViews[0]}
			>
				<TabsList>
					{availableViews.map((availableView) => (
						<TabsTrigger
							key={availableView}
							value={availableView}
							onClick={() => controller.changeView(availableView)}
							aria-label={buttons[availableView]?.hint}
						>
							{buttons[availableView]?.text}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
		</div>
	);
}
