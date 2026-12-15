"use client";

import { PencilLine, Undo2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
	Coupon,
	Payment,
	User,
	UserMembership,
} from "@/prisma/generated/client";
import { UserForm } from "./forms/user-form";
import { ProfileCards } from "./profile/ProfileCards";
import { ProfileDetailsGroups } from "./profile/ProfileDetailsGroups";
import { ProfilePayments } from "./profile/ProfilePayments";

type Member = User & {
	payments: Payment[];
	memberships: UserMembership[];
	coupons: Coupon[];
};

/**
 * The member's own profile: their details (editable in place) and payments on
 * the left, their membership cards and Flycard coupon on the right. On phones
 * the cards come first, since showing the card is what the page is opened for
 * most often.
 */
export default function ProfileView({
	user,
	yearOnSale,
	canBuy,
	firstYear,
}: {
	user: Member;
	/** The membership year on sale. */
	yearOnSale: number;
	/** Whether the year on sale can be bought by this user right now. */
	canBuy: boolean;
	/** The first season the user was a member, or null if never. */
	firstYear: number | null;
}) {
	const t = useTranslations("ProfileView");
	const [editMode, setEditMode] = useState(false);
	const [profile, setProfile] = useState(user);

	return (
		<div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:py-16 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
			{/* Between phone and desktop the column is the full page width: the card
			    and the coupons share it side by side instead of stretching. */}
			<aside className="grid gap-10 md:grid-cols-2 md:items-start lg:sticky lg:top-24 lg:order-2 lg:grid-cols-1 lg:self-start">
				<ProfileCards
					userId={user.id}
					firstName={profile.firstName}
					lastName={profile.lastName}
					memberId={user.memberId}
					firstYear={firstYear}
					memberships={user.memberships}
					coupons={user.coupons}
					yearOnSale={yearOnSale}
					canBuy={canBuy}
				/>
			</aside>

			<div className="min-w-0 space-y-14 lg:order-1">
				<section aria-labelledby="profile-details">
					<div className="flex items-center justify-between gap-4">
						<h2
							id="profile-details"
							className="font-heading text-2xl uppercase md:text-3xl"
						>
							<span className="highlight">{t("profile_details")}</span>
						</h2>
						<Button
							variant="outline"
							className="gap-2 rounded-full"
							onClick={() => setEditMode(!editMode)}
						>
							{editMode ? (
								<Undo2 className="size-4" aria-hidden />
							) : (
								<PencilLine className="size-4" aria-hidden />
							)}
							{editMode ? t("cancel") : t("edit")}
						</Button>
					</div>
					<div className="mt-6">
						{editMode ? (
							<div className="rounded-3xl border bg-card p-5 sm:p-8">
								<UserForm
									user={profile}
									onSave={(saved) => {
										setProfile({ ...profile, ...saved });
										setEditMode(false);
									}}
								/>
							</div>
						) : (
							<ProfileDetailsGroups user={profile} />
						)}
					</div>
				</section>

				{user.payments.length > 0 && (
					<ProfilePayments payments={user.payments} />
				)}
			</div>
		</div>
	);
}
