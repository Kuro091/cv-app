// Invented sample data for the recreated interfaces: no real places, people, vehicles or clients.

export const driverTablet = {
  summary:
    "A driver's tablet showing today's route sheet: a list of stops with their bins and time windows, a map of the route with the truck at the current stop, and a banner sending the changes the driver saved while offline.",
  title: "Route sheet",
  round: "Tuesday morning round",
  vehicle: "Truck 3",
  connection: "Online",
  sync: {
    title: "Back online. Sending the changes saved on this tablet.",
    actions: [
      { label: "Stop 1 emptied", state: "sent" },
      { label: "Stop 2 emptied, photo of the bin", state: "sending" },
      { label: "Stop 3 skipped, gate locked", state: "waiting" },
    ],
  },
  syncStates: { sent: "Sent", sending: "Sending", waiting: "Waiting" },
  stopStates: { done: "Emptied", skipped: "Skipped", current: "Now", next: "Next" },
  map: "Route map",
  stops: [
    {
      street: "Kase tee",
      bin: "Mixed waste, 600 litres",
      window: "07:30–08:00",
      state: "done",
      at: [56, 214],
    },
    {
      street: "Vahtra põik",
      bin: "Paper and cardboard, 240 litres",
      window: "08:00–08:30",
      state: "done",
      at: [56, 132],
    },
    {
      street: "Pihlaka tänav",
      bin: "Bio-waste, 140 litres",
      window: "08:15–08:45",
      state: "skipped",
      at: [176, 132],
    },
    {
      street: "Rukkilille tee",
      bin: "Packaging, 370 litres",
      window: "08:30–09:00",
      state: "current",
      at: [176, 52],
    },
    {
      street: "Sinilille põik",
      bin: "Mixed waste, 800 litres",
      window: "09:00–09:30",
      state: "next",
      at: [300, 52],
    },
    {
      street: "Kuuse tee",
      bin: "Glass, 240 litres",
      window: "09:15–09:45",
      state: "next",
      at: [300, 172],
    },
  ],
} as const;

export const constructionConsole = {
  summary:
    "An office planner's day board: construction-site tasks waiting to be placed, each truck's route sheet with the tasks placed on it, and a task drawer where the driver changed the weight meanwhile, offering to keep the driver's value or use the planner's own.",
  windowTitle: "Day plan",
  navigation: ["Overview", "Day plan", "Route sheets", "Tasks"],
  waitingTitle: "Waiting",
  urgent: "Urgent",
  waiting: [
    {
      id: "#2041",
      place: "School extension, Pargi tee",
      detail: "Skip 8 m³ · Mixed construction waste",
      time: "09:00–11:00",
      urgent: true,
    },
    {
      id: "#2044",
      place: "Row houses, Metsa põik",
      detail: "Skip 15 m³ · Concrete and brick",
      time: "10:00–12:00",
      urgent: false,
    },
    {
      id: "#2047",
      place: "Office fit-out, Jõe tänav",
      detail: "Bag 1 m³ · Plasterboard",
      time: "Any time",
      urgent: false,
    },
  ],
  sheetsTitle: "Sheets",
  taskStates: { done: "Done", inProgress: "In progress", waiting: "Waiting" },
  sheets: [
    {
      name: "Sheet A",
      truck: "Hook lift truck",
      driver: "Driver Mart",
      start: "Planned 07:00",
      tasks: [
        { id: "#2029", place: "Harbour warehouse, Sadama põik", state: "done" },
        { id: "#2033", place: "Kindergarten, Lepa tee", state: "inProgress" },
        { id: "#2038", place: "Library roof, Kooli tänav", state: "waiting" },
      ],
    },
    {
      name: "Sheet B",
      truck: "Skip loader",
      driver: "Driver Kaja",
      start: "Planned 07:30",
      tasks: [
        { id: "#2030", place: "Bridge repair, Raudtee tänav", state: "done" },
        { id: "#2035", place: "Apartment block, Tamme tee", state: "waiting" },
      ],
    },
    {
      name: "Sheet C",
      truck: "Crane truck",
      driver: "Driver Toomas",
      start: "Planned 08:00",
      tasks: [
        { id: "#2036", place: "Sports hall, Staadioni tee", state: "waiting" },
        { id: "#2039", place: "Garage block, Aia põik", state: "waiting" },
      ],
    },
  ],
  drawer: {
    task: "#2033",
    taskLabel: "Task",
    place: "Kindergarten, Lepa tee",
    field: "Weight",
    mine: "5.8 t",
    changedBy: "The driver changed it at 10:42: 6.2 t",
    keepTheirs: "Keep theirs",
    useMine: "Use mine",
  },
} as const;
