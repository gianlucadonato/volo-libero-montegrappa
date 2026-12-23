/**
 * Which of these links leads to the current page or to the section it is in:
 * the longest match, so `/admin/users` does not also light up `/admin`.
 */
export default function activeUrl(pathname: string, urls: string[]) {
	return urls
		.filter(
			(url) =>
				pathname === url || (url !== "/" && pathname.startsWith(`${url}/`)),
		)
		.reduce<string | undefined>(
			(best, url) => (best && best.length >= url.length ? best : url),
			undefined,
		);
}
