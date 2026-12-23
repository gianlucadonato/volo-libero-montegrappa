import {
	type Dispatch,
	type SetStateAction,
	useCallback,
	useMemo,
	useState,
} from "react";
import Login from "@/components/auth/Login";
import { DialogTitle } from "@/components/ui/dialog";
import { Modal } from "@/components/ui/modal";

/**
 * The login form in a modal: a bottom sheet on phones, a dialog elsewhere.
 * With `callbackUrl`, logging in (or signing up from it) goes there instead
 * of staying on the page.
 */
export function SignInModal({
	showSignInModal,
	setShowSignInModal,
	callbackUrl,
}: {
	showSignInModal: boolean;
	setShowSignInModal: Dispatch<SetStateAction<boolean>>;
	callbackUrl?: string;
}) {
	return (
		<Modal
			className="max-w-lg"
			setShowModal={setShowSignInModal}
			showModal={showSignInModal}
		>
			<DialogTitle className="sr-only">Sign In</DialogTitle>
			<div className="w-full px-4 py-5">
				{callbackUrl ? (
					<Login callbackUrl={callbackUrl} />
				) : (
					<Login onClick={() => setShowSignInModal(false)} />
				)}
			</div>
		</Modal>
	);
}

export function useSignInModal() {
	const [showSignInModal, setShowSignInModal] = useState(false);

	const SignInModalCallback = useCallback(() => {
		return (
			<SignInModal
				showSignInModal={showSignInModal}
				setShowSignInModal={setShowSignInModal}
			/>
		);
	}, [showSignInModal]);

	return useMemo(
		() => ({
			setShowSignInModal,
			SignInModal: SignInModalCallback,
		}),
		[SignInModalCallback],
	);
}
