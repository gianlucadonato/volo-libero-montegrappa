"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "@/components/live-map/live-map.css";
import { Crosshair, Layers, Radio, Search, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MdOutlineParagliding } from "react-icons/md";
import { toast } from "sonner";
import {
	dropOlderThan,
	fadeOutMs,
	formatAgeShort,
	formatClock,
	formatCoords,
	formatDuration,
	googleMapsUrl,
	OFFLINE_BAND_COLORS,
	OFFLINE_BANDS,
	type OfflineBand,
	offlineBand,
	PLAYBACK_DELAY_MS,
	playbackAt,
	pushPoint,
	toDMS,
} from "@/components/live-map/live-map-geo";
import {
	aircraftIcon,
	escapeHtml,
	helicopterColor,
	helicopterIcon,
	helicopterTextColor,
	offlineIcon,
	SITE_OUTLINE_COLORS,
	SITE_TEXT_COLORS,
	siteIcon,
	sosIcon,
	TRAIL_COLORS,
} from "@/components/live-map/live-map-icons";
import type { LocationPin } from "@/components/locations/location-pins";
import { Badge } from "@/components/ui/badge";
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuLabel,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	LIVE_MAP_CENTER,
	LIVE_MAP_HISTORY_MS,
	type LiveAircraft,
	type LiveHelicopter,
	type LiveMapScope,
	type LiveSos,
	normalizeCallsign,
	type TrackPoint,
} from "@/lib/live-map";
import { cn } from "@/lib/utils";

const POSITIONS_POLL_MS = 5000;
const MEMBERS_POLL_MS = 5 * 60 * 1000;
const SOS_POLL_MS = 10_000;
const SILENT_POLL_MS = 60_000;
const SILENT_FIRST_POLL_MS = 2500;
// Histories of the silent aircraft load a few per second, most recent first,
// not hundreds at once.
const HISTORY_QUEUE_MS = 350;
const HELICOPTERS_POLL_MS = 8000;
const TICK_MS = 200;
const LIST_REFRESH_MS = 2000;
// A layer of the opening preset waits for the one below to load its tiles,
// or this long if a tile never arrives.
const LAYER_LOAD_WAIT_MS = 1500;
const TRAILS_STORAGE_KEY = "vlm-live-map-trails";
const BANDS_STORAGE_KEY = "vlm-live-map-offline-bands";

const MAX_ZOOM = 19;
// At zoom 13 the 140 px scale bar reads 1 km at these latitudes: the map
// opens there and "Recenter" goes back there.
const OPENING_ZOOM = 13;

const SCOPE_ITEM =
	"px-3 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground";

type BaseLayer = "satellite" | "osm" | "topo" | "none";
type Tab = "flying" | "offline";
type Bands = Record<OfflineBand, boolean>;

type Entry = {
	id: string;
	historyKey: string;
	label: string;
	hexId: string | null;
	member: boolean;
	source: string;
	extkStop: boolean;
	color: string;
	track: TrackPoint[];
	historyRequested: boolean;
	arrival: number;
	visible: boolean;
	marker: L.Marker | null;
	trail: L.Polyline | null;
	trailIndex: number;
	iconKey: string;
	popupIndex: number;
};

type Row = {
	id: string;
	label: string;
	historyKey: string;
	hexId: string | null;
	color: string;
	member: boolean;
	source: string;
	last: TrackPoint;
	points: number;
	sos: boolean;
	arrival: number;
};

type HelicopterLayers = {
	marker: L.Marker;
	track: L.Polyline | null;
	signature: string;
};

const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services";

function baseTileLayer(base: Exclude<BaseLayer, "none">) {
	if (base === "satellite") {
		return L.tileLayer(`${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, {
			maxNativeZoom: 19,
			maxZoom: MAX_ZOOM,
			attribution: "© Esri",
		});
	}
	if (base === "osm") {
		return L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
			maxNativeZoom: 19,
			maxZoom: MAX_ZOOM,
			attribution: "© OpenStreetMap",
		});
	}
	return L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
		maxNativeZoom: 17,
		maxZoom: MAX_ZOOM,
		attribution: "© OpenTopoMap",
	});
}

function sourceLabel(source: string) {
	if (source === "extk") return "EXTK";
	if (source === "xcontest") return "XCTrack";
	return source.toUpperCase();
}

function entryKeys(
	entry: Pick<Entry, "id" | "historyKey" | "label" | "hexId">,
) {
	return [entry.id, entry.historyKey, entry.label, entry.hexId ?? ""]
		.filter(Boolean)
		.flatMap((key) => [key.toUpperCase(), normalizeCallsign(key)]);
}

function readStoredTrails() {
	try {
		const stored = JSON.parse(localStorage.getItem(TRAILS_STORAGE_KEY) ?? "[]");
		return new Set<string>(Array.isArray(stored) ? stored : []);
	} catch {
		return new Set<string>();
	}
}

function storeTrails(trails: Set<string>) {
	try {
		localStorage.setItem(TRAILS_STORAGE_KEY, JSON.stringify([...trails]));
	} catch {
		// Private mode: the choice just isn't remembered.
	}
}

const ALL_BANDS: Bands = { recent: true, medium: true, old: true };

function readStoredBands(): Bands {
	try {
		const stored = JSON.parse(localStorage.getItem(BANDS_STORAGE_KEY) ?? "{}");
		const bands = { ...ALL_BANDS };
		for (const band of OFFLINE_BANDS) {
			if (stored?.[band] === false) bands[band] = false;
		}
		return bands;
	} catch {
		return { ...ALL_BANDS };
	}
}

function rowMatches(row: Row, query: string) {
	if (!query) return true;
	return [row.label, row.historyKey, row.hexId ?? ""].some((value) =>
		value.toLowerCase().includes(query),
	);
}

type Translator = ReturnType<typeof useTranslations<"LiveMapPage">>;

function shareLabels(t: Translator) {
	return { maps: t("open_maps"), share: t("share") };
}

// Coordinates in DMS plus the "Maps" and "Share" buttons, which are wired by
// the delegated click handler on the map container.
function shareBlock(
	labels: { maps: string; share: string },
	name: string,
	point: { lat: number; lon: number; alt: number | null },
) {
	const data = `data-name="${escapeHtml(name)}" data-lat="${point.lat.toFixed(6)}" data-lon="${point.lon.toFixed(6)}" data-alt="${point.alt == null ? "" : Math.round(point.alt)}"`;
	return `<div class="live-map-popup-coords">
		<div class="live-map-popup-dms">${toDMS(point.lat, true)}&nbsp;&nbsp;${toDMS(point.lon, false)}</div>
		<div class="live-map-popup-actions">
			<button type="button" data-live-action="maps" ${data}>${escapeHtml(labels.maps)}</button>
			<button type="button" data-live-action="share" ${data}>${escapeHtml(labels.share)}</button>
		</div>
	</div>`;
}

async function getJson<T>(url: string): Promise<T> {
	const response = await fetch(url, { cache: "no-store" });
	if (!response.ok) throw new Error(`${url} answered ${response.status}`);
	return (await response.json()) as T;
}

export default function LiveMap({ sites }: { sites: LocationPin[] }) {
	const t = useTranslations("LiveMapPage");
	const locale = useLocale();

	// `?scope=members` opens the page on club members only, e.g. from a shared
	// link.
	const [scope, setScope] = useState<LiveMapScope>(() =>
		new URLSearchParams(window.location.search).get("scope") === "members"
			? "members"
			: "all",
	);
	const [tab, setTab] = useState<Tab>("flying");
	const [query, setQuery] = useState("");
	// The opening preset: satellite, hillshade and topographic overlay,
	// helicopters on.
	const [base, setBase] = useState<BaseLayer>("satellite");
	const [hillshade, setHillshade] = useState(true);
	const [topoOverlay, setTopoOverlay] = useState(true);
	const [thermals, setThermals] = useState(false);
	const [helicoptersOn, setHelicoptersOn] = useState(true);
	const [sitesOn, setSitesOn] = useState(true);
	// The preset layers go on one after the other, each once the one below
	// has loaded: 0 base, 1 hillshade, 2 topographic, 3 helicopters.
	const [presetStage, setPresetStage] = useState(0);
	const [trails, setTrails] = useState<Set<string>>(() => new Set());
	const [bands, setBands] = useState<Bands>(ALL_BANDS);
	const [followed, setFollowed] = useState<string | null>(null);
	const [rows, setRows] = useState<{ flying: Row[]; offline: Row[] }>({
		flying: [],
		offline: [],
	});
	const [loaded, setLoaded] = useState(false);
	const [feedError, setFeedError] = useState(false);
	const [clock, setClock] = useState<number | null>(null);

	const containerRef = useRef<HTMLDivElement>(null);
	const listRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map | null>(null);
	const entriesRef = useRef(new Map<string, Entry>());
	// Every callsign, display name and hex id seen → the entry it belongs to,
	// so the same device arriving under another key lands on the same entry.
	const aliasRef = useRef(new Map<string, string>());
	const historyQueueRef = useRef<string[]>([]);
	const colorIndexRef = useRef(0);
	const arrivalRef = useRef(0);
	const scopeRef = useRef(scope);
	const trailsRef = useRef(trails);
	const followRef = useRef<string | null>(null);
	const clickOrderRef = useRef<string[]>([]);
	const sosKeysRef = useRef(new Set<string>());
	const sosLayersRef = useRef(
		new Map<string, { marker: L.Marker; trail: L.LayerGroup | null }>(),
	);
	const offlineMarkersRef = useRef(
		new Map<string, { marker: L.Marker; signature: string }>(),
	);
	const helicoptersRef = useRef(new Map<string, HelicopterLayers>());
	const layersRef = useRef<{
		base: L.TileLayer | null;
		hillshade: L.TileLayer;
		topo: L.TileLayer;
		thermals: L.TileLayer;
	} | null>(null);
	const tRef = useRef(t);
	tRef.current = t;

	const hasSos = useCallback(
		(entry: Entry) => entryKeys(entry).some((k) => sosKeysRef.current.has(k)),
		[],
	);

	const popupHtml = useCallback((entry: Entry, point: TrackPoint) => {
		const tr = tRef.current;
		const vz = Number(point.vz.toFixed(1));
		const glide =
			vz < -0.3 && point.spd > 0
				? (point.spd / 3.6 / Math.abs(vz)).toFixed(1)
				: "—";
		const row = (label: string, value: string) =>
			`<tr><td class="live-map-popup-key">${label}</td><td class="live-map-popup-value">${value}</td></tr>`;
		return `<div class="live-map-popup">
			<div class="live-map-popup-title" style="color:${entry.color}">${escapeHtml(entry.label)}</div>
			<table>${row("ALT", `${Math.round(point.alt)} m`)}${row("GND", `${Math.round(point.spd)} km/h`)}${row("HDG", `${Math.round(point.hdg)}°`)}${row("Vz", `${vz >= 0 ? "+" : ""}${vz} m/s`)}${row("L/D", glide)}</table>
			${shareBlock(shareLabels(tr), entry.label, point)}
			<div class="live-map-popup-meta">${escapeHtml(entry.hexId && entry.hexId !== entry.label ? `${entry.hexId} · ` : "")}${escapeHtml(sourceLabel(entry.source))} · ${escapeHtml(tr("ago", { time: formatDuration(Date.now() - point.ts) }))}</div>
		</div>`;
	}, []);

	const offlinePopupHtml = useCallback((row: Row) => {
		const tr = tRef.current;
		const { last } = row;
		return `<div class="live-map-popup">
			<div class="live-map-popup-title" style="color:${row.color}">${escapeHtml(row.label)}</div>
			${row.hexId && row.hexId !== row.label ? `<div class="live-map-popup-meta">${escapeHtml(row.hexId)}</div>` : ""}
			<div class="live-map-popup-meta">${escapeHtml(tr("ago", { time: formatDuration(Date.now() - last.ts) }))} · ${formatClock(last.ts)}</div>
			<div class="live-map-popup-meta">${Math.round(last.alt)} m · ${formatCoords(last.lat, last.lon)}</div>
			${shareBlock(shareLabels(tr), row.label, last)}
		</div>`;
	}, []);

	const helicopterPopupHtml = useCallback((helicopter: LiveHelicopter) => {
		const tr = tRef.current;
		const row = (label: string, value: string) =>
			`<tr><td class="live-map-popup-key">${escapeHtml(label)}</td><td class="live-map-popup-value">${value}</td></tr>`;
		const category = helicopter.probable
			? tr("heli_probable")
			: tr(`heli_${helicopter.category}`);
		const age =
			helicopter.ageS < 60
				? `${helicopter.ageS}s`
				: `${Math.round(helicopter.ageS / 60)}m`;
		const source =
			helicopter.source === "adsb.fi"
				? '<a href="https://adsb.fi" target="_blank" rel="noopener">adsb.fi</a>'
				: escapeHtml(helicopter.source ?? "—");
		return `<div class="live-map-popup" style="min-width:200px">
			<div class="live-map-popup-title" style="color:${helicopterTextColor(helicopter.category)}">🚁 ${escapeHtml(helicopter.reg || helicopter.hex)}</div>
			<div class="live-map-popup-meta">${escapeHtml(category)}${helicopter.operator ? ` · ${escapeHtml(helicopter.operator)}` : ""}</div>
			<table>
				${row(tr("heli_type"), escapeHtml(helicopter.description || helicopter.type || "—"))}
				${row("ALT", `${Math.round(helicopter.alt)} m`)}
				${row("GND", `${Math.round(helicopter.spd)} km/h`)}
				${row("Vz", `${helicopter.vz > 0 ? "+" : ""}${helicopter.vz} m/s`)}
				${row("HDG", `${Math.round(helicopter.hdg)}°`)}
				${row(tr("heli_last_signal"), escapeHtml(tr("ago", { time: age })))}
				${row(tr("heli_code"), escapeHtml(helicopter.hex + (helicopter.country ? ` · ${helicopter.country}` : "")))}
				${row(tr("heli_source"), source)}
			</table>
			${helicopter.note ? `<div class="live-map-popup-meta">${escapeHtml(helicopter.note)}</div>` : ""}
		</div>`;
	}, []);

	const sharePosition = useCallback(
		(name: string, lat: number, lon: number, alt: number | null) => {
			const tr = tRef.current;
			const lines = [
				name,
				`${toDMS(lat, true)}  ${toDMS(lon, false)}`,
				`${lat.toFixed(6)}, ${lon.toFixed(6)}`,
				alt == null ? null : tr("altitude_line", { alt }),
				googleMapsUrl(lat, lon),
			].filter(Boolean);
			const text = lines.join("\n");
			// No `url` field: some share targets append it to the text, which
			// would put the Maps link in twice.
			if (navigator.share) {
				navigator
					.share({ title: tr("share_title", { name }), text })
					.catch(() => {});
			} else if (navigator.clipboard) {
				navigator.clipboard
					.writeText(text)
					.then(() => toast.success(tr("copied")))
					.catch(() => window.open(googleMapsUrl(lat, lon), "_blank"));
			} else {
				window.open(googleMapsUrl(lat, lon), "_blank");
			}
		},
		[],
	);

	const select = useCallback((id: string, follow: boolean) => {
		followRef.current = follow ? id : null;
		clickOrderRef.current = [
			id,
			...clickOrderRef.current.filter((x) => x !== id),
		];
		setFollowed(id);
	}, []);

	const ensureEntry = useCallback(
		(id: string, init: Pick<Entry, "historyKey" | "label">) => {
			let entry = entriesRef.current.get(id);
			if (!entry) {
				entry = {
					id,
					historyKey: init.historyKey,
					label: init.label,
					hexId: null,
					member: false,
					source: "ogn",
					extkStop: false,
					color: TRAIL_COLORS[colorIndexRef.current++ % TRAIL_COLORS.length],
					track: [],
					historyRequested: false,
					arrival: arrivalRef.current++,
					visible: false,
					marker: null,
					trail: null,
					trailIndex: -1,
					iconKey: "",
					popupIndex: -1,
				};
				entriesRef.current.set(id, entry);
			}
			return entry;
		},
		[],
	);

	// Folds a duplicate entry into the one it is the same device as. The entry
	// seen first keeps its colour and its place in the list.
	const mergeEntry = useCallback((fromId: string, toId: string) => {
		const entries = entriesRef.current;
		const from = entries.get(fromId);
		const to = entries.get(toId);
		if (!from || !to || from === to) return;
		for (const point of from.track) pushPoint(to.track, point);
		if (from.arrival < to.arrival) {
			to.color = from.color;
			to.arrival = from.arrival;
			to.iconKey = "";
		}
		to.trailIndex = -1;
		to.popupIndex = -1;
		from.marker?.remove();
		from.trail?.remove();
		entries.delete(fromId);
		for (const [key, id] of aliasRef.current) {
			if (id === fromId) aliasRef.current.set(key, toId);
		}
		if (trailsRef.current.has(fromId)) {
			const next = new Set(trailsRef.current);
			next.delete(fromId);
			next.add(toId);
			trailsRef.current = next;
			storeTrails(next);
			setTrails(next);
		}
		if (followRef.current === fromId) followRef.current = toId;
		clickOrderRef.current = clickOrderRef.current.map((id) =>
			id === fromId ? toId : id,
		);
		setFollowed((current) => (current === fromId ? toId : current));
	}, []);

	// The entry an aircraft belongs to: its own id, or the entry one of its
	// keys (callsign, display name, hex id) already belongs to. The same EXTK
	// phone is relayed on OGN under another callsign; without this the map
	// showed it twice.
	const resolveEntry = useCallback(
		(aircraft: Pick<LiveAircraft, "id" | "historyKey" | "label" | "hexId">) => {
			const entries = entriesRef.current;
			const keys = [aircraft.id, aircraft.label, aircraft.hexId ?? ""]
				.filter(Boolean)
				.map((key) => key.toUpperCase());
			const known = keys
				.map((key) => aliasRef.current.get(key))
				.find((id): id is string => Boolean(id && entries.has(id)));
			const id = known ?? aircraft.id;
			if (id !== aircraft.id && entries.has(aircraft.id)) {
				mergeEntry(aircraft.id, id);
			}
			for (const key of [...keys, aircraft.historyKey.toUpperCase()]) {
				const owner = aliasRef.current.get(key);
				if (!owner || !entries.has(owner)) aliasRef.current.set(key, id);
			}
			return id;
		},
		[mergeEntry],
	);

	// Recorded track of an aircraft seen for the first time, so its trail
	// starts where it took off rather than where this page was opened.
	const loadHistory = useCallback((entry: Entry) => {
		if (entry.historyRequested) return;
		entry.historyRequested = true;
		getJson<{ points: TrackPoint[] }>(
			`/api/live-map/track?key=${encodeURIComponent(entry.historyKey)}`,
		)
			.then(({ points }) => {
				for (const point of points) pushPoint(entry.track, point);
			})
			.catch(() => {
				entry.historyRequested = false;
			});
	}, []);

	const ingestPositions = useCallback(
		(aircraft: LiveAircraft[], queueHistory = false) => {
			for (const a of aircraft) {
				const entry = ensureEntry(resolveEntry(a), a);
				entry.historyKey = a.historyKey;
				entry.label = a.label;
				entry.hexId = a.hexId ?? entry.hexId;
				entry.member = entry.member || a.member;
				entry.source = a.source;
				entry.extkStop = a.extkStop;
				pushPoint(entry.track, a);
				if (scopeRef.current !== "all" && !entry.member) continue;
				if (queueHistory) {
					if (!entry.historyRequested) historyQueueRef.current.push(entry.id);
				} else {
					loadHistory(entry);
				}
			}
		},
		[ensureEntry, resolveEntry, loadHistory],
	);

	// ── Map setup ────────────────────────────────────────────────────────────
	useEffect(() => {
		if (!containerRef.current || mapRef.current) return;
		const map = L.map(containerRef.current, {
			zoomControl: true,
			maxZoom: MAX_ZOOM,
		});
		map.setView([LIVE_MAP_CENTER.lat, LIVE_MAP_CENTER.lon], OPENING_ZOOM);
		L.control.scale({ imperial: false, maxWidth: 140 }).addTo(map);
		layersRef.current = {
			base: null,
			// Esri has real hillshade only up to z16: at z17 it answers with a
			// grey "not yet available" tile, so higher zooms enlarge z16.
			hillshade: L.tileLayer(
				`${ESRI}/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}`,
				{
					maxNativeZoom: 16,
					maxZoom: MAX_ZOOM,
					opacity: 0.5,
					attribution: "© Esri Hillshade",
				},
			),
			topo: L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", {
				maxNativeZoom: 17,
				maxZoom: MAX_ZOOM,
				opacity: 0.4,
				attribution: "© OpenTopoMap",
			}),
			// Thermal hotspots by thermal.kk7.ch, served as TMS tiles.
			thermals: L.tileLayer(
				"https://thermal.kk7.ch/tiles/thermals_all_all/{z}/{x}/{y}.png?src=vololiberomontegrappa.it",
				{
					tms: true,
					maxNativeZoom: 12,
					maxZoom: MAX_ZOOM,
					opacity: 0.55,
					attribution:
						'Termiche © <a href="https://thermal.kk7.ch">thermal.kk7.ch</a> (CC-BY-NC-SA)',
				},
			),
		};
		map.createPane("sosTrail").style.zIndex = "449";
		// Field outlines: above the tiles, under the pilots' tracks (400).
		map.createPane("siteFields").style.zIndex = "350";

		// Panning by hand or clicking the map leaves follow mode.
		const unfollow = () => {
			followRef.current = null;
			clickOrderRef.current = [];
			setFollowed(null);
		};
		map.on("dragstart", unfollow);
		map.on("click", unfollow);

		// Popup buttons are delegated: popup content is replaced as the pilot
		// moves, so a handler bound to the button itself would be lost.
		const container = containerRef.current;
		const onAction = (event: MouseEvent) => {
			const button = (event.target as HTMLElement).closest<HTMLElement>(
				"[data-live-action]",
			);
			if (!button) return;
			event.preventDefault();
			event.stopPropagation();
			const lat = Number(button.dataset.lat);
			const lon = Number(button.dataset.lon);
			if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
			if (button.dataset.liveAction === "maps") {
				window.open(googleMapsUrl(lat, lon), "_blank", "noopener");
			} else {
				const alt = button.dataset.alt ? Number(button.dataset.alt) : null;
				sharePosition(button.dataset.name ?? "", lat, lon, alt);
			}
		};
		container.addEventListener("click", onAction);
		mapRef.current = map;

		return () => {
			container.removeEventListener("click", onAction);
			map.remove();
			mapRef.current = null;
			for (const entry of entriesRef.current.values()) {
				entry.marker = null;
				entry.trail = null;
			}
			sosLayersRef.current.clear();
			offlineMarkersRef.current.clear();
			helicoptersRef.current.clear();
		};
	}, [sharePosition]);

	useEffect(() => {
		const map = mapRef.current;
		const layers = layersRef.current;
		if (!map || !layers) return;
		layers.base?.remove();
		layers.base = base === "none" ? null : baseTileLayer(base).addTo(map);
		layers.base?.bringToBack();
	}, [base]);

	useEffect(() => {
		const map = mapRef.current;
		const layers = layersRef.current;
		if (!map || !layers) return;
		const toggle = (layer: L.TileLayer, on: boolean) =>
			on ? layer.addTo(map) : layer.remove();
		toggle(layers.hillshade, hillshade && presetStage >= 1);
		toggle(layers.topo, topoOverlay && presetStage >= 2);
		toggle(layers.thermals, thermals);
		if (thermals) layers.thermals.bringToFront();
	}, [hillshade, topoOverlay, thermals, presetStage]);

	// Opening preset: satellite first, then hillshade over it, then the
	// topographic overlay, then the helicopters on a map already drawn.
	useEffect(() => {
		const map = mapRef.current;
		const layers = layersRef.current;
		if (!map || !layers || presetStage >= 3) return;
		const layer = [layers.base, layers.hillshade, layers.topo][presetStage];
		const next = () =>
			setPresetStage((stage) => Math.max(stage, presetStage + 1));
		if (!layer || !map.hasLayer(layer)) {
			next();
			return;
		}
		let done = false;
		const go = () => {
			if (done) return;
			done = true;
			next();
		};
		layer.once("load", go);
		const timer = setTimeout(go, LAYER_LOAD_WAIT_MS);
		return () => {
			done = true;
			layer.off("load", go);
			clearTimeout(timer);
		};
	}, [presetStage]);

	// ── Preferences ─────────────────────────────────────────────────────────
	useEffect(() => {
		const stored = readStoredTrails();
		trailsRef.current = stored;
		setTrails(stored);
		setBands(readStoredBands());
	}, []);

	useEffect(() => {
		trailsRef.current = trails;
	}, [trails]);

	useEffect(() => {
		scopeRef.current = scope;
		if (scope === "all") {
			for (const entry of entriesRef.current.values()) {
				if (!entry.historyRequested) historyQueueRef.current.push(entry.id);
			}
		}
	}, [scope]);

	// ── Polling ─────────────────────────────────────────────────────────────
	useEffect(() => {
		let cancelled = false;
		const poll = () =>
			getJson<{ aircraft: LiveAircraft[] }>("/api/live-map/positions")
				.then(({ aircraft }) => {
					if (cancelled) return;
					ingestPositions(aircraft);
					setFeedError(false);
				})
				.catch(() => !cancelled && setFeedError(true))
				.finally(() => !cancelled && setLoaded(true));
		poll();
		const timer = setInterval(poll, POSITIONS_POLL_MS);
		return () => {
			cancelled = true;
			clearInterval(timer);
		};
	}, [ingestPositions]);

	// Who stopped transmitting in the last 8 hours, from the server: the live
	// feed only knows the last 5 minutes, so after a reload the "out of
	// signal" list would otherwise forget them.
	useEffect(() => {
		let cancelled = false;
		const poll = () =>
			getJson<{ aircraft: LiveAircraft[] }>("/api/live-map/silent")
				.then(({ aircraft }) => {
					if (!cancelled) ingestPositions(aircraft, true);
				})
				.catch(() => {});
		const first = setTimeout(poll, SILENT_FIRST_POLL_MS);
		const timer = setInterval(poll, SILENT_POLL_MS);
		return () => {
			cancelled = true;
			clearTimeout(first);
			clearInterval(timer);
		};
	}, [ingestPositions]);

	useEffect(() => {
		const timer = setInterval(() => {
			const queue = historyQueueRef.current;
			while (queue.length) {
				const entry = entriesRef.current.get(queue.shift() as string);
				if (!entry || entry.historyRequested) continue;
				if (scopeRef.current !== "all" && !entry.member) continue;
				loadHistory(entry);
				break;
			}
		}, HISTORY_QUEUE_MS);
		return () => clearInterval(timer);
	}, [loadHistory]);

	// Members' recorded tracks, so a member who landed or lost signal before
	// the page was opened still shows up under "out of signal".
	useEffect(() => {
		let cancelled = false;
		type MemberTrack = {
			id: string;
			historyKey: string;
			label: string;
			points: TrackPoint[];
		};
		const poll = () =>
			getJson<{ members: MemberTrack[] }>("/api/live-map/members")
				.then(({ members }) => {
					if (cancelled) return;
					for (const m of members) {
						const entry = ensureEntry(resolveEntry({ ...m, hexId: null }), m);
						entry.member = true;
						entry.historyRequested = true;
						for (const point of m.points) pushPoint(entry.track, point);
					}
				})
				.catch(() => {});
		poll();
		const timer = setInterval(poll, MEMBERS_POLL_MS);
		return () => {
			cancelled = true;
			clearInterval(timer);
		};
	}, [ensureEntry, resolveEntry]);

	useEffect(() => {
		let cancelled = false;
		const poll = () =>
			getJson<{ sos: LiveSos[] }>("/api/live-map/sos")
				.then(({ sos }) => {
					const map = mapRef.current;
					if (cancelled || !map) return;
					const tr = tRef.current;
					sosKeysRef.current = new Set(
						sos.flatMap((s) =>
							s.keys.flatMap((k) => [k, normalizeCallsign(k)]),
						),
					);
					const seen = new Set<string>();
					for (const s of sos) {
						seen.add(s.id);
						const html = `<div class="live-map-popup live-map-sos-popup">
							<div class="live-map-sos-title">${escapeHtml(tr("sos_title"))}</div>
							<div class="live-map-popup-title">${escapeHtml(s.name ?? "—")}</div>
							${s.ts ? `<div class="live-map-popup-meta">${escapeHtml(tr("ago", { time: formatDuration(Date.now() - s.ts) }))} · ${formatClock(s.ts)}</div>` : ""}
							<div class="live-map-popup-meta">${s.alt == null ? "—" : `${Math.round(s.alt)} m`} · ${formatCoords(s.lat, s.lon)}</div>
							${shareBlock(shareLabels(tr), s.name ?? "", s)}
						</div>`;
						const existing = sosLayersRef.current.get(s.id);
						if (existing) {
							existing.marker.setPopupContent(html);
							continue;
						}
						const marker = L.marker([s.lat, s.lon], {
							icon: sosIcon(tr("sos_label")),
							zIndexOffset: 2000,
						})
							.bindPopup(html, { maxWidth: 260 })
							.addTo(map);
						const trail =
							s.trail.length >= 2
								? L.layerGroup([
										L.polyline(s.trail, {
											pane: "sosTrail",
											color: "#fff",
											weight: 8,
											opacity: 0.95,
											interactive: false,
										}),
										L.polyline(s.trail, {
											pane: "sosTrail",
											color: "#dc2626",
											weight: 4.5,
											interactive: false,
										}),
									]).addTo(map)
								: null;
						sosLayersRef.current.set(s.id, { marker, trail });
					}
					for (const [id, layers] of sosLayersRef.current) {
						if (seen.has(id)) continue;
						layers.marker.remove();
						layers.trail?.remove();
						sosLayersRef.current.delete(id);
					}
				})
				.catch(() => {});
		poll();
		const timer = setInterval(poll, SOS_POLL_MS);
		return () => {
			cancelled = true;
			clearInterval(timer);
		};
	}, []);

	// ── Take-offs and landing fields ───────────────────────────────────────────
	// From the site's own config (config/takeoffs.ts, config/landings.ts): a
	// windsock on each point, the field outlined where it was drawn.
	useEffect(() => {
		const map = mapRef.current;
		if (!map || !sitesOn) return;
		const tr = tRef.current;
		const layer = L.layerGroup().addTo(map);
		for (const site of sites) {
			const text = SITE_TEXT_COLORS[site.kind];
			if (site.outline && site.outline.length >= 3) {
				const color = SITE_OUTLINE_COLORS[site.kind];
				L.polygon(site.outline, {
					pane: "siteFields",
					color,
					weight: 2,
					opacity: 0.9,
					fillColor: color,
					fillOpacity: 0.3,
				})
					.bindTooltip(escapeHtml(site.title), { sticky: true })
					.addTo(layer);
			}
			const row = (label: string, value: string) =>
				`<tr><td class="live-map-popup-key">${escapeHtml(label)}</td><td class="live-map-popup-value">${value}</td></tr>`;
			const altitude = site.altitude
				? Number.parseInt(site.altitude, 10)
				: null;
			const popup = `<div class="live-map-popup" style="min-width:190px">
				<div class="live-map-popup-title" style="color:${text}">${site.kind === "takeoff" ? "🛫" : "🛬"} ${escapeHtml(site.title)}</div>
				<table>
					${site.altitude ? row(tr("site_altitude"), escapeHtml(site.altitude)) : ""}
					${site.directionLabel ? row(tr("site_wind"), `<span style="color:${text}">${escapeHtml(site.directionLabel)}</span>`) : ""}
				</table>
				${shareBlock(shareLabels(tr), site.title, { lat: site.lat, lon: site.lng, alt: Number.isFinite(altitude) ? altitude : null })}
				<div class="live-map-popup-actions">
					<a class="live-map-popup-link" href="${site.href}">${escapeHtml(tr("site_details"))}</a>
				</div>
			</div>`;
			L.marker([site.lat, site.lng], {
				icon: siteIcon(site.kind),
				zIndexOffset: site.kind === "takeoff" ? 410 : 400,
			})
				.bindTooltip(
					`<span style="font:700 10px system-ui;color:${text}">${escapeHtml(site.title)}</span>`,
					{ direction: "top" },
				)
				.bindPopup(popup, { maxWidth: 280 })
				.addTo(layer);
		}
		return () => {
			layer.remove();
		};
	}, [sites, sitesOn]);

	// ── Rescue layer: helicopters in the area ──────────────────────────────────
	// Not club pilots: they stay out of the lists and the trails.
	const drawHelicopters = useCallback(
		(helicopters: LiveHelicopter[]) => {
			const map = mapRef.current;
			const layers = helicoptersRef.current;
			const seen = new Set<string>();
			for (const helicopter of helicopters) {
				if (!map) break;
				seen.add(helicopter.hex);
				const position: L.LatLngTuple = [helicopter.lat, helicopter.lon];
				// Redrawn only when something visible changes: heading in 5° steps,
				// label, colour, staleness.
				const signature = [
					Math.round(helicopter.hdg / 5),
					helicopter.reg,
					helicopter.type,
					helicopter.category,
					helicopter.probable,
					helicopter.ageS > 180,
				].join("|");
				let item = layers.get(helicopter.hex);
				if (!item) {
					item = {
						marker: L.marker(position, {
							icon: helicopterIcon(helicopter),
							zIndexOffset: 1500,
						})
							.bindPopup("", { maxWidth: 260 })
							.addTo(map),
						track: null,
						signature,
					};
					layers.set(helicopter.hex, item);
				} else {
					item.marker.setLatLng(position);
					if (item.signature !== signature) {
						item.marker.setIcon(helicopterIcon(helicopter));
						item.signature = signature;
					}
				}
				item.marker.setPopupContent(helicopterPopupHtml(helicopter));
				if (helicopter.track.length > 1) {
					if (item.track) item.track.setLatLngs(helicopter.track);
					else {
						item.track = L.polyline(helicopter.track, {
							color: helicopterColor(helicopter.category),
							weight: 2.5,
							opacity: 0.8,
							dashArray: "6 5",
							interactive: false,
						}).addTo(map);
					}
				}
			}
			for (const [hex, item] of layers) {
				if (seen.has(hex)) continue;
				item.marker.remove();
				item.track?.remove();
				layers.delete(hex);
			}
		},
		[helicopterPopupHtml],
	);

	useEffect(() => {
		const map = mapRef.current;
		if (!map || !helicoptersOn || presetStage < 3) return;
		// adsb.fi asks to be credited with a link (non-commercial use).
		const attribution = `${escapeHtml(tRef.current("helicopters_attribution"))}: <a href="https://adsb.fi" target="_blank" rel="noopener">adsb.fi</a> · adsb.lol · OGN`;
		map.attributionControl?.addAttribution(attribution);
		let cancelled = false;
		const poll = () =>
			getJson<{ helicopters: LiveHelicopter[] }>("/api/live-map/helicopters")
				.then(({ helicopters }) => {
					if (!cancelled) drawHelicopters(helicopters);
				})
				.catch(() => {});
		poll();
		const timer = setInterval(poll, HELICOPTERS_POLL_MS);
		return () => {
			cancelled = true;
			clearInterval(timer);
			drawHelicopters([]);
			if (mapRef.current) {
				mapRef.current.attributionControl?.removeAttribution(attribution);
			}
		};
	}, [helicoptersOn, presetStage, drawHelicopters]);

	// ── Playback tick: move markers and trails ─────────────────────────────────
	useEffect(() => {
		const tick = () => {
			const map = mapRef.current;
			if (!map) return;
			const now = Date.now();
			const cursor = now - PLAYBACK_DELAY_MS;
			const showAll = scopeRef.current === "all";
			for (const entry of entriesRef.current.values()) {
				dropOlderThan(entry.track, now - LIVE_MAP_HISTORY_MS);
				const inScope = showAll || entry.member;
				const state = inScope
					? playbackAt(entry.track, cursor, fadeOutMs(entry.source))
					: null;
				const trailOn = inScope && trailsRef.current.has(entry.id);

				if (!state) {
					entry.visible = false;
					entry.marker?.remove();
					entry.marker = null;
					// Out of signal: keep the whole recorded track on request.
					if (trailOn && entry.track.length) {
						entry.trail ??= L.polyline([], {
							color: entry.color,
							weight: 2.5,
							opacity: 0.65,
						}).addTo(map);
						if (entry.trailIndex !== entry.track.length) {
							entry.trailIndex = entry.track.length;
							entry.trail.setLatLngs(
								entry.track.map((p): L.LatLngTuple => [p.lat, p.lon]),
							);
						}
					} else if (entry.trail) {
						entry.trail.remove();
						entry.trail = null;
						entry.trailIndex = -1;
					}
					continue;
				}

				entry.visible = true;
				const sos = hasSos(entry);
				const heading = Math.round(state.base.hdg);
				const iconKey = `${heading}|${sos}|${entry.label}|${entry.color}`;
				if (!entry.marker) {
					// An empty icon until the wing is set below: without one Leaflet
					// requests its default marker image, which this app doesn't serve.
					const marker = L.marker([state.lat, state.lon], {
						icon: L.divIcon({ className: "", html: "" }),
					}).addTo(map);
					marker.bindPopup("", { maxWidth: 230 });
					const id = entry.id;
					marker.on("click", () => select(id, true));
					entry.marker = marker;
					entry.iconKey = "";
					entry.popupIndex = -1;
				}
				if (entry.iconKey !== iconKey) {
					entry.iconKey = iconKey;
					entry.marker.setIcon(
						aircraftIcon({
							color: entry.color,
							heading,
							lines: [entry.label, null],
							sosLabel: sos ? tRef.current("sos_label") : null,
						}),
					);
				}
				entry.marker.setLatLng([state.lat, state.lon]);
				entry.marker.setOpacity(state.opacity);
				// Refreshed only when a new beacon is reached, so the buttons are
				// not replaced under the user's finger.
				if (entry.popupIndex !== state.index) {
					entry.popupIndex = state.index;
					entry.marker.setPopupContent(popupHtml(entry, state.base));
				}
				if (followRef.current === entry.id) {
					map.setView([state.lat, state.lon], map.getZoom(), {
						animate: false,
					});
				}

				if (trailOn) {
					entry.trail ??= L.polyline([], {
						color: entry.color,
						weight: 2.5,
						opacity: 0.65,
					}).addTo(map);
					if (entry.trailIndex !== state.index) {
						entry.trailIndex = state.index;
						entry.trail.setLatLngs(
							entry.track
								.slice(0, state.index + 1)
								.map((p): L.LatLngTuple => [p.lat, p.lon]),
						);
					}
				} else if (entry.trail) {
					entry.trail.remove();
					entry.trail = null;
					entry.trailIndex = -1;
				}
			}
		};
		const timer = setInterval(tick, TICK_MS);
		return () => clearInterval(timer);
	}, [hasSos, popupHtml, select]);

	// ── Lists and clock ───────────────────────────────────────────────────────
	useEffect(() => {
		const refresh = () => {
			const showAll = scopeRef.current === "all";
			const flying: Row[] = [];
			const offline: Row[] = [];
			for (const entry of entriesRef.current.values()) {
				if (!(showAll || entry.member) || !entry.track.length) continue;
				// A flight the EXTK app declared over is not out of signal: the
				// pilot finished and said so.
				if (!entry.visible && entry.extkStop) continue;
				const row: Row = {
					id: entry.id,
					label: entry.label,
					historyKey: entry.historyKey,
					hexId: entry.hexId,
					color: entry.color,
					member: entry.member,
					source: entry.source,
					last: entry.track[entry.track.length - 1],
					points: entry.track.length,
					sos: hasSos(entry),
					arrival: entry.arrival,
				};
				(entry.visible ? flying : offline).push(row);
			}
			const trailsOn = trailsRef.current;
			const clicked = clickOrderRef.current;
			flying.sort((a, b) => {
				const ta = trailsOn.has(a.id) ? 1 : 0;
				const tb = trailsOn.has(b.id) ? 1 : 0;
				if (ta !== tb) return tb - ta;
				const ia = clicked.indexOf(a.id);
				const ib = clicked.indexOf(b.id);
				if (ia >= 0 || ib >= 0) {
					return (ia < 0 ? 9999 : ia) - (ib < 0 ? 9999 : ib);
				}
				return a.arrival - b.arrival;
			});
			offline.sort((a, b) => b.last.ts - a.last.ts);
			setRows({ flying, offline });
			setClock(Date.now() - PLAYBACK_DELAY_MS);
		};
		refresh();
		const timer = setInterval(refresh, LIST_REFRESH_MS);
		return () => clearInterval(timer);
	}, [hasSos]);

	// The search covers callsign, track key and hex id, in both tabs: who looks
	// for a code shouldn't have to know which tab it is in.
	const list = useMemo(() => {
		const q = query.trim().toLowerCase();
		const flying = rows.flying.filter((row) => rowMatches(row, q));
		const offline = rows.offline.filter((row) => rowMatches(row, q));
		// The age bands hide markers and rows, except while searching: whoever
		// searches for a code wants to find it anyway.
		const now = Date.now();
		const offlineShown = q
			? offline
			: offline.filter((row) => bands[offlineBand(now - row.last.ts)]);
		return { q, flying, offline, offlineShown };
	}, [rows, query, bands]);

	const visibleRows = tab === "flying" ? list.flying : list.offlineShown;

	// ── Out of signal: everyone's last known position on the map ──────────────
	// Meant for "a paraglider is in trouble on the slopes of the Grappa": open
	// the tab and look at that area, without clicking one name at a time. The
	// ring colour says how fresh the loss is, the label its exact age.
	useEffect(() => {
		const map = mapRef.current;
		if (!map) return;
		const markers = offlineMarkersRef.current;
		const wanted = tab === "offline" ? list.offlineShown : [];
		const keep = new Set(wanted.map((row) => row.id));
		for (const [id, item] of markers) {
			if (keep.has(id)) continue;
			item.marker.remove();
			markers.delete(id);
		}
		const now = Date.now();
		for (const row of wanted) {
			const { last } = row;
			const age = now - last.ts;
			const ageText = `⏱ ${formatAgeShort(age)}`;
			const band = offlineBand(age);
			const signature = [
				ageText,
				band,
				row.sos,
				Math.round(last.hdg),
				row.color,
				row.label,
				last.ts,
			].join("|");
			const icon = () =>
				offlineIcon({
					color: row.color,
					heading: Math.round(last.hdg),
					lines: [row.label, ageText],
					sosLabel: row.sos ? tRef.current("sos_label") : null,
					ringColor: OFFLINE_BAND_COLORS[band],
				});
			const item = markers.get(row.id);
			if (!item) {
				const marker = L.marker([last.lat, last.lon], {
					icon: icon(),
					zIndexOffset: 400,
				})
					.bindPopup(offlinePopupHtml(row), { maxWidth: 230 })
					.addTo(map);
				const id = row.id;
				marker.on("click", () => {
					select(id, false);
					listRef.current
						?.querySelector(`[data-pid="${CSS.escape(id)}"]`)
						?.scrollIntoView({ block: "nearest" });
				});
				markers.set(row.id, { marker, signature });
			} else if (item.signature !== signature) {
				item.signature = signature;
				item.marker.setLatLng([last.lat, last.lon]);
				item.marker.setIcon(icon());
				item.marker.setPopupContent(offlinePopupHtml(row));
			}
		}
	}, [tab, list, offlinePopupHtml, select]);

	// ── Actions ─────────────────────────────────────────────────────────────
	const toggleTrail = (id: string, on: boolean) => {
		setTrails((current) => {
			const next = new Set(current);
			if (on) next.add(id);
			else next.delete(id);
			storeTrails(next);
			trailsRef.current = next;
			return next;
		});
	};

	const toggleBand = (band: OfflineBand, on: boolean) => {
		setBands((current) => {
			const next = { ...current, [band]: on };
			try {
				localStorage.setItem(BANDS_STORAGE_KEY, JSON.stringify(next));
			} catch {
				// Private mode: the choice just isn't remembered.
			}
			return next;
		});
	};

	const focusFlying = (id: string) => {
		const map = mapRef.current;
		const entry = entriesRef.current.get(id);
		if (!map || !entry?.marker) return;
		select(id, true);
		map.closePopup();
		map.flyTo(entry.marker.getLatLng(), 14, { duration: 0.8 });
	};

	const focusOffline = (row: Row) => {
		const map = mapRef.current;
		if (!map) return;
		select(row.id, false);
		offlineMarkersRef.current.get(row.id)?.marker.openPopup();
		map.flyTo([row.last.lat, row.last.lon], 13, { duration: 0.8 });
	};

	const recenter = () => {
		followRef.current = null;
		setFollowed(null);
		mapRef.current?.setView(
			[LIVE_MAP_CENTER.lat, LIVE_MAP_CENTER.lon],
			OPENING_ZOOM,
			{ animate: true },
		);
	};

	const changeScope = (value: string) => {
		if (value !== "all" && value !== "members") return;
		followRef.current = null;
		clickOrderRef.current = [];
		setFollowed(null);
		scopeRef.current = value;
		setScope(value);
	};

	const otherTab: Tab = tab === "flying" ? "offline" : "flying";
	const otherCount =
		otherTab === "flying" ? list.flying.length : list.offline.length;
	const offlineTotal = list.offline.length;

	const emptyText =
		tab === "offline" && offlineTotal > 0
			? t("no_band")
			: list.q
				? t("no_results", { query: query.trim() })
				: tab === "flying"
					? t("no_flying")
					: t("no_offline");

	return (
		<div className="flex h-[calc(100dvh-4.5rem)] min-h-[560px] flex-col">
			<div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b bg-white px-4 py-3">
				<div className="mr-auto min-w-0">
					<h1 className="font-heading text-xl uppercase sm:text-2xl">
						{t("title")}
					</h1>
					<p className="text-muted-foreground text-xs">{t("subtitle")}</p>
				</div>
				<ToggleGroup
					type="single"
					variant="outline"
					size="sm"
					value={scope}
					onValueChange={changeScope}
				>
					<ToggleGroupItem value="all" className={SCOPE_ITEM}>
						<Radio className="size-4" />
						{t("scope_all")}
					</ToggleGroupItem>
					<ToggleGroupItem value="members" className={SCOPE_ITEM}>
						<Users className="size-4" />
						{t("scope_members")}
					</ToggleGroupItem>
				</ToggleGroup>
				<div className="text-center" title={t("playback_note")}>
					<div className="text-muted-foreground text-[10px] font-bold uppercase tracking-wider">
						{clock
							? new Date(clock).toLocaleDateString(locale, {
									weekday: "short",
									day: "2-digit",
									month: "short",
								})
							: " "}
					</div>
					<div className="font-bold text-lg tabular-nums leading-none">
						{clock ? formatClock(clock) : "--:--:--"}
					</div>
				</div>
				<Badge className="bg-green-100 text-green-700 hover:bg-green-100">
					{t("flying_count", { count: rows.flying.length })}
				</Badge>
			</div>

			<div className="flex min-h-0 flex-1 flex-col md:flex-row">
				<aside className="order-2 flex min-h-0 flex-1 flex-col border-t bg-white md:order-1 md:w-80 md:flex-none md:border-t-0 md:border-r">
					<div className="flex border-b">
						{(["flying", "offline"] as const).map((key) => (
							<button
								key={key}
								type="button"
								onClick={() => setTab(key)}
								className={cn(
									"-mb-px flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap border-b-2 px-1 py-2 text-xs font-bold transition-colors",
									tab === key
										? "border-primary text-primary"
										: "border-transparent text-muted-foreground hover:text-foreground",
								)}
							>
								{key === "flying" ? (
									<MdOutlineParagliding className="size-4" />
								) : (
									<Radio className="size-4" />
								)}
								{key === "flying"
									? scope === "members"
										? t("tab_flying_members")
										: t("tab_flying")
									: t("tab_offline")}
								<span className="rounded-full bg-muted px-1.5 text-[10px]">
									{key === "flying" ? list.flying.length : list.offline.length}
								</span>
							</button>
						))}
					</div>
					<div className="relative p-2">
						<Search className="text-muted-foreground absolute top-1/2 left-4 size-4 -translate-y-1/2" />
						<Input
							type="search"
							value={query}
							onChange={(e) => setQuery(e.target.value)}
							placeholder={t("search_placeholder")}
							className="h-8 pl-8 text-sm"
						/>
					</div>
					<div ref={listRef} className="min-h-0 flex-1 overflow-y-auto">
						{tab === "offline" && offlineTotal > 0 && (
							<div className="border-b bg-slate-50 px-3 py-1.5 text-[10.5px] leading-normal text-slate-600">
								<span className="font-bold text-slate-900">
									{t("offline_legend")}
								</span>
								<div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
									{OFFLINE_BANDS.map((band) => (
										<label
											key={band}
											className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap font-extrabold"
											style={{ color: OFFLINE_BAND_COLORS[band] }}
										>
											<input
												type="checkbox"
												checked={bands[band]}
												onChange={(e) => toggleBand(band, e.target.checked)}
												className="m-0 size-3"
												style={{ accentColor: OFFLINE_BAND_COLORS[band] }}
											/>
											● {t(`band_${band}`)}
										</label>
									))}
									{list.offlineShown.length !== offlineTotal && (
										<span className="font-semibold text-slate-500">
											·{" "}
											{t("shown_of", {
												shown: list.offlineShown.length,
												total: offlineTotal,
											})}
										</span>
									)}
								</div>
							</div>
						)}
						{list.q && otherCount > 0 && (
							<button
								type="button"
								onClick={() => setTab(otherTab)}
								className="w-full border-amber-200 border-b bg-amber-50 px-3 py-2 text-left text-xs font-bold text-amber-800"
							>
								🔎{" "}
								{t("also_in", {
									count: otherCount,
									tab:
										otherTab === "offline" ? t("tab_offline") : t("tab_flying"),
								})}{" "}
								›
							</button>
						)}
						{visibleRows.length === 0 ? (
							<p className="text-muted-foreground px-4 py-6 text-center text-xs">
								{emptyText}
							</p>
						) : (
							visibleRows.map((row) => (
								<PilotRow
									key={row.id}
									row={row}
									offline={tab === "offline"}
									selected={followed === row.id}
									trail={trails.has(row.id)}
									onToggleTrail={(on) => toggleTrail(row.id, on)}
									onSelect={() =>
										tab === "flying" ? focusFlying(row.id) : focusOffline(row)
									}
								/>
							))
						)}
					</div>
					<div className="text-muted-foreground border-t px-4 py-2 text-center text-[10px]">
						{t.rich("source_footer", {
							link: (chunks) => (
								<a
									href="https://easyxcscore.com"
									target="_blank"
									rel="noopener noreferrer"
									className="underline"
								>
									{chunks}
								</a>
							),
						})}
					</div>
				</aside>

				<div className="relative order-1 isolate h-[45vh] shrink-0 md:order-2 md:h-auto md:flex-1">
					<div ref={containerRef} className="absolute inset-0 bg-white" />
					{!loaded && (
						<div className="text-muted-foreground absolute inset-0 z-[500] flex flex-col items-center justify-center gap-2 bg-slate-50/85 text-sm">
							<div className="size-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-500" />
							<span>{t("loading")}</span>
							<span className="text-xs">{t("loading_hint")}</span>
						</div>
					)}
					{feedError && (
						<div className="absolute top-3 left-1/2 z-[1000] -translate-x-1/2 rounded-md bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 shadow">
							{t("feed_error")}
						</div>
					)}
					<div className="absolute top-2.5 right-2.5 z-[1000]">
						<DropdownMenu modal={false}>
							<DropdownMenuTrigger asChild>
								<button
									type="button"
									className="flex items-center gap-1.5 rounded-lg border bg-white/95 px-3 py-1.5 text-xs font-bold shadow"
								>
									<Layers className="size-4" />
									{t("layers")}
								</button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end" className="z-[1100] w-56">
								<DropdownMenuLabel>{t("base_layer")}</DropdownMenuLabel>
								<DropdownMenuRadioGroup
									value={base}
									onValueChange={(v) => setBase(v as BaseLayer)}
								>
									<DropdownMenuRadioItem value="satellite">
										{t("base_satellite")}
									</DropdownMenuRadioItem>
									<DropdownMenuRadioItem value="osm">
										{t("base_osm")}
									</DropdownMenuRadioItem>
									<DropdownMenuRadioItem value="topo">
										{t("base_topo")}
									</DropdownMenuRadioItem>
									<DropdownMenuRadioItem value="none">
										{t("base_none")}
									</DropdownMenuRadioItem>
								</DropdownMenuRadioGroup>
								<DropdownMenuSeparator />
								<DropdownMenuLabel>{t("overlays")}</DropdownMenuLabel>
								<DropdownMenuCheckboxItem
									checked={hillshade}
									onCheckedChange={setHillshade}
									onSelect={(e) => e.preventDefault()}
								>
									{t("overlay_hillshade")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuCheckboxItem
									checked={topoOverlay}
									onCheckedChange={setTopoOverlay}
									onSelect={(e) => e.preventDefault()}
								>
									{t("overlay_topo")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuCheckboxItem
									checked={thermals}
									onCheckedChange={setThermals}
									onSelect={(e) => e.preventDefault()}
								>
									{t("overlay_thermals")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuCheckboxItem
									checked={sitesOn}
									onCheckedChange={setSitesOn}
									onSelect={(e) => e.preventDefault()}
								>
									{t("overlay_sites")}
								</DropdownMenuCheckboxItem>
								<DropdownMenuCheckboxItem
									checked={helicoptersOn}
									onCheckedChange={setHelicoptersOn}
									onSelect={(e) => e.preventDefault()}
								>
									{t("overlay_helicopters")}
								</DropdownMenuCheckboxItem>
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
					<button
						type="button"
						onClick={recenter}
						className="absolute bottom-10 left-2.5 z-[1000] flex items-center gap-1.5 rounded-lg border bg-white/95 px-3 py-1.5 text-xs font-bold shadow"
					>
						<Crosshair className="size-4" />
						{t("recenter")}
					</button>
				</div>
			</div>
		</div>
	);
}

function PilotRow({
	row,
	offline,
	selected,
	trail,
	onToggleTrail,
	onSelect,
}: {
	row: Row;
	offline: boolean;
	selected: boolean;
	trail: boolean;
	onToggleTrail: (on: boolean) => void;
	onSelect: () => void;
}) {
	const t = useTranslations("LiveMapPage");
	const { last } = row;
	const vz = Number(last.vz.toFixed(1));
	const vzClass =
		Math.abs(vz) < 0.2
			? "text-muted-foreground"
			: vz > 0
				? "text-green-600"
				: "text-red-600";
	const sourceBadge =
		row.source === "extk" || row.source === "xcontest"
			? sourceLabel(row.source)
			: null;

	return (
		<div
			data-pid={row.id}
			className={cn(
				"flex items-start gap-2 border-b border-l-[3px] border-l-transparent py-2 pl-3 hover:bg-slate-50",
				selected && "border-l-blue-500 bg-blue-50",
			)}
		>
			<input
				type="checkbox"
				checked={trail}
				aria-label={t("show_trail")}
				title={t("show_trail")}
				onChange={(e) => onToggleTrail(e.target.checked)}
				className="mt-1 size-3.5 shrink-0 cursor-pointer accent-blue-500"
			/>
			<button
				type="button"
				onClick={onSelect}
				className="min-w-0 flex-1 cursor-pointer pr-3 text-left"
			>
				<div className="flex items-center gap-2">
					<span
						className="size-2.5 shrink-0 rounded-full ring-2 ring-black/10"
						style={{ background: row.color }}
					/>
					<div className="min-w-0 flex-1">
						<div className="truncate text-sm font-bold">
							{row.label}
							{sourceBadge && (
								<span
									className={cn(
										"ml-1 rounded border px-1 text-[8px] font-extrabold",
										row.source === "extk"
											? "border-orange-200 bg-orange-50 text-orange-500"
											: "border-lime-200 bg-lime-50 text-lime-600",
									)}
								>
									{sourceBadge}
								</span>
							)}
						</div>
						{row.hexId && row.hexId !== row.label && (
							<div className="text-muted-foreground truncate font-mono text-[10px] font-semibold">
								{row.hexId}
							</div>
						)}
					</div>
					{row.sos && (
						<span className="live-map-sos-pill">{t("sos_label")}</span>
					)}
					{offline && (
						<span className="shrink-0 text-[10px] font-bold text-amber-500">
							{t("ago", { time: formatDuration(Date.now() - last.ts) })}
						</span>
					)}
				</div>
				{offline && (
					<div className="pt-0.5 pl-[18px] font-mono text-[10px] text-slate-700">
						{formatCoords(last.lat, last.lon)}
					</div>
				)}
				<div className="text-muted-foreground mt-0.5 flex flex-wrap items-center gap-2 pl-[18px] text-[11px] font-bold">
					<span>
						{Math.round(last.alt)}
						<span className="text-[8px]">m</span>
					</span>
					{offline ? (
						<span className="font-normal">
							{t("points", { count: row.points })}
						</span>
					) : (
						<>
							<span>
								{Math.round(last.spd)}
								<span className="text-[8px]">km/h</span>
							</span>
							<span className={vzClass}>
								{vz >= 0 ? "+" : ""}
								{vz}
								<span className="text-[8px]">m/s</span>
							</span>
						</>
					)}
				</div>
			</button>
		</div>
	);
}
