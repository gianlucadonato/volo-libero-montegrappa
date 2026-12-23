"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
	Collapsible,
	CollapsibleContent,
	CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import activeUrl from "@/helpers/activeUrl";
import { useCloseMenu } from "@/hooks/use-close-menu";
import { cn } from "@/lib/utils";
import type { NavMainItem } from "@/types";

const activeClass = "data-active:font-bold data-active:text-brand-lime";

export function NavMain({
	items,
	groupLabel,
	compact = false,
}: {
	items: NavMainItem[];
	groupLabel?: string;
	/** Plain and smaller, for the admin links. */
	compact?: boolean;
}) {
	const t = useTranslations("NavMain");
	const pathname = usePathname();
	const closeMenu = useCloseMenu();

	// A group is not a link itself: only the pages inside it are.
	const current = activeUrl(
		pathname,
		items.flatMap((item) => (item.items ?? [item]).map(({ url }) => url)),
	);
	const itemClass = cn(
		"gap-3 px-3 data-active:bg-white/10",
		activeClass,
		compact
			? "h-11 text-base lg:h-9 lg:text-sm"
			: "h-12 font-heading text-lg uppercase data-active:font-bold lg:h-10 lg:text-sm [&_svg]:size-5 lg:[&_svg]:size-4",
	);

	return (
		<SidebarGroup>
			{groupLabel && <SidebarGroupLabel>{groupLabel}</SidebarGroupLabel>}
			<SidebarMenu>
				{items.map((item) => {
					if (item.hidden) return null;
					const hasCurrent = item.items?.some(({ url }) => url === current);
					return item.items ? (
						<Collapsible
							// The key opens the group again when a link elsewhere on the
							// site leads into it.
							key={`${item.title}-${hasCurrent}`}
							asChild
							defaultOpen={hasCurrent}
							className="group/collapsible"
						>
							<SidebarMenuItem>
								<CollapsibleTrigger asChild>
									<SidebarMenuButton className={itemClass}>
										{item.icon && <item.icon />}
										<span>{t(item.title)}</span>
										<ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
									</SidebarMenuButton>
								</CollapsibleTrigger>
								<CollapsibleContent>
									<SidebarMenuSub className="ml-5 lg:ml-4.5">
										{item.items.map((subItem) => {
											if (subItem.hidden) return null;
											const isActive = subItem.url === current;
											return (
												<SidebarMenuSubItem key={subItem.title}>
													<SidebarMenuSubButton
														asChild
														isActive={isActive}
														className={cn(
															"h-11 px-3 data-[size=md]:text-base lg:h-8 lg:data-[size=md]:text-sm",
															activeClass,
														)}
													>
														<Link
															href={subItem.url}
															aria-current={isActive ? "page" : undefined}
															className={cn(
																subItem.disabled &&
																	"cursor-not-allowed opacity-80",
															)}
															onClick={() => !subItem.disabled && closeMenu()}
														>
															<span>{t(subItem.title)}</span>
														</Link>
													</SidebarMenuSubButton>
												</SidebarMenuSubItem>
											);
										})}
									</SidebarMenuSub>
								</CollapsibleContent>
							</SidebarMenuItem>
						</Collapsible>
					) : (
						<SidebarMenuItem key={item.title}>
							<SidebarMenuButton
								asChild
								isActive={item.url === current}
								className={itemClass}
							>
								<Link
									href={item.disabled ? "#" : item.url}
									aria-current={item.url === current ? "page" : undefined}
									className={cn(
										item.disabled && "cursor-not-allowed opacity-80",
									)}
									onClick={() => !item.disabled && closeMenu()}
								>
									{item.icon && <item.icon />}
									<span>{t(item.title)}</span>
								</Link>
							</SidebarMenuButton>
						</SidebarMenuItem>
					);
				})}
			</SidebarMenu>
		</SidebarGroup>
	);
}
