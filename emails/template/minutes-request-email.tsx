import {
	Body,
	Container,
	Head,
	Heading,
	Html,
	Img,
	Preview,
	Section,
	Text,
} from "@react-email/components";
import { Fragment } from "react";

export function MinutesRequestEmail({
	name,
	email,
	date,
	notes,
}: {
	name: string;
	email: string;
	/** `dd/mm/yyyy` */
	date: string;
	notes?: string;
}) {
	return (
		<Html lang="it">
			<Head />
			<Preview>
				{name} chiede il verbale dell'assemblea del {date}
			</Preview>
			<Body style={main}>
				<Container>
					<Section style={{ padding: "30px 20px" }}>
						<Img
							style={{ margin: "auto" }}
							src="https://www.vololiberomontegrappa.it/logo/LOGO_COLOR.png"
							width={284}
							height={39}
						/>
					</Section>
					<Section style={content}>
						<Heading as="h1" style={{ fontSize: 22, textAlign: "center" }}>
							Richiesta verbale assemblea
						</Heading>
						<Text>
							<strong>Socio:</strong> {name}
							<br />
							<strong>Email:</strong> {email}
							<br />
							<strong>Data dell'assemblea:</strong> {date}
						</Text>
						{notes && (
							<Text>
								<strong>Note:</strong>
								<br />
								{notes.split("\n").map((line, index) => (
									<Fragment key={index}>
										{index > 0 && <br />}
										{line}
									</Fragment>
								))}
							</Text>
						)}
						<Text style={{ fontSize: 13, color: "rgb(0,0,0,0.7)" }}>
							L'iscrizione al club risulta valida alla data della richiesta. Per
							inviare il verbale basta rispondere a questa email.
						</Text>
					</Section>
				</Container>
			</Body>
		</Html>
	);
}

const main = {
	backgroundColor: "#fff",
	fontFamily:
		'-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Oxygen-Sans,Ubuntu,Cantarell,"Helvetica Neue",sans-serif',
};

const content = {
	border: "1px solid rgb(0,0,0,0.1)",
	borderRadius: "3px",
	padding: "20px",
};
