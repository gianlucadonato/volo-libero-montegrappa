"use client";

import type { Dispatch, SetStateAction } from "react";
import { Drawer } from "vaul";

import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

interface ModalProps {
	children: React.ReactNode;
	className?: string;
	showModal?: boolean;
	setShowModal?: Dispatch<SetStateAction<boolean>>;
	onClose?: () => void;
	desktopOnly?: boolean;
	preventDefaultClose?: boolean;
}

export function Modal({
	children,
	className,
	showModal,
	setShowModal,
	onClose,
	desktopOnly,
	preventDefaultClose,
}: ModalProps) {
	const closeModal = ({ dragged }: { dragged?: boolean } = {}) => {
		if (preventDefaultClose && !dragged) {
			return;
		}
		// fire onClose event if provided
		onClose?.();

		// if setShowModal is defined, use it to close modal
		if (setShowModal) {
			setShowModal(false);
		}
	};
	const { isMobile } = useMediaQuery();

	if (isMobile && !desktopOnly) {
		return (
			<Drawer.Root
				open={setShowModal ? showModal : true}
				onOpenChange={(open) => {
					if (!open) {
						closeModal({ dragged: true });
					}
				}}
			>
				<Drawer.Overlay className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm" />
				<Drawer.Portal>
					<Drawer.Content
						className={cn(
							// Never taller than the screen; what doesn't fit scrolls (vaul
							// only drags the sheet closed once the content is scrolled to the top).
							"fixed inset-x-0 bottom-0 z-50 mt-24 flex max-h-[calc(100dvh-6rem)] flex-col overflow-hidden rounded-t-[10px] border bg-background",
							className,
						)}
					>
						<div className="flex w-full shrink-0 items-center justify-center bg-inherit">
							<div className="my-3 h-1.5 w-16 rounded-full bg-muted-foreground/20" />
						</div>
						<div className="min-h-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
							{children}
						</div>
					</Drawer.Content>
					<Drawer.Overlay />
				</Drawer.Portal>
			</Drawer.Root>
		);
	}
	return (
		<Dialog
			open={setShowModal ? showModal : true}
			onOpenChange={(open) => {
				if (!open) {
					closeModal();
				}
			}}
		>
			<DialogContent
				onOpenAutoFocus={(e) => e.preventDefault()}
				onCloseAutoFocus={(e) => e.preventDefault()}
				className={cn(
					// Taller content scrolls instead of being cut off. Centred, so a
					// 10rem margin keeps its top clear of the fixed header (h-18, z-100).
					"max-h-[calc(100dvh-10rem)] overflow-y-auto overscroll-contain p-0 md:max-w-md md:rounded-2xl md:border",
					className,
				)}
			>
				{children}
			</DialogContent>
		</Dialog>
	);
}
