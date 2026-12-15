"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { PaymentWithUser } from "@/types";
import PaymentsDataTable from "./PaymentsDataTable";

export default function PaymentsList({
	data,
	year,
}: {
	data: PaymentWithUser[];
	year: number | "all";
}) {
	return (
		<Card className="xl:col-span-2">
			<CardContent>
				<PaymentsDataTable data={data} year={year} />
			</CardContent>
		</Card>
	);
}
