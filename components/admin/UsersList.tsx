"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { AdminUser } from "@/types";
import UsersDataTable from "./UsersDataTable";

export default function UsersList({
	data,
	season,
	yearOnSale,
}: {
	data: AdminUser[];
	season: number;
	yearOnSale: number;
}) {
	return (
		<Card className="mt-2 xl:col-span-2">
			<CardContent>
				<UsersDataTable data={data} season={season} yearOnSale={yearOnSale} />
			</CardContent>
		</Card>
	);
}
