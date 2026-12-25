// Exact Certificate of Analysis (COA) transcriptions from business-supplied Herbified Healthcare reports.
// Do NOT alter numerical results, batch numbers, or issuer details without updated source COAs.

const COMMON_ISSUER = {
  labName: "Herbified Healthcare",
  labAddress: "D8/2, Second Floor, Okhla Industrial Area, Phase-2, New Delhi-110020",
  labPhone: "+919354155957",
  labEmail: "support@herbified.in",
  reportType: "Certificate of Analysis (COA) — In-House",
  specification: "Inhouse",
  mfgDate: "09/2026",
  expDate: "09/2029",
  reportDate: "09/2026",
  remarks: "The sample complies with the listed parameters.",
};

const HEAVY_METAL_ROWS = [
  { group: "Heavy Metals", parameter: "Arsenic", specification: "NMT 1 ppm", result: "Complies", method: "ICP-MS" },
  { group: "Heavy Metals", parameter: "Lead", specification: "NMT 1 ppm", result: "Complies", method: "ICP-MS" },
  { group: "Heavy Metals", parameter: "Mercury", specification: "NMT 0.1 ppm", result: "Complies", method: "ICP-MS" },
  { group: "Heavy Metals", parameter: "Cadmium", specification: "NMT 0.3 ppm", result: "Complies", method: "ICP-MS" },
];

export const VERIFIED_COA_RECORDS = {
  "titan-shilajit-resin": {
    ...COMMON_ISSUER,
    title: "Titan Shilajit Resin 10gm — Certificate of Analysis (COA)",
    productName: "Titan Shilajit Resin 10gm",
    botanicalName: "Asphaltum punjabianum",
    reportNumber: "HFHC/SRSR/26-27/09-01",
    batchNumber: "HHC-SRSR-09/26-01",
    batchSize: "30kg",
    imagePreviewUrl: "/uploads/lab-reports/titan-shilajit-resin.jpg",
    testResults: [
      { group: "Physicochemical", parameter: "Nature", specification: "Dark brown colored", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "Taste / Odor", specification: "Characteristic", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "pH (1% w/v solution)", specification: "3–8", result: "6.21", method: "API-14/IH" },
      { group: "Physicochemical", parameter: "Total soluble solids in water", specification: "NLT 95.0%", result: "99.8% w/w", method: "API/IH/03" },
      { group: "Physicochemical", parameter: "Identification Fulvic Acid", specification: "NLT 70.0%", result: "74.4% w/w", method: "By Titrimetric" },
      ...HEAVY_METAL_ROWS,
      { group: "Microbiological Test", parameter: "Total Aerobic Microbial Count", specification: "NMT 1000 cfu/g", result: "Complies", method: "IP/IH/07" },
      { group: "Microbiological Test", parameter: "Total Yeast & Mould", specification: "NMT 100 cfu/g", result: "Complies", method: "IP/IH/08" },
      { group: "Microbiological Test", parameter: "Escherichia coli", specification: "Absent", result: "Complies", method: "IP/IH/09" },
      { group: "Microbiological Test", parameter: "Salmonella Sp.", specification: "Absent", result: "Complies", method: "IP/IH/10" },
      { group: "Microbiological Test", parameter: "Staphylococcus aureus", specification: "Absent", result: "Complies", method: "IP/IH/11" },
    ],
  },
  "titan-honey-sticks-classic": {
    ...COMMON_ISSUER,
    title: "Titan Shilajit Stick Classic — Certificate of Analysis (COA)",
    productName: "Titan Shilajit stick classic",
    reportNumber: "HFHC/SHCSSR/26-27/09-01",
    batchNumber: "HHC-SHCSSR-09/26-01",
    batchSize: "150kg",
    imagePreviewUrl: "/uploads/lab-reports/titan-honey-sticks-classic.jpg",
    coaNote: "Made with shilajit resin containing more than 70% of Fulvic acid.",
    testResults: [
      { group: "Physicochemical", parameter: "Nature", specification: "Dark blackish brown to dark brown colored semi-solid", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "Taste / Odor", specification: "Characteristic", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "pH (1% w/v solution)", specification: "3–8", result: "6.35", method: "API-14/IH" },
      { group: "Physicochemical", parameter: "Total soluble solids in water", specification: "NLT 95.0%", result: "99.8% w/w", method: "API/IH/03" },
      ...HEAVY_METAL_ROWS,
    ],
  },
  "titan-honey-sticks-dark-chocolate": {
    ...COMMON_ISSUER,
    title: "Titan Shilajit Stick Chocolate — Certificate of Analysis (COA)",
    productName: "Titan Shilajit stick Chocolate",
    reportNumber: "HFHC/SHSDSR/26-27/09-01",
    batchNumber: "HHC-SHSDSR-09/26-01",
    batchSize: "90kg",
    imagePreviewUrl: "/uploads/lab-reports/titan-honey-sticks-dark-chocolate.jpg",
    coaNote: "Made with shilajit resin containing more than 70% of Fulvic acid.",
    testResults: [
      { group: "Physicochemical", parameter: "Nature", specification: "Dark blackish brown to dark brown colored semi-solid", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "Taste / Odor", specification: "Characteristic", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "pH (1% w/v solution)", specification: "3–8", result: "6.47", method: "API-14/IH" },
      { group: "Physicochemical", parameter: "Total soluble solids in water", specification: "NLT 95.0%", result: "99.8% w/w", method: "API/IH/03" },
      ...HEAVY_METAL_ROWS,
    ],
  },
  "titan-honey-sticks-strawberry": {
    ...COMMON_ISSUER,
    title: "Titan Shilajit Stick Strawberry — Certificate of Analysis (COA)",
    productName: "Titan Shilajit stick Strawberry",
    reportNumber: "HFHC/SHSSSR/26-27/09-01",
    batchNumber: "HHC-SHSSSR-09/26-01",
    batchSize: "100kg",
    imagePreviewUrl: "/uploads/lab-reports/titan-honey-sticks-strawberry.jpg",
    coaNote: "Made with shilajit resin containing more than 70% of Fulvic acid.",
    testResults: [
      { group: "Physicochemical", parameter: "Nature", specification: "Dark blackish brown to dark brown colored semi-solid", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "Taste / Odor", specification: "Characteristic", result: "Complies", method: "Organoleptic" },
      { group: "Physicochemical", parameter: "pH (1% w/v solution)", specification: "3–8", result: "6.42", method: "API-14/IH" },
      { group: "Physicochemical", parameter: "Total soluble solids in water", specification: "NLT 95.0%", result: "99.7% w/w", method: "API/IH/03" },
      ...HEAVY_METAL_ROWS,
    ],
  },
};
