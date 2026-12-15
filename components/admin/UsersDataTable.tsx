"use client";

import {
	type ColumnFiltersState,
	type ColumnVisibilityState,
	flexRender,
	type SortingState,
	useTable,
} from "@tanstack/react-table";
import { format } from "date-fns";
import {
	CalendarPlus,
	Download,
	IdCard,
	Search,
	Settings2,
	ShieldCheck,
	X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteUser, restoreUser } from "@/actions/userDeletion";
import { Button } from "@/components/extendui/button";
import { Input } from "@/components/extendui/input";
import { PaymentForm } from "@/components/forms/payment-form";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Switch } from "@/components/ui/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import {
	italianYear,
	MEMBERSHIP_FILTERS,
	type MembershipFilter,
} from "@/lib/admin-users";
import { dataTableFeatures } from "@/lib/data-table";
import { exportJsonAsXlsx } from "@/lib/export-xlsx";
import type { AdminUser } from "@/types";
import { FilterSelect } from "./filter-select";
import UsersDataTableColumns from "./UsersDataTableColumns";
import {
	DEFAULT_FIELD_VISIBILITY,
	exportableColumns,
	toExportRows,
} from "./user-table-fields";

const DEFAULT_FILTER = { id: "deleted", value: "active" };

// Pinned while the rest of the table scrolls sideways: the name on the left,
// the actions menu on the right. Pinned cells need a solid
// background, so they repaint the row's hover and selected tints themselves;
// a hairline shadow marks the edge the other columns slide under (a border
// would not stay put on a sticky cell in a collapsed-border table).
const PINNED_BG =
	"bg-card group-hover/row:bg-[color-mix(in_oklab,var(--color-muted)_50%,var(--color-card))]";
const PINNED: Record<string, string> = {
	fullName: `sticky left-0 z-10 shadow-[inset_-1px_0_0_var(--color-border)] ${PINNED_BG}`,
	actions: `sticky right-0 z-10 w-12 shadow-[inset_1px_0_0_var(--color-border)] ${PINNED_BG}`,
};

export default function UsersDataTable({
	data,
	season,
	yearOnSale,
}: {
	data: AdminUser[];
	/** The season the membership column and filter talk about. */
	season: number;
	yearOnSale: number;
}) {
	const [sorting, setSorting] = useState<SortingState>([]);
	// No status filter by default: accounts from before email verification was
	// required are all unverified until their owners log in again, members
	// included, so hiding them would empty the table and the Excel export.
	// Soft-deleted users are hidden until "show deleted" is switched on.
	const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([
		DEFAULT_FILTER,
	]);
	const [columnVisibility, setColumnVisibility] =
		useState<ColumnVisibilityState>({
			...DEFAULT_FIELD_VISIBILITY,
			deleted: false,
			search: false,
			// Still a checkbox away in the column menu, and the search box finds
			// users by it.
			memberId: false,
		});
	const t = useTranslations("UsersDataTable");
	const [isDownloading, setIsDownloading] = useState(false);

	const [open, setOpen] = useState(false);
	const [dialogUser, setDialogUser] = useState<AdminUser | null>(null);

	const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);
	const [isPending, startTransition] = useTransition();

	const confirmDelete = () => {
		const user = userToDelete;
		if (!user) return;
		startTransition(async () => {
			const result = await deleteUser(user.id);
			setUserToDelete(null);
			if ("error" in result) {
				toast.error(t(`deleted.error.${result.message}`));
				return;
			}
			toast.success(t(`deleted.${result.status}`));
		});
	};

	const restore = (user: AdminUser) => {
		startTransition(async () => {
			const result = await restoreUser(user.id);
			if ("error" in result) {
				toast.error(t(`deleted.error.${result.message}`));
				return;
			}
			toast.success(t("deleted.restored"));
		});
	};

	const columns = UsersDataTableColumns({
		setOpen,
		setDialogUser,
		season,
		yearOnSale,
		onDelete: setUserToDelete,
		onRestore: restore,
	});

	const showDeleted = !columnFilters.some(
		(filter) => filter.id === "deleted" && filter.value === "active",
	);
	const filterValue = (id: string) =>
		columnFilters.find((filter) => filter.id === id)?.value;
	const search = filterValue("search") as string | undefined;
	const membershipFilter = filterValue("membership") as
		| MembershipFilter
		| undefined;
	const signupYear = filterValue("createdAt") as number | undefined;
	const statusFilter = filterValue("status") as string | undefined;
	const hasFilters =
		Boolean(search) ||
		membershipFilter !== undefined ||
		signupYear !== undefined ||
		statusFilter !== undefined ||
		showDeleted;
	const resetFilters = () => setColumnFilters([DEFAULT_FILTER]);

	// The years someone opened an account in, newest first: the signup filter
	// offers only years that have anyone in them.
	const signupYears = useMemo(
		() =>
			[...new Set(data.map((user) => italianYear(user.createdAt)))].sort(
				(a, b) => b - a,
			),
		[data],
	);

	const table = useTable({
		features: dataTableFeatures,
		data,
		columns,
		onSortingChange: setSorting,
		onColumnFiltersChange: setColumnFilters,
		onColumnVisibilityChange: setColumnVisibility,
		state: {
			sorting,
			columnFilters,
			columnVisibility,
		},
		initialState: {
			pagination: {
				pageIndex: 0,
				pageSize: 50, //custom default page size
			},
		},
	});

	// The rows every filter lets through, across all pages: what the count, the
	// summary and the download all describe.
	const resultCount = table.getFilteredRowModel().rows.length;

	// The active filters in words, so a combination like "new members 2026,
	// signed up in 2025" says what it means before it is exported.
	const summary = [
		membershipFilter
			? t(`summary.membership.${membershipFilter}`, {
					season,
					previous: season - 1,
				})
			: null,
		signupYear !== undefined ? t("summary.signup", { year: signupYear }) : null,
		statusFilter
			? t("summary.status", { status: t(`status.${statusFilter}`) })
			: null,
		search ? t("summary.search", { search }) : null,
		showDeleted ? t("summary.with_deleted") : null,
	].filter((part): part is string => part !== null);
	if (summary.length === 0) summary.push(t("summary.all"));

	const downloadExcel = async () => {
		setIsDownloading(true);
		try {
			const date = format(new Date(), "ddMMyyyy");

			// The sorted row model is the table as it reads on screen: every filter
			// applied, in the order the columns are sorted. Pagination is the one
			// thing it leaves out, on purpose — the export should carry the whole
			// result, not whichever 50 rows the current page happens to show.
			const rows = table.getSortedRowModel().rows;

			// Columns, likewise: the spreadsheet gets the fields the admin switched
			// on, in the order they sit in the table. The row checkbox and the
			// actions menu carry no `exportValue` and so drop out on their own.
			const columns = exportableColumns(
				table.getVisibleFlatColumns().map((column) => column.columnDef.meta),
			);

			await exportJsonAsXlsx(
				toExportRows(
					columns,
					rows.map((row) => row.original),
				),
				`vlm_utenti_${date}.xlsx`,
			);
		} finally {
			setIsDownloading(false);
		}
	};

	return (
		<div className="w-full">
			<div>
				<Dialog open={open} onOpenChange={setOpen}>
					<DialogContent className="sm:max-w-106.25">
						<DialogHeader>
							<DialogTitle>{t("insert_payment.title")}</DialogTitle>
							<DialogDescription>
								{t("insert_payment.description")}
							</DialogDescription>
						</DialogHeader>
						<div className="grid gap-4 py-4">
							<div className="flex items-center justify-center">
								<span>
									{t("user")}: {dialogUser?.firstName} {dialogUser?.lastName}
								</span>
							</div>
							{dialogUser && (
								<PaymentForm
									userId={dialogUser?.id}
									yearOnSale={yearOnSale}
									onSubmit={() => {
										setOpen(false);
										setDialogUser(null);
									}}
								/>
							)}
						</div>
					</DialogContent>
				</Dialog>

				<Dialog
					open={userToDelete !== null}
					onOpenChange={(open) => !open && !isPending && setUserToDelete(null)}
				>
					<DialogContent className="sm:max-w-106.25">
						<DialogHeader>
							<DialogTitle>
								{t("deleted.confirm_title", {
									name: `${userToDelete?.firstName ?? ""} ${userToDelete?.lastName ?? ""}`.trim(),
								})}
							</DialogTitle>
							<DialogDescription>
								{t("deleted.confirm_description")}
							</DialogDescription>
						</DialogHeader>
						<DialogFooter>
							<Button
								variant="outline"
								disabled={isPending}
								onClick={() => setUserToDelete(null)}
							>
								{t("deleted.cancel")}
							</Button>
							<Button
								variant="destructive"
								loading={isPending}
								onClick={confirmDelete}
							>
								{t("deleted.delete")}
							</Button>
						</DialogFooter>
					</DialogContent>
				</Dialog>
			</div>

			<div className="flex flex-col gap-3 pb-4">
				<div className="flex flex-col gap-2 sm:flex-row sm:items-center">
					{/* Sized here: the input's own class reaches the <input>, not the
					    wrapper the flex row measures. */}
					<div className="w-full sm:w-80">
						<Input
							placeholder={t("search")}
							aria-label={t("search")}
							value={
								(table.getColumn("search")?.getFilterValue() as string) ?? ""
							}
							onChange={(event) =>
								table.getColumn("search")?.setFilterValue(event.target.value)
							}
							className="w-full"
						>
							<Input.Group>
								<Input.LeftIcon>
									<Search />
								</Input.LeftIcon>
							</Input.Group>
						</Input>
					</div>
					<div className="flex gap-2 sm:ml-auto">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button className="flex-1 sm:flex-none" variant="outline">
									<Settings2 className="mr-2 size-4" />
									<span>{t("columns")}</span>
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="w-56">
								<DropdownMenuLabel>{t("columns_hint")}</DropdownMenuLabel>
								<DropdownMenuSeparator />
								<ScrollArea className="h-72">
									{table
										.getAllColumns()
										.filter((column) => column.getCanHide())
										.map((column) => (
											<DropdownMenuCheckboxItem
												key={column.id}
												checked={column.getIsVisible()}
												// Kept open so the admin can tick several fields in
												// one go rather than reopening the menu each time.
												onSelect={(event) => event.preventDefault()}
												onCheckedChange={(value) =>
													column.toggleVisibility(!!value)
												}
											>
												{column.columnDef.meta?.exportLabel ?? column.id}
											</DropdownMenuCheckboxItem>
										))}
								</ScrollArea>
							</DropdownMenuContent>
						</DropdownMenu>
						<Button
							loading={isDownloading}
							className="flex-1 sm:flex-none"
							variant="outline"
							onClick={downloadExcel}
							disabled={resultCount === 0}
						>
							<Download className="mr-2 size-4" />
							<span>{t("download_excel_count", { count: resultCount })}</span>
						</Button>
					</div>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<FilterSelect
						label={t("filters.membership")}
						icon={<IdCard />}
						value={membershipFilter}
						anyLabel={t("filters.any")}
						options={MEMBERSHIP_FILTERS.map((kind) => ({
							value: kind,
							label: t(`membership_filter.${kind}`, {
								season,
								previous: season - 1,
							}),
						}))}
						onChange={(value) =>
							table.getColumn("membership")?.setFilterValue(value)
						}
					/>
					<FilterSelect
						label={t("filters.signup")}
						icon={<CalendarPlus />}
						value={signupYear === undefined ? undefined : String(signupYear)}
						anyLabel={t("filters.any")}
						options={signupYears.map((year) => ({
							value: String(year),
							label: String(year),
						}))}
						onChange={(value) =>
							table
								.getColumn("createdAt")
								?.setFilterValue(
									value === undefined ? undefined : Number(value),
								)
						}
					/>
					<FilterSelect
						label={t("filters.status")}
						icon={<ShieldCheck />}
						value={statusFilter}
						anyLabel={t("filters.any")}
						options={(["complete", "incomplete", "unverified"] as const).map(
							(status) => ({ value: status, label: t(`status.${status}`) }),
						)}
						onChange={(value) =>
							table.getColumn("status")?.setFilterValue(value)
						}
					/>
					<div className="flex h-9 items-center gap-2 px-1">
						<Switch
							id="show-deleted"
							checked={showDeleted}
							onCheckedChange={(checked) =>
								table
									.getColumn("deleted")
									?.setFilterValue(checked ? undefined : "active")
							}
						/>
						<Label htmlFor="show-deleted" className="whitespace-nowrap">
							{t("deleted.show")}
						</Label>
					</div>
					{hasFilters && (
						<Button variant="ghost" size="sm" onClick={resetFilters}>
							<X className="mr-1 size-4" />
							{t("filters.reset")}
						</Button>
					)}
				</div>

				<p className="text-sm text-muted-foreground" aria-live="polite">
					<span className="font-medium text-foreground">
						{t("summary.count", { count: resultCount })}
					</span>
					{" · "}
					{summary.join(" · ")}
				</p>
			</div>
			<div className="overflow-hidden rounded-md border">
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((headerGroup) => (
							<TableRow key={headerGroup.id} className="group/row">
								{headerGroup.headers.map((header) => {
									return (
										<TableHead
											key={header.id}
											className={PINNED[header.column.id]}
										>
											{header.isPlaceholder
												? null
												: flexRender(
														header.column.columnDef.header,
														header.getContext(),
													)}
										</TableHead>
									);
								})}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{table.getRowModel().rows?.length ? (
							table.getRowModel().rows.map((row) => (
								<TableRow key={row.id} className="group/row">
									{row.getVisibleCells().map((cell) => (
										<TableCell key={cell.id} className={PINNED[cell.column.id]}>
											{flexRender(
												cell.column.columnDef.cell,
												cell.getContext(),
											)}
										</TableCell>
									))}
								</TableRow>
							))
						) : (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center"
								>
									{t("no_results")}
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>
			<div className="flex items-center justify-end space-x-2 py-4">
				<div className="flex-1 text-sm text-muted-foreground">
					{t("page", {
						page: table.store.state.pagination.pageIndex + 1,
						pages: Math.max(table.getPageCount(), 1),
					})}
				</div>
				<div className="space-x-2">
					<Button
						variant="outline"
						size="sm"
						onClick={() => table.previousPage()}
						disabled={!table.getCanPreviousPage()}
					>
						{t("previous")}
					</Button>
					<Button
						variant="outline"
						size="sm"
						onClick={() => table.nextPage()}
						disabled={!table.getCanNextPage()}
					>
						{t("next")}
					</Button>
				</div>
			</div>
		</div>
	);
}
