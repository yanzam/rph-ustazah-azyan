// Dijana daripada "RPT 2027 PENDIDIKAN ISLAM Tingkatan 4 Kump B" (PDF). Teks SK/SP diambil daripada templat RPH Tingkatan 4.
// Jangan sunting secara manual.
export type PelajaranRptT4 = { sk: string; sp: string[]; teknik: string[] }
export type MingguRptT4 = { label: string; mula: string; tamat: string; pelajaran: PelajaranRptT4[]; nilai: string; nota?: string }
export const rptT4: MingguRptT4[] = [
 {
  "label": "M1",
  "mula": "2027-01-04",
  "tamat": "2027-01-08",
  "pelajaran": [],
  "nilai": "",
  "nota": "MINGGU ORIENTASI"
 },
 {
  "label": "M2",
  "mula": "2027-01-11",
  "tamat": "2027-01-15",
  "pelajaran": [
   {
    "sk": "1.28",
    "sp": [
     "1.28.1"
    ],
    "teknik": [
     "Rally Robin"
    ]
   },
   {
    "sk": "6.17",
    "sp": [
     "6.17.1",
     "6.17.2"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M3",
  "mula": "2027-01-18",
  "tamat": "2027-01-22",
  "pelajaran": [
   {
    "sk": "1.28",
    "sp": [
     "1.28.2"
    ],
    "teknik": [
     "Round Robin"
    ]
   },
   {
    "sk": "6.17",
    "sp": [
     "6.17.3",
     "6.17.4"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M4",
  "mula": "2027-01-25",
  "tamat": "2027-01-29",
  "pelajaran": [
   {
    "sk": "1.28",
    "sp": [
     "1.28.3"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   },
   {
    "sk": "3.9",
    "sp": [
     "3.9.1",
     "3.9.2"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M5",
  "mula": "2027-02-01",
  "tamat": "2027-02-05",
  "pelajaran": [
   {
    "sk": "1.32",
    "sp": [
     "1.32.1"
    ],
    "teknik": [
     "Round Robin"
    ]
   },
   {
    "sk": "3.9",
    "sp": [
     "3.9.3",
     "3.9.4"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M6",
  "mula": "2027-02-15",
  "tamat": "2027-02-19",
  "pelajaran": [
   {
    "sk": "1.32",
    "sp": [
     "1.32.2"
    ],
    "teknik": []
   },
   {
    "sk": "6.15",
    "sp": [
     "6.15.1",
     "6.15.2"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M7",
  "mula": "2027-02-22",
  "tamat": "2027-02-26",
  "pelajaran": [
   {
    "sk": "1.32",
    "sp": [
     "1.32.3"
    ],
    "teknik": []
   },
   {
    "sk": "6.15",
    "sp": [
     "6.15.3",
     "6.15.4",
     "6.15.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M8",
  "mula": "2027-03-01",
  "tamat": "2027-03-05",
  "pelajaran": [
   {
    "sk": "1.32",
    "sp": [
     "1.32.4"
    ],
    "teknik": []
   },
   {
    "sk": "4.20",
    "sp": [
     "4.20.1",
     "4.20.2"
    ],
    "teknik": [
     "Team Stand-N-Share"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M9",
  "mula": "2027-03-15",
  "tamat": "2027-03-19",
  "pelajaran": [
   {
    "sk": "1.32",
    "sp": [
     "1.32.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   },
   {
    "sk": "4.20",
    "sp": [
     "4.20.3",
     "4.20.4",
     "4.20.5"
    ],
    "teknik": []
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M10",
  "mula": "2027-03-22",
  "tamat": "2027-03-26",
  "pelajaran": [
   {
    "sk": "1.32",
    "sp": [
     "1.32.6"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   },
   {
    "sk": "4.20",
    "sp": [
     "4.20.6",
     "4.20.7",
     "4.20.8"
    ],
    "teknik": []
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M11",
  "mula": "2027-03-29",
  "tamat": "2027-04-02",
  "pelajaran": [
   {
    "sk": "1.26",
    "sp": [
     "1.26.1"
    ],
    "teknik": [
     "Rally Robin"
    ]
   },
   {
    "sk": "4.21",
    "sp": [
     "4.21.1",
     "4.21.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M12",
  "mula": "2027-04-05",
  "tamat": "2027-04-09",
  "pelajaran": [
   {
    "sk": "1.26",
    "sp": [
     "1.26.1"
    ],
    "teknik": [
     "Rally Robin"
    ]
   },
   {
    "sk": "4.21",
    "sp": [
     "4.21.3",
     "4.21.4",
     "4.21.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M13",
  "mula": "2027-04-12",
  "tamat": "2027-04-16",
  "pelajaran": [
   {
    "sk": "1.26",
    "sp": [
     "1.26.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "4.24",
    "sp": [
     "4.24.1",
     "4.24.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M14",
  "mula": "2027-04-19",
  "tamat": "2027-04-23",
  "pelajaran": [
   {
    "sk": "1.26",
    "sp": [
     "1.26.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "4.24",
    "sp": [
     "4.24.3",
     "4.24.4",
     "4.24.5"
    ],
    "teknik": []
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M15",
  "mula": "2027-04-26",
  "tamat": "2027-04-30",
  "pelajaran": [
   {
    "sk": "1.26",
    "sp": [
     "1.26.3"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   },
   {
    "sk": "3.10",
    "sp": [
     "3.10.1",
     "3.10.2"
    ],
    "teknik": []
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M16",
  "mula": "2027-05-03",
  "tamat": "2027-05-07",
  "pelajaran": [
   {
    "sk": "1.26",
    "sp": [
     "1.26.4"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   },
   {
    "sk": "3.10",
    "sp": [
     "3.10.3",
     "3.10.4",
     "3.10.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M17",
  "mula": "2027-05-10",
  "tamat": "2027-05-14",
  "pelajaran": [
   {
    "sk": "1.27",
    "sp": [
     "1.27.1"
    ],
    "teknik": [
     "Rally Robin"
    ]
   },
   {
    "sk": "4.22",
    "sp": [
     "4.22.1",
     "4.22.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M18",
  "mula": "2027-06-07",
  "tamat": "2027-06-11",
  "pelajaran": [
   {
    "sk": "1.27",
    "sp": [
     "1.27.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "4.22",
    "sp": [
     "4.22.3",
     "4.22.4",
     "4.22.5"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M19",
  "mula": "2027-06-14",
  "tamat": "2027-06-18",
  "pelajaran": [
   {
    "sk": "1.27",
    "sp": [
     "1.27.3"
    ],
    "teknik": [
     "Hot Seat"
    ]
   },
   {
    "sk": "5.13",
    "sp": [
     "5.13.1",
     "5.13.2"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M20",
  "mula": "2027-06-21",
  "tamat": "2027-06-25",
  "pelajaran": [
   {
    "sk": "1.27",
    "sp": [
     "1.27.4"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   },
   {
    "sk": "5.13",
    "sp": [
     "5.13.3",
     "5.13.4"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M21",
  "mula": "2027-06-28",
  "tamat": "2027-07-02",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.1"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   },
   {
    "sk": "5.11",
    "sp": [
     "5.11.1",
     "5.11.2"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M22",
  "mula": "2027-07-05",
  "tamat": "2027-07-09",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.2"
    ],
    "teknik": []
   },
   {
    "sk": "5.11",
    "sp": [
     "5.11.3",
     "5.11.4",
     "5.11.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M23",
  "mula": "2027-07-12",
  "tamat": "2027-07-16",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.3"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "5.10",
    "sp": [
     "5.10.1",
     "5.10.2"
    ],
    "teknik": []
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M24",
  "mula": "2027-07-19",
  "tamat": "2027-07-23",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.4"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   },
   {
    "sk": "5.10",
    "sp": [
     "5.10.3",
     "5.10.4",
     "5.10.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M25",
  "mula": "2027-07-26",
  "tamat": "2027-07-30",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.5"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "5.12",
    "sp": [
     "5.12.1",
     "5.12.2"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   }
  ],
  "nilai": "KASIH SAYANG"
 },
 {
  "label": "M26",
  "mula": "2027-08-02",
  "tamat": "2027-08-06",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.6"
    ],
    "teknik": []
   },
   {
    "sk": "5.12",
    "sp": [
     "5.12.3",
     "5.12.4",
     "5.12.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "KASIH SAYANG"
 },
 {
  "label": "M27",
  "mula": "2027-08-09",
  "tamat": "2027-08-13",
  "pelajaran": [
   {
    "sk": "1.29",
    "sp": [
     "1.29.7",
     "1.29.8"
    ],
    "teknik": []
   },
   {
    "sk": "2.9",
    "sp": [
     "2.9.1",
     "2.9.2"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   }
  ],
  "nilai": "KASIH SAYANG"
 },
 {
  "label": "M28",
  "mula": "2027-08-16",
  "tamat": "2027-08-20",
  "pelajaran": [
   {
    "sk": "1.31",
    "sp": [
     "1.31.1"
    ],
    "teknik": [
     "Rally Robin"
    ]
   },
   {
    "sk": "2.9",
    "sp": [
     "2.9.3",
     "2.9.4"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   }
  ],
  "nilai": "KASIH SAYANG"
 },
 {
  "label": "M29",
  "mula": "2027-08-23",
  "tamat": "2027-08-27",
  "pelajaran": [
   {
    "sk": "1.31",
    "sp": [
     "1.31.2"
    ],
    "teknik": []
   },
   {
    "sk": "2.9",
    "sp": [
     "2.9.5",
     "2.9.6"
    ],
    "teknik": []
   }
  ],
  "nilai": "KASIH SAYANG"
 },
 {
  "label": "M30",
  "mula": "2027-09-06",
  "tamat": "2027-09-10",
  "pelajaran": [
   {
    "sk": "1.31",
    "sp": [
     "1.31.3"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   },
   {
    "sk": "6.16",
    "sp": [
     "6.16.1",
     "6.16.2"
    ],
    "teknik": []
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M31",
  "mula": "2027-09-13",
  "tamat": "2027-09-17",
  "pelajaran": [
   {
    "sk": "1.31",
    "sp": [
     "1.31.4"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   },
   {
    "sk": "6.16",
    "sp": [
     "6.16.3",
     "6.16.4"
    ],
    "teknik": []
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M32",
  "mula": "2027-09-20",
  "tamat": "2027-09-24",
  "pelajaran": [
   {
    "sk": "1.31",
    "sp": [
     "1.31.5"
    ],
    "teknik": []
   },
   {
    "sk": "6.16",
    "sp": [
     "6.16.5",
     "6.16.6"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "HORMAT MENGHORMATI"
 },
 {
  "label": "M33",
  "mula": "2027-09-27",
  "tamat": "2027-10-01",
  "pelajaran": [
   {
    "sk": "1.31",
    "sp": [
     "1.31.6",
     "1.31.7"
    ],
    "teknik": [
     "i-THINK"
    ]
   },
   {
    "sk": "6.18",
    "sp": [
     "6.18.1",
     "6.18.2"
    ],
    "teknik": [
     "Mix-N-Match"
    ]
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M34",
  "mula": "2027-10-04",
  "tamat": "2027-10-08",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.1"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   },
   {
    "sk": "6.18",
    "sp": [
     "6.18.3",
     "6.18.4"
    ],
    "teknik": []
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M35",
  "mula": "2027-10-11",
  "tamat": "2027-10-15",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.2"
    ],
    "teknik": []
   },
   {
    "sk": "4.23",
    "sp": [
     "4.23.1",
     "4.23.2",
     "4.23.3"
    ],
    "teknik": [
     "Role Play"
    ]
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M36",
  "mula": "2027-10-18",
  "tamat": "2027-10-22",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.3"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "4.23",
    "sp": [
     "4.23.4",
     "4.23.5",
     "4.23.6"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   }
  ],
  "nilai": "BERTANGGUNGJAWAB"
 },
 {
  "label": "M37",
  "mula": "2027-10-25",
  "tamat": "2027-10-29",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.4"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "3.11",
    "sp": [
     "3.11.1",
     "3.11.2"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M38",
  "mula": "2027-11-01",
  "tamat": "2027-11-05",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.5"
    ],
    "teknik": []
   },
   {
    "sk": "3.11",
    "sp": [
     "3.11.3",
     "3.11.4",
     "3.11.5"
    ],
    "teknik": [
     "i-THINK"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M39",
  "mula": "2027-11-08",
  "tamat": "2027-11-12",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.6"
    ],
    "teknik": [
     "Fan-N-Pick"
    ]
   },
   {
    "sk": "2.8",
    "sp": [
     "2.8.1",
     "2.8.2"
    ],
    "teknik": [
     "Timed Pair Share"
    ]
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M40",
  "mula": "2027-11-15",
  "tamat": "2027-11-19",
  "pelajaran": [
   {
    "sk": "1.30",
    "sp": [
     "1.30.7",
     "1.30.8"
    ],
    "teknik": [
     "i-THINK"
    ]
   },
   {
    "sk": "2.8",
    "sp": [
     "2.8.3",
     "2.8.4",
     "2.8.5"
    ],
    "teknik": []
   }
  ],
  "nilai": "KEGEMBIRAAN"
 },
 {
  "label": "M41 - M42",
  "mula": "2027-11-22",
  "tamat": "2027-12-03",
  "pelajaran": [],
  "nilai": "KASIH SAYANG",
  "nota": "UJIAN AKHIR SESI AKADEMIK (UASA)"
 }
]
