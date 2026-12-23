"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Suspense } from "react";
import { AuthLink } from "@/components/auth/AuthLink";
import { SocialLogin } from "@/components/auth/SocialLogin";
import { LoginForm } from "@/components/forms/login-form";

export default function Login({
	onClick,
	callbackUrl,
}: {
	onClick?: () => void;
	/**
	 * Where the login, Google and the signup link lead, whatever step comes in
	 * between (verifying the email, completing the profile).
	 */
	callbackUrl?: string;
}) {
	const t = useTranslations("LoginPage");
	const pathname = usePathname();
	return (
		<div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-87.5">
			<div className="flex flex-col space-y-2 text-center">
				<Image
					src="/logo/LOGO_CLUB.png"
					alt="logo club"
					className="mx-auto"
					width={100}
					height={100}
				/>
				<h1 className="text-2xl font-semibold tracking-tight">
					{t("welcome")}
				</h1>
				<p className="text-sm text-muted-foreground">{t("access_account")}</p>
			</div>
			<Suspense>
				<LoginForm onClick={onClick} callbackUrl={callbackUrl} />
			</Suspense>
			<Suspense>
				{/* In the sign-in modal the user stays on the page they are reading. */}
				<SocialLogin
					defaultTarget={callbackUrl ?? (onClick ? pathname : "/profile")}
				/>
			</Suspense>
			<p className="px-8 text-center text-sm text-muted-foreground">
				<Suspense>
					<AuthLink
						href="/signup"
						callbackUrl={callbackUrl}
						onClick={onClick}
						className="hover:text-brand underline underline-offset-4"
					>
						{t("dont_have_account")}
					</AuthLink>
				</Suspense>
			</p>
		</div>
	);
}
