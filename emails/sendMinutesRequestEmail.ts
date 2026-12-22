import { render } from "@react-email/components";
import { SECRETARY_EMAIL } from "@/config/constants";
import { MinutesRequestEmail } from "@/emails/template/minutes-request-email";
import { isoToItalianDate } from "@/lib/italian-date";
import { sendMail } from "@/lib/sendMail";

/** Always in Italian: it goes to the club secretary, not to the member. */
export async function sendMinutesRequestEmail({
	name,
	email,
	meetingDate,
	notes,
}: {
	name: string;
	email: string;
	/** `yyyy-mm-dd` */
	meetingDate: string;
	notes?: string;
}) {
	const date = isoToItalianDate(meetingDate);
	const element = MinutesRequestEmail({ name, email, date, notes });
	return sendMail({
		sendTo: SECRETARY_EMAIL,
		// So the secretary answers the member by just replying.
		replyTo: email,
		subject: `Richiesta verbale assemblea del ${date} - ${name}`,
		html: await render(element),
		text: await render(element, { plainText: true }),
	});
}
