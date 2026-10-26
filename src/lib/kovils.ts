export type Kovil = {
  value: string;
  label: string;
  pirivus: string[];
};

export const KOVILS: Kovil[] = [
  {
    value: "ilayathangudi",
    label: "Ilayathangudi Kovil",
    pirivus: [
      "Okkurudaiyar",
      "Pattinasamiyar",
      "Perumaruthurudaiyar",
      "Kazhanivasaludaiyar",
      "Kinginikoorudaiyar",
      "Perasenthurudaiyar",
      "Sirusenthurudaiyar",
    ],
  },
  {
    value: "mathur",
    label: "Mathur Kovil",
    pirivus: [
      "Uraiyurudaiyar",
      "Arumbakkurudaiyar",
      "Mannurudaiyar",
      "Manalurudaiyar",
      "Kannurudaiyar",
      "Karuppurudaiyar",
      "Kulathurudaiyar",
    ],
  },
  {
    value: "vairavan",
    label: "Vairavan Kovil",
    pirivus: [
      "Sirukulathurudaiyar – Periya Vaguppu",
      "Sirukulathurudaiyar – Theiyanar Vaguppu",
      "Sirukulathurudaiyar – Pillaiyar Vaguppu",
      "Kazhanivasaludaiyar",
      "Maruthendhrapuramudaiyar",
    ],
  },
  { value: "iraniyur", label: "Iraniyur Kovil", pirivus: [] },
  { value: "pillayarpatti", label: "Pillayarpatti Kovil", pirivus: [] },
  { value: "nemam", label: "Nemam Kovil", pirivus: [] },
  { value: "iluppaikkudi", label: "Iluppaikkudi Kovil", pirivus: [] },
  { value: "soorakudi", label: "Soorakudi Kovil", pirivus: [] },
  { value: "velankudi", label: "Velankudi Kovil", pirivus: [] },
];

export function kovilByValue(value: string | null | undefined) {
  return KOVILS.find((k) => k.value === value);
}

/** Saved as the Pirivu when the Kovil has none (the field isn't asked then). */
export const NO_PIRIVU = "NA";

/** Whether the Kovil with this label has no Pirivus, so none is asked and "NA" is saved. */
export function kovilWithoutPirivus(label: string | null | undefined) {
  const kovil = KOVILS.find((k) => k.label === label);
  return Boolean(kovil) && kovil!.pirivus.length === 0;
}

/** The Pirivu to show: "NA" for a Kovil without Pirivus (older rows may have it blank). */
export function pirivuLabel(kovil: string | null | undefined, pirivu: string | null | undefined) {
  return kovilWithoutPirivus(kovil) ? NO_PIRIVU : (pirivu ?? "");
}
