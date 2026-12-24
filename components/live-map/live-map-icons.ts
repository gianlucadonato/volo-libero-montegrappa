import L from "leaflet";
import type { LocationKind } from "@/components/locations/location-kinds";
import type { HelicopterCategory, LiveHelicopter } from "@/lib/live-map";

export const MARKER_SIZE = 44;

export const TRAIL_COLORS = [
	"#2563eb",
	"#16a34a",
	"#d97706",
	"#dc2626",
	"#7c3aed",
	"#0891b2",
	"#ca8a04",
	"#be185d",
	"#047857",
	"#b45309",
];

export function escapeHtml(value: string) {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
}

// Paraglider wing seen from above (about 8:1), drawn in a 220x56 box.
const WING =
	"M46 39 Q60 18 110 14 Q160 18 174 39 Q176 42 172 43 Q150 40 110 38 Q70 40 48 43 Q44 42 46 39 Z";
const CELLS = [
	[60, 40, 60, 30],
	[72, 39, 72, 23],
	[85, 38, 85, 18],
	[97, 38, 97, 15],
	[110, 38, 110, 14],
	[123, 38, 123, 15],
	[135, 38, 135, 18],
	[148, 39, 148, 23],
	[160, 40, 160, 30],
]
	.map(
		([x1, y1, x2, y2]) =>
			`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0f172a" stroke-width="0.9" opacity="0.4"/>`,
	)
	.join("");

function labelText(y: number, size: number, text: string) {
	return `<text x="22" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#fff" stroke="#000" stroke-width="2.5" paint-order="stroke">${escapeHtml(text)}</text>`;
}

// A pulsing red ring round a pilot in distress, with an SOS tag above, so
// they stay flagged while they move. The fixed SOS square stays where the
// alert was raised.
function sosOverlay(label: string) {
	return `<g class="live-map-sos-ring"><circle cx="22" cy="22" r="21" fill="none" stroke="#fff" stroke-width="5"/><circle cx="22" cy="22" r="21" fill="none" stroke="#dc2626" stroke-width="2.6"/></g><rect x="8" y="-11" width="28" height="10" rx="2.5" fill="#dc2626" stroke="#fff" stroke-width="1.2"/><text x="22" y="-3.3" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff">${escapeHtml(label)}</text>`;
}

function aircraftSvg({
	color,
	heading,
	lines,
	sosLabel,
}: {
	color: string;
	heading: number;
	lines: [string, string | null];
	sosLabel: string | null;
}) {
	const [line1, line2] = lines;
	const wing = `<g transform="rotate(${heading},22,22)"><g transform="translate(22,22) scale(0.32) translate(-110,-28)"><path d="${WING}" fill="#000" opacity="0.18" transform="translate(0,3)"/><path d="${WING}" fill="${color}" stroke="#0f172a" stroke-width="1.6" stroke-linejoin="round"/>${CELLS}</g></g>`;
	const text = labelText(37, 9, line1) + (line2 ? labelText(47, 8, line2) : "");
	const sos = sosLabel ? sosOverlay(sosLabel) : "";
	return `<svg width="${MARKER_SIZE}" height="${MARKER_SIZE}" viewBox="0 0 44 44" style="overflow:visible;position:absolute;inset:0">${wing}${text}${sos}</svg>`;
}

function markerIcon(html: string) {
	return L.divIcon({
		html: `<div style="position:relative;width:${MARKER_SIZE}px;height:${MARKER_SIZE}px">${html}</div>`,
		iconSize: [MARKER_SIZE, MARKER_SIZE],
		iconAnchor: [MARKER_SIZE / 2, MARKER_SIZE / 2],
		className: "",
	});
}

// The wing, rotated to the heading and painted in the pilot's colour, with one
// or two lines of label under it.
export function aircraftIcon(options: {
	color: string;
	heading: number;
	lines: [string, string | null];
	sosLabel: string | null;
}) {
	return markerIcon(aircraftSvg(options));
}

// The last known position of a pilot out of signal: the same wing with the
// age under it, inside a dashed ring coloured by how old the signal is. Only
// an outline, so ten of them on one landing field don't become a blot.
export function offlineIcon(options: {
	color: string;
	heading: number;
	lines: [string, string | null];
	sosLabel: string | null;
	ringColor: string;
}) {
	const radius = 20;
	const offset = MARKER_SIZE / 2 - radius;
	const ring = `<div style="position:absolute;left:${offset}px;top:${offset}px;width:${radius * 2}px;height:${radius * 2}px;border-radius:50%;border:3px dashed ${options.ringColor};box-sizing:border-box;pointer-events:none"></div>`;
	return markerIcon(ring + aircraftSvg(options));
}

export function sosIcon(label: string) {
	return L.divIcon({
		className: "",
		iconSize: [34, 34],
		iconAnchor: [17, 17],
		html: `<div class="live-map-sos-marker">${escapeHtml(label)}</div>`,
	});
}

// Rescue helicopters are yellow like the real ones, military grey, the rest
// blue.
export function helicopterColor(category: HelicopterCategory) {
	if (category === "militare") return "#475569";
	if (category === "altro") return "#0369a1";
	return "#facc15";
}

// On yellow a white outline and cross don't read: dark outline, red cross.
function helicopterOutline(category: HelicopterCategory) {
	return helicopterColor(category) === "#facc15" ? "#1f2937" : "#fff";
}

// Text colour for the popup title, on a white background.
export function helicopterTextColor(category: HelicopterCategory) {
	return helicopterColor(category) === "#facc15"
		? "#b45309"
		: helicopterColor(category);
}

// Plan view, nose on the heading: narrow fuselage, tail boom and tail rotor,
// and a spinning main rotor as wide as the paraglider wing. A position older
// than three minutes is faded: at 270 km/h that is 13 km.
export function helicopterIcon(helicopter: LiveHelicopter) {
	const color = helicopterColor(helicopter.category);
	const outline = helicopterOutline(helicopter.category);
	// The wing spans 132 units at scale 0.32; the rotor is 32 units wide. Then
	// 20% smaller, so it doesn't crowd the pilots.
	const scale = (0.8 * (132 * 0.32)) / 32;
	const line1 =
		(helicopter.reg || helicopter.hex) + (helicopter.probable ? " ?" : "");
	const labelY = Math.round(22 + 18 * scale + 8);
	const text =
		labelText(labelY, 9, line1) +
		(helicopter.type ? labelText(labelY + 9, 8, helicopter.type) : "");
	const cross =
		helicopter.category === "ems"
			? `<path d="M22 19.6v5M19.5 22.1h5" stroke="${outline === "#fff" ? "#fff" : "#dc2626"}" stroke-width="1.5" stroke-linecap="round"/>`
			: "";
	const body = `<g transform="rotate(${Math.round(helicopter.hdg)},22,22)"><rect x="21.2" y="27" width="1.6" height="11" rx=".8" fill="${color}" stroke="${outline}" stroke-width=".8"/><line x1="23.9" y1="34.5" x2="23.9" y2="40" stroke="${outline}" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="22" cy="21" rx="4.2" ry="8.5" fill="${color}" stroke="${outline}" stroke-width="1.4"/><path d="M19.7 15.6 Q22 12.9 24.3 15.6 L23.8 17.6 Q22 16.8 20.2 17.6 Z" fill="#fff" opacity=".85"/>${cross}</g>`;
	const rotor = `<circle cx="22" cy="22" r="16" fill="#fff" fill-opacity=".16" stroke="#fff" stroke-width="1" stroke-opacity=".7" stroke-dasharray="3 3"/><g class="live-map-heli-rotor"><line x1="7" y1="22" x2="37" y2="22" stroke="#0f172a" stroke-width="1.3" stroke-linecap="round" opacity=".75"/><line x1="22" y1="7" x2="22" y2="37" stroke="#0f172a" stroke-width="1.3" stroke-linecap="round" opacity=".75"/></g>`;
	const opacity = helicopter.ageS > 180 ? 0.4 : 1;
	return markerIcon(
		`<svg width="${MARKER_SIZE}" height="${MARKER_SIZE}" viewBox="0 0 44 44" style="overflow:visible;opacity:${opacity}"><g transform="translate(22,22) scale(${scale.toFixed(3)}) translate(-22,-22)">${body}${rotor}</g>${text}</svg>`,
	);
}

// Take-offs and landing fields: a pole with a windsock, its base on the
// point. Green and white for a take-off, red and white for a landing field,
// with a dark outline and shadow so it reads on satellite, topo and white
// alike. The same icon as EasyXCScore's club map.
const SITE_COLORS: Record<LocationKind, string> = {
	takeoff: "#16a34a",
	landing: "#ef4444",
};

export const SITE_TEXT_COLORS: Record<LocationKind, string> = {
	takeoff: "#15803d",
	landing: "#b91c1c",
};

// Field outlines: blue for take-offs, green for landing fields.
export const SITE_OUTLINE_COLORS: Record<LocationKind, string> = {
	takeoff: "#2563eb",
	landing: "#16a34a",
};

export function siteIcon(kind: LocationKind) {
	const color = SITE_COLORS[kind];
	const x0 = 7;
	const x1 = 25;
	const stripes = 5;
	let sock = "";
	for (let i = 0; i < stripes; i++) {
		const a = x0 + ((x1 - x0) * i) / stripes;
		const b = x0 + ((x1 - x0) * (i + 1)) / stripes;
		// The top edge slopes down from the pole to the tip.
		const ta = 5 + (3 * (a - x0)) / (x1 - x0);
		const tb = 5 + (3 * (b - x0)) / (x1 - x0);
		sock += `<polygon points="${a},${ta} ${b},${tb} ${b},${20 - tb} ${a},${20 - ta}" fill="${i % 2 ? "#ffffff" : color}"/>`;
	}
	return L.divIcon({
		html: `<svg width="28" height="36" viewBox="0 0 28 36" style="display:block;cursor:pointer;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))"><line x1="6" y1="3" x2="6" y2="34" stroke="#1f2937" stroke-width="2.4" stroke-linecap="round"/>${sock}<polygon points="7,5 25,8 25,12 7,15" fill="none" stroke="#1f2937" stroke-width="1"/><ellipse cx="6" cy="34" rx="4" ry="1.4" fill="#1f2937"/></svg>`,
		iconSize: [28, 36],
		iconAnchor: [6, 34],
		popupAnchor: [8, -30],
		tooltipAnchor: [8, -30],
		className: "",
	});
}
