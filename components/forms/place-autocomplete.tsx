"use client";

import { useTranslations } from "next-intl";
import {
	AutocompleteInput,
	type AutocompleteInputProps,
} from "@/components/forms/autocomplete-input";
import { autocompletePlaceApi } from "@/lib/api-client";
import type { paths } from "@/types/api-client";

export type PlaceSuggestion =
	paths["/places/autocomplete"]["get"]["responses"]["200"]["content"]["application/json"]["suggestions"][number];

type Props = Omit<
	AutocompleteInputProps<PlaceSuggestion>,
	"search" | "listLabel"
>;

/**
 * An event's location: venues, landing fields, towns or addresses, each with
 * its coordinates. Admins only, like the endpoint behind it.
 */
export function PlaceAutocomplete(props: Props) {
	const t = useTranslations("NewEventPage");
	return (
		<AutocompleteInput
			{...props}
			search={autocompletePlaceApi}
			listLabel={t("event.location")}
		/>
	);
}
