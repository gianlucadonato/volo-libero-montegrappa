import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { SocialProvidersProvider } from "@/components/auth/SocialProvidersContext";
import ModalProvider from "@/components/modals/providers";
import QueryProvider from "@/components/providers/QueryProvider";
import { TailwindIndicator } from "@/components/TailwindIndicator";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { constructMetadata } from "@/config/site";
import { fontCaveat, fontJetBrainsMono, fontMontserrat } from "@/fonts";
import { enabledSocialProviders } from "@/lib/social-providers";
import { cn } from "@/lib/utils";
import "./globals.css";

interface RootLayoutProps {
	children: React.ReactNode;
}

export const metadata = constructMetadata();

export default async function RootLayout({ children }: RootLayoutProps) {
	const locale = await getLocale();
	const messages = await getMessages();

	return (
		<html lang={locale} suppressHydrationWarning>
			<head>
				<meta
					name="viewport"
					content="width=device-width, initial-scale=1, maximum-scale=1"
				/>
			</head>
			<body
				className={cn(
					"min-h-screen bg-background font-sans antialiased",
					fontMontserrat.variable,
					fontJetBrainsMono.variable,
					fontCaveat.variable,
				)}
			>
				<QueryProvider>
					<NextIntlClientProvider messages={messages}>
						<ThemeProvider
							attribute="class"
							defaultTheme="light"
							enableSystem
							disableTransitionOnChange
						>
							<TooltipProvider delayDuration={0}>
								<SocialProvidersProvider providers={enabledSocialProviders()}>
									<ModalProvider>{children}</ModalProvider>
								</SocialProvidersProvider>
							</TooltipProvider>
							<Toaster
								toastOptions={{ style: { marginTop: "60px" } }}
								position="top-right"
								richColors
								closeButton
							/>
							<TailwindIndicator />
						</ThemeProvider>
					</NextIntlClientProvider>
				</QueryProvider>
			</body>
		</html>
	);
}
