"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { ArrowUpDown, MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type OnboardingStatus, onboardingStatus } from "@/helpers/onboarding";
import {
	italianYear,
	type MembershipFilter,
	matchesMembershipFilter,
	type SeasonStanding,
	seasonMembershipDate,
	seasonStanding,
} from "@/lib/admin-users";
import type { DataTableFeatures } from "@/lib/data-table";
import type { AdminUser } from "@/types";
import { USER_FIELDS } from "./user-table-fields";

const STATUS_BADGE: Record<
	OnboardingStatus,
	"default" | "secondary" | "destructive" | "outline"
> = {
	complete: "outline",
	incomplete: "secondary",
	unverified: "destructive",
};

const STANDING_BADGE: Record<
	SeasonStanding,
	"default" | "secondary" | "destructive" | "outline"
> = {
	new: "default",
	renewed: "outline",
	lapsed: "destructive",
	none: "secondary",
};

export default function UsersDataTableColumns({
	setOpen,
	setDialogUser,
	season,
	yearOnSale,
	onDelete,
	onRestore,
}: {
	setOpen: (open: boolean) => void;
	setDialogUser: (user: AdminUser) => void;
	/** The season the membership columns and filter talk about. */
	season: number;
	/** The membership year on sale, which a recorded payment is for. */
	yearOnSale: number;
	/** Asks to delete the user (the table confirms first). */
	onDelete: (user: AdminUser) => void;
	/** Restores a soft-deleted user. */
	onRestore: (user: AdminUser) => void;
}) {
	const t = useTranslations("UsersDataTable");

	const columns: ColumnDef<DataTableFeatures, AdminUser>[] = [
		{
			id: "select",
			header: ({ table }) => (
				<Checkbox
					checked={
						table.getIsAllPageRowsSelected() ||
						(table.getIsSomePageRowsSelected() && "indeterminate")
					}
					onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
					aria-label={t("select_all")}
				/>
			),
			cell: ({ row }) => (
				<Checkbox
					checked={row.getIsSelected()}
					onCheckedChange={(value) => row.toggleSelected(!!value)}
					aria-label={t("select_row")}
				/>
			),
			enableSorting: false,
			enableHiding: false,
		},
		{
			accessorKey: "memberId",
			meta: {
				exportLabel: "ID",
				exportValue: (user) => String(user.memberId),
			},
			header: ({ column }) => {
				return (
					<Button
						variant="ghost"
						className="m-0 p-0"
						onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
					>
						ID
						<ArrowUpDown className="ml-2 size-4" />
					</Button>
				);
			},
			cell: ({ row }) => (
				<div className="lowercase">{row.getValue("memberId")}</div>
			),
		},
		{
			accessorKey: "fullName",
			meta: {
				exportLabel: t("header.name"),
				exportValue: (user) => `${user.firstName} ${user.lastName}`,
			},
			header: t("header.name"),
			accessorFn: (row) => `${row.firstName} ${row.lastName}`,
			cell: ({ row }) => {
				return (
					<Link
						href={`/admin/users/${row.original.id}`}
						className="flex items-center gap-2"
					>
						<div className="capitalize">{row.getValue("fullName")}</div>
						{row.original.deletedAt && (
							<Badge variant="destructive">{t("deleted.badge")}</Badge>
						)}
					</Link>
				);
			},
		},
		{
			// Never shown: the "show deleted" switch filters on it. Deleted users
			// are hidden by default.
			id: "deleted",
			accessorFn: (row) => (row.deletedAt ? "deleted" : "active"),
			filterFn: "equalsString",
			enableHiding: false,
			enableSorting: false,
		},
		{
			// Never shown: the search box filters on it, so one box finds a user by
			// name, email or member id.
			id: "search",
			accessorFn: (row) =>
				`${row.firstName} ${row.lastName} ${row.email} ${row.memberId}`,
			filterFn: "includesString",
			enableHiding: false,
			enableSorting: false,
		},
		{
			accessorKey: "email",
			meta: {
				exportLabel: "Email",
				exportValue: (user) => user.email,
			},
			header: ({ column }) => {
				return (
					<Button
						variant="ghost"
						onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
					>
						Email
						<ArrowUpDown className="ml-2 size-4" />
					</Button>
				);
			},
			cell: ({ row }) => (
				<div className="lowercase">{row.getValue("email")}</div>
			),
		},
		{
			// Where the user stands in the signup flow: an account only counts once
			// the email is verified and the profile complete.
			id: "status",
			accessorFn: (row) => onboardingStatus(row),
			filterFn: "equalsString",
			meta: {
				exportLabel: t("header.status"),
				exportValue: (user) => t(`status.${onboardingStatus(user)}`),
			},
			header: () => <div>{t("header.status")}</div>,
			cell: ({ row }) => {
				const status = onboardingStatus(row.original);
				return (
					<Badge variant={STATUS_BADGE[status]} className="whitespace-nowrap">
						{t(`status.${status}`)}
					</Badge>
				);
			},
		},
		{
			// Where the user stands for the season picked at the top of the page:
			// new member, renewal, lapsed (member the season before) or none. The
			// membership filter narrows on it.
			id: "membership",
			accessorFn: (row) => seasonStanding(row.memberships, season),
			filterFn: (row, columnId, filter: MembershipFilter) =>
				matchesMembershipFilter(filter, row.getValue(columnId)),
			meta: {
				exportLabel: t("header.membership", { season }),
				exportValue: (user) =>
					t(`standing.${seasonStanding(user.memberships, season)}`),
			},
			header: () => <div>{t("header.membership", { season })}</div>,
			cell: ({ row }) => {
				const standing = seasonStanding(row.original.memberships, season);
				return (
					<Badge
						variant={STANDING_BADGE[standing]}
						className="whitespace-nowrap"
					>
						{t(`standing.${standing}`)}
					</Badge>
				);
			},
		},
		{
			// The day the user became a member for the season: the day they paid,
			// for a new member and a renewal alike.
			id: "membershipDate",
			accessorFn: (row) => seasonMembershipDate(row, season)?.getTime(),
			sortUndefined: "last",
			meta: {
				exportLabel: t("header.membership_date", { season }),
				exportValue: (user) => {
					const date = seasonMembershipDate(user, season);
					return date ? format(date, "dd/MM/yyyy") : "";
				},
			},
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="m-0 p-0"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t("header.membership_date", { season })}
					<ArrowUpDown className="ml-2 size-4" />
				</Button>
			),
			cell: ({ row }) => {
				const date = seasonMembershipDate(row.original, season);
				return (
					<div className="font-medium whitespace-nowrap">
						{date ? format(date, "dd/MM/yyyy") : "—"}
					</div>
				);
			},
		},
		{
			// The day the account was opened on the site. The signup filter keeps
			// the users who opened it in one year.
			accessorKey: "createdAt",
			filterFn: (row, _columnId, year: number) =>
				italianYear(row.original.createdAt) === year,
			meta: {
				exportLabel: t("header.created_at"),
				exportValue: (user) => format(user.createdAt, "dd/MM/yyyy HH:mm"),
			},
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="m-0 p-0"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t("header.created_at")}
					<ArrowUpDown className="ml-2 size-4" />
				</Button>
			),
			cell: ({ row }) => {
				const date = format(row.getValue("createdAt"), "dd/MM/yyyy");
				return <div className="font-medium whitespace-nowrap">{date}</div>;
			},
		},
		// Everything the admin can switch on from the column menu. Generated from
		// one registry so a field cannot appear in the table without also being
		// filterable and exportable.
		...USER_FIELDS.map<ColumnDef<DataTableFeatures, AdminUser>>((field) => ({
			id: field.id,
			accessorFn: field.value,
			meta: {
				exportLabel: t(field.label),
				exportValue: field.value,
			},
			header: ({ column }) => (
				<Button
					variant="ghost"
					className="m-0 p-0"
					onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
				>
					{t(field.label)}
					<ArrowUpDown className="ml-2 size-4" />
				</Button>
			),
			cell: ({ row }) => (
				<div className="whitespace-nowrap">{field.value(row.original)}</div>
			),
		})),
		{
			id: "actions",
			enableHiding: false,
			cell: ({ row }) => {
				const user = row.original;
				if (user.deletedAt) {
					return (
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button variant="ghost" className="size-8 p-0">
									<span className="sr-only">{t("open_menu")}</span>
									<MoreHorizontal />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>{t("actions")}</DropdownMenuLabel>
								<DropdownMenuItem onClick={() => onRestore(user)}>
									{t("deleted.restore")}
								</DropdownMenuItem>
								<DropdownMenuSeparator />
								<Link href={`/admin/users/${user.id}`}>
									<DropdownMenuItem>{t("details")}</DropdownMenuItem>
								</Link>
							</DropdownMenuContent>
						</DropdownMenu>
					);
				}
				return (
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button variant="ghost" className="size-8 p-0">
								<span className="sr-only">{t("open_menu")}</span>
								<MoreHorizontal />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align="end">
							<DropdownMenuLabel>{t("actions")}</DropdownMenuLabel>
							{/* Not "is a member": a 2026 member renewing in December
							    still needs a 2027 payment recorded. */}
							{!user.memberships.some((m) => m.year === yearOnSale) && (
								<DropdownMenuItem
									onClick={() => {
										setOpen(true);
										setDialogUser(user);
									}}
								>
									{t("insert_member")}
								</DropdownMenuItem>
							)}
							<DropdownMenuSeparator />
							<Link href={`/admin/users/${user.id}`}>
								<DropdownMenuItem>{t("details")}</DropdownMenuItem>
							</Link>
							<DropdownMenuSeparator />
							<DropdownMenuItem
								variant="destructive"
								onClick={() => onDelete(user)}
							>
								{t("deleted.delete")}
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				);
			},
		},
	];
	return columns;
}
