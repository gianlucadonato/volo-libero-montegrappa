"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { SidebarGroup } from "@/components/ui/sidebar";
import { useAuthHref } from "@/hooks/use-auth-href";
import { useCloseMenu } from "@/hooks/use-close-menu";
import { cn } from "@/lib/utils";

const buttonClass =
	"flex h-12 flex-auto items-center justify-center rounded-full px-4 text-sm font-bold whitespace-nowrap transition-colors focus-visible:ring-4 focus-visible:ring-brand-navy/40 focus-visible:outline-none lg:h-10";

/** Joining the club, the menu's main action, then logging in and signing up. */
export function NavMembership({ isLoggedIn }: { isLoggedIn: boolean }) {
	const t = useTranslations("NavMain");
	const tAuth = useTranslations("NavAuth");
	const closeMenu = useCloseMenu();
	// Both come back to the page the user was reading.
	const { loginHref, signupHref } = useAuthHref();

	return (
		<SidebarGroup className="gap-2 px-4">
			<Link
				href="/membership"
				onClick={closeMenu}
				className={cn(
					buttonClass,
					"w-full flex-none bg-brand-lime font-heading text-base text-brand-ink uppercase hover:bg-brand-ink hover:text-white lg:text-sm",
				)}
			>
				{t("membership")}
			</Link>
			{!isLoggedIn && (
				// The two buttons stack where the labels are too long for one row.
				<div className="flex flex-wrap gap-2">
					{[
						{ label: tAuth("login"), href: loginHref },
						{ label: tAuth("signup"), href: signupHref },
					].map(({ label, href }) => (
						<Link
							key={label}
							href={href}
							onClick={closeMenu}
							className={cn(
								buttonClass,
								"border border-brand-ink/20 bg-white hover:border-brand-ink",
							)}
						>
							{label}
						</Link>
					))}
				</div>
			)}
		</SidebarGroup>
	);
}
