import { AppSidebar } from "@/components/layout/AppSidebar";
import Footer from "@/components/layout/Footer";
import { LanguageBanner } from "@/components/layout/LanguageBanner";
import Navbar from "@/components/layout/Navbar";
import {
	SidebarInset,
	SidebarProvider,
	SidebarTrigger,
} from "@/components/ui/sidebar";
import { languageBanner } from "@/lib/locale-banner";
import { getSessionUser } from "@/lib/session";
import type { UserRole } from "@/prisma/generated/enums";

export default async function PublicLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const sessionUser = await getSessionUser();
	const banner = await languageBanner();

	return (
		<SidebarProvider defaultOpen={false}>
			<SidebarInset className="relative w-full">
				<header className="fixed inset-x-0 top-0 z-100 flex h-18 shrink-0 items-center gap-2 border-b bg-white px-4">
					<Navbar />
					<SidebarTrigger className="mr-1 ml-auto rotate-180" />
				</header>
				<main className="w-full pt-18">
					{banner && (
						<LanguageBanner locale={banner.locale} text={banner.text} />
					)}
					{children}
				</main>
				<Footer />
			</SidebarInset>
			<AppSidebar
				side="right"
				initialRole={sessionUser?.role as UserRole | undefined}
				initialLoggedIn={Boolean(sessionUser)}
			/>
		</SidebarProvider>
	);
}
