import { useSidebar } from "@/components/ui/sidebar";

/** Tailwind's `lg`, where the header starts showing its own links. */
const headerLinksQuery = "(min-width: 1024px)";

/**
 * Closes the side menu once the visitor has chosen something in it. On desktop
 * it stays open: there it sits beside the page instead of covering it.
 */
export function useCloseMenu() {
	const { setOpen, setOpenMobile } = useSidebar();

	return () => {
		if (window.matchMedia(headerLinksQuery).matches) return;
		// Below `md` the menu is a sheet, above it a panel, each with its own state.
		setOpenMobile(false);
		setOpen(false);
	};
}
