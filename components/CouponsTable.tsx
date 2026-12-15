"use client";

import { format } from "date-fns";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import type { Coupon } from "@/prisma/generated/client";

export default function CouponsTable({ coupons }: { coupons: Coupon[] }) {
	return (
		<Card className="mt-4 xl:col-span-2">
			<CardHeader className="flex flex-row items-center">
				<div className="grid">Coupons Flycard</div>
			</CardHeader>
			<CardContent>
				<Table>
					<TableHeader>
						<TableRow>
							<TableHead>Codice</TableHead>
							<TableHead>Anno</TableHead>
							<TableHead>Inizio validità</TableHead>
							<TableHead>Fine Validità</TableHead>
							<TableHead>Tessera</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{coupons.map((coupon) => (
							<TableRow key={coupon.id}>
								<TableCell>
									<code className=" bg-rose-100 p-1 rounded">
										{coupon.code}
									</code>
								</TableCell>
								<TableCell>{coupon.year}</TableCell>
								<TableCell>
									{coupon.validFrom &&
										format(coupon.validFrom.toString(), "dd/MM/yyyy")}
								</TableCell>
								<TableCell>
									{coupon.validUntil &&
										format(coupon.validUntil.toString(), "dd/MM/yyyy")}
								</TableCell>
								{/* Extra codes some users received before claims were
								    deduplicated belong to no membership. */}
								<TableCell>
									{coupon.membershipId
										? `Tessera ${coupon.year}`
										: "Codice extra"}
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
