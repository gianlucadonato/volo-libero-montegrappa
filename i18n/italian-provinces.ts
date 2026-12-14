/**
 * Italian provinces (and metropolitan cities) by name, to their two-letter
 * code, the format of the profile's `province` field. Names are normalised
 * with `normaliseProvinceName`.
 *
 * Sardinia's 2025 provinces have no official code yet: they use the codes of
 * the former provinces they replace (Gallura OT, Medio Campidano VS, Sulcis
 * Iglesiente CI, Ogliastra OG).
 */
const PROVINCES: Record<string, string> = {
	agrigento: "AG",
	alessandria: "AL",
	ancona: "AN",
	aosta: "AO",
	"valle d'aosta": "AO",
	arezzo: "AR",
	"ascoli piceno": "AP",
	asti: "AT",
	avellino: "AV",
	bari: "BA",
	"barletta-andria-trani": "BT",
	belluno: "BL",
	benevento: "BN",
	bergamo: "BG",
	biella: "BI",
	bologna: "BO",
	bolzano: "BZ",
	"alto adige": "BZ",
	brescia: "BS",
	brindisi: "BR",
	cagliari: "CA",
	caltanissetta: "CL",
	campobasso: "CB",
	caserta: "CE",
	catania: "CT",
	catanzaro: "CZ",
	chieti: "CH",
	como: "CO",
	cosenza: "CS",
	cremona: "CR",
	crotone: "KR",
	cuneo: "CN",
	enna: "EN",
	fermo: "FM",
	ferrara: "FE",
	firenze: "FI",
	foggia: "FG",
	"forli-cesena": "FC",
	frosinone: "FR",
	"gallura nord-est sardegna": "OT",
	genova: "GE",
	gorizia: "GO",
	grosseto: "GR",
	imperia: "IM",
	isernia: "IS",
	"l'aquila": "AQ",
	"la spezia": "SP",
	latina: "LT",
	lecce: "LE",
	lecco: "LC",
	livorno: "LI",
	lodi: "LO",
	lucca: "LU",
	macerata: "MC",
	mantova: "MN",
	"massa-carrara": "MS",
	matera: "MT",
	"medio campidano": "VS",
	messina: "ME",
	milano: "MI",
	modena: "MO",
	"monza e della brianza": "MB",
	napoli: "NA",
	novara: "NO",
	nuoro: "NU",
	ogliastra: "OG",
	oristano: "OR",
	padova: "PD",
	palermo: "PA",
	parma: "PR",
	pavia: "PV",
	perugia: "PG",
	"pesaro e urbino": "PU",
	pescara: "PE",
	piacenza: "PC",
	pisa: "PI",
	pistoia: "PT",
	pordenone: "PN",
	potenza: "PZ",
	prato: "PO",
	ragusa: "RG",
	ravenna: "RA",
	"reggio calabria": "RC",
	"reggio di calabria": "RC",
	"reggio emilia": "RE",
	"reggio nell'emilia": "RE",
	rieti: "RI",
	rimini: "RN",
	roma: "RM",
	"roma capitale": "RM",
	rovigo: "RO",
	salerno: "SA",
	sassari: "SS",
	savona: "SV",
	siena: "SI",
	siracusa: "SR",
	sondrio: "SO",
	"sud sardegna": "SU",
	"sulcis iglesiente": "CI",
	taranto: "TA",
	teramo: "TE",
	terni: "TR",
	torino: "TO",
	trapani: "TP",
	trento: "TN",
	treviso: "TV",
	trieste: "TS",
	udine: "UD",
	varese: "VA",
	venezia: "VE",
	"verbano-cusio-ossola": "VB",
	vercelli: "VC",
	verona: "VR",
	"vibo valentia": "VV",
	vicenza: "VI",
	viterbo: "VT",
};

/** Lowercase, no accents, no "Provincia di"-style prefix. */
export function normaliseProvinceName(name: string) {
	return name
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLowerCase()
		.replace(/[’`]/g, "'")
		.replace(
			/^(citta metropolitana|provincia autonoma|provincia|libero consorzio comunale|ente di decentramento regionale)( di| della| del| dell')?\s*/,
			"",
		)
		.trim();
}

/**
 * The code of a province as OpenStreetMap names it, or "" when unknown. Names
 * can be bilingual ("Bolzano - Bozen", "Casteddu/Cagliari"): each part is tried.
 */
export function italianProvinceCode(...names: (string | undefined)[]) {
	for (const name of names) {
		if (!name) continue;
		const parts = [name, ...name.split(/\s+-\s+|\s*\/\s*/)];
		for (const part of parts) {
			const code = PROVINCES[normaliseProvinceName(part)];
			if (code) return code;
		}
	}
	return "";
}
