import * as z from "zod";
import {
	EVENT_COVERS_BASE_URL,
	NEWS_IMAGES_BASE_URL,
} from "@/config/constants";
import { htmlToText } from "@/lib/event-calendar";
import { parseItalianDate, todayInRome } from "@/lib/italian-date";

export const LoginSchema = z.object({
	email: z
		.string()
		.email({
			message: "Email is required",
		})
		.trim()
		.toLowerCase(),
	password: z.string().min(3, {
		message: "Password is required",
	}),
});

export const SignupSchema = z.object({
	firstName: z.string().min(2, {
		message: "First name is required",
	}),
	lastName: z.string().min(2, {
		message: "Last name is required",
	}),
	email: z
		.string()
		.email({
			message: "Email is required",
		})
		.trim()
		.toLowerCase(),
	password: z.string().min(8, {
		message: "Password is required",
	}),
	confirmPassword: z.string().min(8, {
		message: "Confirm Password is required",
	}),
});

export const ResetPasswordSchema = z.object({
	email: z
		.string()
		.email({
			message: "Email is required",
		})
		.trim()
		.toLowerCase(),
});

export const NewPasswordSchema = z.object({
	password: z.string().min(8, {
		message: "Password is required",
	}),
	confirmPassword: z.string().min(8, {
		message: "Confirm Password is required",
	}),
});

export const ChangePasswordSchema = z.object({
	newPassword: z.string().min(8, {
		message: "New password is required",
	}),
	confirmPassword: z.string().min(8, {
		message: "Confirm password is required",
	}),
});

/** Empty, or a real dd/mm/yyyy date (see lib/italian-date.ts). */
const optionalItalianDate = z
	.string()
	.trim()
	.optional()
	.refine((value) => !value || parseItalianDate(value) !== null, {
		message: "Invalid date",
	});

export const UserFormSchema = z.object({
	firstName: z.string().trim().min(2, {
		message: "First name is required",
	}),
	lastName: z.string().trim().min(2, {
		message: "Last name is required",
	}),
	dateOfBirth: z
		.string()
		.trim()
		.min(1, { message: "Date of birth is required" })
		.refine((value) => parseItalianDate(value) !== null, {
			message: "Invalid date",
		}),
	placeOfBirth: z.string().trim().min(1, {
		message: "Place of birth is required",
	}),
	streetAddress: z.string().trim().min(1, {
		message: "Street address is required",
	}),
	city: z.string().trim().min(1, {
		message: "City is required",
	}),
	zipCode: z.string().trim().min(1, {
		message: "Zip code is required",
	}),
	province: z.string().trim().min(1, {
		message: "Province is required",
	}),
	state: z.string().trim().min(1, {
		message: "State is required",
	}),
	phone: z.string().trim().min(1, {
		message: "Phone is required",
	}),
	fiscalCode: z.string().trim().length(16, {
		message: "Fiscal code is required",
	}),
	size: z.string().optional(),
	gender: z.string().trim().min(1, {
		message: "Gender is required",
	}),
	sport: z.string().optional(),
	vdsNumber: z.string().optional(),
	vdsReleaseDate: optionalItalianDate,
	medicalExamValidDate: optionalItalianDate,
	fivlNumber: z.string().optional(),
	xcontestId: z.string().optional(),
	ognCallsign: z.string().optional(),
	ognHex: z.string().optional(),
});

export const UserSchema = z.object({
	id: z.string(),
	email: z.string(),
	firstName: z.string(),
	lastName: z.string(),
	dateOfBirth: z.string(),
	placeOfBirth: z.string(),
	streetAddress: z.string(),
	city: z.string(),
	zipCode: z.string(),
	province: z.string(),
	state: z.string(),
	phone: z.string().nullish(),
	fiscalCode: z.string().nullish(),
	size: z.string().nullish(),
	gender: z.string(),
	sport: z.string().nullish(),
	vdsNumber: z.string().nullish(),
	vdsReleaseDate: z.string().nullish(),
	fivlNumber: z.string().nullish(),
	xcontestId: z.string().nullish(),
	ognCallsign: z.string().nullish(),
	ognHex: z.string().nullish(),
	medicalExamValidDate: z.string().nullish(),
	registeredAt: z.string(),
});

export const RegisterMembershipSchema = z.object({
	privacyPolicy: z.boolean().refine((val) => val === true, {
		message:
			"Please read and accept the privacy policy and terms and conditions",
	}),
	emailConsent: z.boolean().refine((val) => val === true, {
		message: "Please read and accept the MOG document",
	}),
});

export const EventSchema = z.object({
	title: z.string().trim().min(1),
	// The editor leaves markup such as <p><br></p> behind once emptied.
	description: z.string().refine((html) => htmlToText(html).trim().length > 0),
	information: z.string().optional(),
	// A cover uploaded through /api/events/cover.
	imageUrl: z
		.string()
		.refine(
			(value) => value.startsWith(EVENT_COVERS_BASE_URL),
			"Invalid cover image URL",
		)
		.optional(),
	eventDate: z.string().min(1),
	optionalDate: z.string().optional(),
	startTime: z.string().optional(),
	endTime: z.string().optional(),
	price: z.coerce.number<number | string>().optional(),
	location: z.string().optional(),
	locationUrl: z.string().optional(),
	maxAvailability: z.coerce.number<number | string>().optional(),
	isMemberOnly: z.boolean(),
});

export const NewsSchema = z.object({
	title: z.string().trim().min(3).max(160),
	excerpt: z.string().trim().max(280).optional(),
	// A cover uploaded through /api/news/images.
	coverUrl: z
		.string()
		.refine(
			(value) => value.startsWith(NEWS_IMAGES_BASE_URL),
			"Invalid cover image URL",
		)
		.optional(),
	// BlockNote's block JSON. Its shape is the editor's to enforce; the server
	// only checks it is a list, and renders it through the news schema.
	content: z.array(z.record(z.string(), z.unknown())),
	publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
	draft: z.boolean(),
});

export const AlbumSchema = z.object({
	title: z.string().trim().min(3).max(160),
	description: z.string().trim().max(1000).optional(),
	date: z.union([z.iso.date(), z.literal("")]).optional(),
	draft: z.boolean(),
});

export const PhotoCaptionSchema = z.string().trim().max(280);

// A member's request for the minutes of a meeting. Who asks is not part of it:
// the server takes the name and email from the session.
export const MinutesRequestSchema = z.object({
	meetingDate: z.iso
		.date()
		.refine((date) => date <= todayInRome(), "The date is in the future"),
	notes: z.string().trim().max(2000).optional(),
	privacyPolicy: z.boolean().refine((accepted) => accepted),
});

export * from "./api";
export * from "./live-map";
export * from "./xc";
