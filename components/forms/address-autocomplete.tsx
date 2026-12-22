"use client";

import { useTranslations } from "next-intl";
import {
	AutocompleteInput,
	type AutocompleteInputProps,
} from "@/components/forms/autocomplete-input";
import { autocompleteAddressApi } from "@/lib/api-client";
import type { paths } from "@/types/api-client";

type Suggestion =
	paths["/addresses/autocomplete"]["get"]["responses"]["200"]["content"]["application/json"]["suggestions"][number];
export type AddressFields = Suggestion["address"];

type Props = Omit<
	AutocompleteInputProps<Suggestion>,
	"onSelect" | "search" | "listLabel"
> & {
	/** The picked address, split into the form's fields. */
	onAddressSelect: (address: AddressFields) => void;
};

/**
 * The street address field of the profile form. Picking a suggestion hands its
 * fields (street, city, zip code...) to `onAddressSelect`.
 */
export function AddressAutocomplete({ onAddressSelect, ...props }: Props) {
	const t = useTranslations("UserForm");
	return (
		<AutocompleteInput
			{...props}
			search={autocompleteAddressApi}
			listLabel={t("street_address")}
			onSelect={(suggestion) => onAddressSelect(suggestion.address)}
		/>
	);
}
