"use client";

import { createContext, useContext } from "react";
import type { SocialProvider } from "@/lib/social-providers";

const SocialProvidersContext = createContext<SocialProvider[]>([]);

/**
 * The social sign-in providers configured on the server. Read from the server
 * env at request time and handed down by the root layout, because the sign-in
 * form also lives in modals all over the site, and a `NEXT_PUBLIC_*` flag
 * would be frozen into the image at build time.
 */
export function SocialProvidersProvider({
	providers,
	children,
}: {
	providers: SocialProvider[];
	children: React.ReactNode;
}) {
	return (
		<SocialProvidersContext.Provider value={providers}>
			{children}
		</SocialProvidersContext.Provider>
	);
}

export function useSocialProviders() {
	return useContext(SocialProvidersContext);
}
