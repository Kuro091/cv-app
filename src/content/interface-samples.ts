// Invented sample data for the recreated interfaces: no real places, people, vehicles or clients.

export const driverTablet = {
  summary:
    "A driver’s tablet showing today’s route sheet: a list of stops with their bins and time windows, a map of the route with the truck at the current stop, and a banner sending the changes the driver saved while offline.",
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
    "An office planner’s day board: construction-site tasks waiting to be placed, each truck’s route sheet with the tasks placed on it, and a task drawer where the driver changed the weight meanwhile, offering to keep the driver’s value or use the planner’s own.",
  windowTitle: "Planning console",
  navigation: ["Overview", "Day plan", "Route sheets", "Tasks"],
  activeTab: "Day plan",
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
    changedBy: "The driver set it to 6.2 t at 10:42",
    keepTheirs: "Keep theirs",
    // Not named useMine: the React Compiler reads a use-prefixed property as a hook and skips the component.
    takeMine: "Use mine",
  },
} as const;

export const helpdeskAutomation = {
  summary:
    "A workflow editor following one helpdesk ticket through the triage workflow: the ticket arrives, an AI agent answers with a fixed topic and team, a switch sends it down the development branch, a task is being created in the task tracker, and the task’s link is then written back onto the ticket.",
  windowTitle: "Workflow editor",
  workflow: "Ticket triage",
  status: "Active",
  run: "Ticket #4812 on its way since 10:42",
  nodeStates: { done: "Done", running: "Running", waiting: "Waiting" },
  trigger: {
    kind: "Trigger",
    name: "New helpdesk ticket",
    state: "done",
    ticket: "#4812",
    subject: "The monthly invoice export downloads an empty file",
    from: "From Harbour Bakery",
  },
  agent: {
    kind: "AI agent",
    name: "Triage the ticket",
    state: "done",
    tools: ["Language model", "Answer shape"],
    answer: [
      { label: "Topic", value: "Invoice export" },
      { label: "Team", value: "Development" },
    ],
  },
  router: {
    kind: "Switch",
    name: "Route by team",
    state: "done",
    branches: [
      { team: "Development", taken: true },
      { team: "Support", taken: false },
      { team: "Reporting", taken: false },
    ],
  },
  tracker: {
    kind: "Task tracker",
    name: "Create the task",
    state: "running",
    detail: "On the development board, with the ticket’s attachments",
  },
  writeBack: {
    kind: "Helpdesk",
    name: "Link the task on the ticket",
    state: "waiting",
    detail: "A reply written in the task then reaches the customer by email",
  },
} as const;

export const medicalSalesApp = {
  summary:
    "Two phone screens from a medical-device sales representative’s app: the day’s call plan with each visit’s time, doctor and status, and the barcode scanner reading a device label into the case log of a hospital visit.",
  tabs: ["Home", "Plan", "Scan", "Profile"],
  plan: {
    tab: "Plan",
    title: "Call plan",
    month: "December",
    week: ["30", "1", "2", "3", "4", "5", "6"],
    today: "2",
    day: "Wednesday 2 December",
    newActivity: "New activity",
    calls: [
      {
        time: "08:30",
        kind: "Product demonstration",
        contact: "Doctor Ilves",
        place: "Lakeside Hospital, cardiology",
        state: "completed",
      },
      {
        time: "10:00",
        kind: "Case support",
        contact: "Doctor Saar",
        place: "Lakeside Hospital, operating theatre",
        state: "inProgress",
      },
      {
        time: "13:30",
        kind: "Visit",
        contact: "Doctor Rebane",
        place: "Old Town Clinic",
        state: "planned",
      },
      {
        time: "15:00",
        kind: "Follow-up",
        contact: "Doctor Kuusk",
        place: "Riverside Hospital, vascular surgery",
        state: "cancelled",
      },
    ],
  },
  callStates: {
    completed: "Completed",
    inProgress: "In progress",
    planned: "Planned",
    cancelled: "Cancelled",
  },
  scan: {
    tab: "Scan",
    title: "Scan a device",
    hint: "Hold the label inside the frame",
    read: "Label read",
    fields: [
      { label: "Product", value: "Coronary stent system" },
      { label: "Product number", value: "04012345678901" },
      { label: "Use by", value: "August 2027" },
      { label: "Lot", value: "C24117" },
    ],
    caseLog: "Case log: Lakeside Hospital, 2 December",
    add: "Add to case log",
    again: "Scan again",
  },
} as const;

export const facelessStudio = {
  summary:
    "A video studio’s pipeline board: story films move through story, voice, film, check and post columns, and a new series’ first film waits at the style stop, where the agent goes on only after a person approves its style frames and cast sheet.",
  appName: "Studio",
  page: "Films",
  gate: "Approval stop",
  videoStates: { working: "Working", waiting: "Waiting for approval", posted: "Posted" },
  stages: [
    {
      name: "Story",
      gated: true,
      videos: [{ title: "The spare key", series: "Rent Day", state: "working" }],
    },
    {
      name: "Voice",
      gated: false,
      videos: [{ title: "Last bus out", series: "Wrong Stop", state: "working" }],
    },
    {
      name: "Film",
      gated: true,
      videos: [{ title: "The group chat", series: "Night Shift", state: "waiting" }],
    },
    {
      name: "Check",
      gated: false,
      videos: [{ title: "Who pays the bill", series: "Tough Call", state: "working" }],
    },
    {
      name: "Post",
      gated: false,
      videos: [
        { title: "The laundromat at 2 a.m.", series: "Wrong Stop", state: "posted" },
        { title: "Half the deposit", series: "Rent Day", state: "posted" },
      ],
    },
  ],
  review: {
    note: "The style frames and the cast sheet are ready. The film goes on once you approve them.",
    cost: "Within this film’s spending cap",
    approve: "Approve the style",
    changes: "Send a note",
  },
  films: {
    stylePicker: {
      src: "/images/projects/faceless-studio-style-picker.webp",
      width: 1600,
      height: 1341,
      alt: "The studio’s Choose a film style dialog: a search field, category filters such as Painting and Illustration, Cartoons and Film and Tape, and rows of style posters like 16-bit Pixel RPG, 1920s Silent Film and Sci-fi Hologram HUD.",
      caption:
        "The style picker a new series starts from, a screenshot of the studio. Each poster is a style the agent can direct a film in; the series’ first film stops so a person can approve the style before the rest is made.",
    },
    session: {
      title: "Film agent session",
      kinds: { builtIn: "Built-in", studio: "Studio" },
      refused: "Refused",
      styleStop: "Style stop: a person approves the look, and the same session resumes",
      caption:
        "An abridged log of the real session that made the Wrong Stop film. Bash, Write and the other built-in tools run inside an operating-system sandbox fenced to the film’s folders; the studio tools take the agent’s renders and answers, check them, and say what to fix when one is wrong.",
      before: [
        {
          tool: "Bash",
          kind: "builtIn",
          input: "ls -la && cat BRIEF.md",
          reply: "The script with its picture notes, the narration’s word timings and the cast",
        },
        { tool: "Write", kind: "builtIn", input: "TREATMENT.md", reply: "File created" },
        {
          tool: "report_progress",
          kind: "studio",
          input: "treatment: a loop that closes on the same frame",
          reply: "Noted.",
        },
        { tool: "Write", kind: "builtIn", input: "kit/cast.js", reply: "File created" },
        {
          tool: "render",
          kind: "studio",
          input: "still 0 --q mode=cast --size 2400x2000",
          reply: "Exit 0. Files written: work/cast_0.jpg",
        },
        {
          tool: "style_ready",
          kind: "studio",
          input: "impasto, five style frames, the cast sheet, a pose sheet per person",
          reply: "Stop now and end your turn.",
        },
      ],
      after: [
        {
          tool: "render",
          kind: "studio",
          input: "readcheck --size 1080x1920",
          reply: "OK rule4 at 10.24s, 11 chars, need 2.23s, got 4.68s: “their shoes.”",
        },
        {
          tool: "report_progress",
          kind: "studio",
          input: "check, with check/contact-sheet.jpg",
          reply: "check/contact-sheet.jpg must be a .png file.",
          isRefused: true,
        },
        {
          tool: "film_ready",
          kind: "studio",
          input: "the video and captions.json",
          reply: "Received. Finish the last step of BRIEF.md, then end your turn.",
        },
      ],
    },
    stillsCaption:
      "Opening frames of three finished films, one per series, each drawn in the style its series picked.",
    sheetsCaption:
      "The cast sheet the agent drew for each series’ first film and kept in its kit: every character from the front, three-quarter and profile, with their expressions. Open a sheet to see it full size.",
    series: [
      {
        name: "Wrong Stop",
        style: "Palette knife",
        still: {
          src: "/images/projects/faceless-studio-wrong-stop.webp",
          width: 540,
          height: 960,
          alt: "A painted frame: a young man folds a towel in a laundromat at 2:47 a.m., the dryers glowing behind him.",
        },
        sheet: {
          src: "/images/projects/faceless-studio-wrong-stop-cast.webp",
          width: 1200,
          height: 1000,
          alt: "The Wrong Stop cast sheet: you, the attendant, grandmother and the passenger, each from the front, three-quarter and profile and in a pose, with three expressions.",
        },
      },
      {
        name: "Tough Call",
        style: "Mid-century cartoon",
        still: {
          src: "/images/projects/faceless-studio-tough-call.webp",
          width: 540,
          height: 960,
          alt: "A cartoon frame: Jess, a red-haired friend, holds a coffee across a café table from you.",
        },
        sheet: {
          src: "/images/projects/faceless-studio-tough-call-cast.webp",
          width: 1200,
          height: 1500,
          alt: "The Tough Call cast sheet: you, Jess, Mark, Mom, Tyler and Ruth, each from the front, three-quarter, profile and back and in a signature pose, with a colour palette and three expressions.",
        },
      },
      {
        name: "Rent Day",
        style: "Pen and wash",
        still: {
          src: "/images/projects/faceless-studio-rent-day.webp",
          width: 540,
          height: 960,
          alt: "A pen-and-wash frame: a tow-away zone sign taped to a pole outside an apartment lot at 2:04 a.m.",
        },
        sheet: {
          src: "/images/projects/faceless-studio-rent-day-cast.webp",
          width: 1200,
          height: 1500,
          alt: "The Rent Day cast sheet: you, Mr. Henderson the landlord, Dana, Uncle Ray and Mr. Pruitt, each from three angles with a close-up and two expressions.",
        },
      },
    ],
  },
} as const;

export const preschoolLearning = {
  summary:
    "An admin console’s students list: each child with their username, team, when they joined and when they last signed in, under a finished import of a class list that added most rows and returned two with the reason each could not be added.",
  windowTitle: "Admin console",
  page: "Students",
  actions: { importList: "Import", create: "Create" },
  search: "Search by name, username or parent email",
  columns: {
    name: "Name",
    username: "Username",
    team: "Team",
    joined: "Joined",
    lastSignIn: "Last sign-in",
  },
  students: [
    {
      name: "Mia Tran",
      initials: "MT",
      username: "mia.t",
      team: "Sunflower Class",
      joined: "4 Sep 2023",
      lastSignIn: "18 Sep 2023",
    },
    {
      name: "Leo Park",
      initials: "LP",
      username: "leo_p",
      team: "Sunflower Class",
      joined: "4 Sep 2023",
      lastSignIn: "Never",
    },
    {
      name: "Ava Nguyen",
      initials: "AN",
      username: "ava.n",
      team: "Maple Room",
      joined: "21 Aug 2023",
      lastSignIn: "17 Sep 2023",
    },
    {
      name: "Noah Silva",
      initials: "NS",
      username: "noahs",
      team: "Maple Room",
      joined: "12 Jul 2023",
      lastSignIn: "15 Sep 2023",
    },
  ],
  import: {
    title: "Class list imported",
    added: "18 students added. 2 rows were not:",
    failures: [
      { row: "Row 7", reason: "No parent account has this email." },
      { row: "Row 12", reason: "No team is called Lotus Room." },
    ],
    fix: "Download the rows to fix",
  },
} as const;

export const compensationPlanning = {
  summary:
    "A recruiting team’s offer tracker: open offers with each candidate’s title, level, salary, equity and a six-step status bar, an offer priced above its range, and the offer waiting on the person looking grouped at the top under Action required.",
  windowTitle: "Offers",
  page: "Offer tracker",
  tabs: ["Open", "Closed", "All", "Archived"],
  activeTab: "Open",
  priceJob: "Price a job",
  actionRequired: "Action required",
  aboveRange: "Above range",
  onTarget: "On-target earnings",
  columns: {
    candidate: "Candidate",
    level: "Level",
    salary: "Salary",
    equity: "Equity",
    status: "Status",
  },
  steps: 6,
  offers: [
    {
      candidate: "Candidate A",
      title: "Senior Software Engineer",
      level: "Level 4",
      salary: "$165,000",
      isAboveRange: true,
      isOnTarget: false,
      equity: "12,000 shares",
      status: "Waiting for your approval",
      step: 2,
      tone: "waiting",
      isActionRequired: true,
    },
    {
      candidate: "Candidate B",
      title: "Account Executive",
      level: "Level 3",
      salary: "$140,000",
      isAboveRange: false,
      isOnTarget: true,
      equity: "4,000 shares",
      status: "Approved",
      step: 3,
      tone: "moving",
      isActionRequired: false,
    },
    {
      candidate: "Candidate C",
      title: "Product Designer",
      level: "Level 3",
      salary: "$128,000",
      isAboveRange: false,
      isOnTarget: false,
      equity: "6,500 shares",
      status: "Sent to candidate",
      step: 4,
      tone: "moving",
      isActionRequired: false,
    },
    {
      candidate: "Candidate D",
      title: "Data Analyst",
      level: "Level 2",
      salary: "$98,000",
      isAboveRange: false,
      isOnTarget: false,
      equity: "2,000 shares",
      status: "Denied",
      step: 2,
      tone: "denied",
      isActionRequired: false,
    },
    {
      candidate: "Candidate E",
      title: "Engineering Manager",
      level: "Level 5",
      salary: "$190,000",
      isAboveRange: false,
      isOnTarget: false,
      equity: "20,000 shares",
      status: "Draft",
      step: 1,
      tone: "moving",
      isActionRequired: false,
    },
  ],
} as const;

export const claudeSounds = {
  summary:
    "The Claude Sounds window: voice clips, each set to play when Claude finishes or needs input, with its own volume and an on switch, under a master volume meter and buttons to mute everything or add a clip from a link.",
  appName: "Claude Sounds",
  muteAll: "Mute all sounds",
  volume: 0.7,
  addFromUrl: "Add from URL",
  settings: "Settings",
  filters: [
    { label: "All", current: true },
    { label: "Recently played", current: false },
    { label: "Finished", current: false },
    { label: "Needs input", current: false },
    { label: "Off", current: false },
    { label: "Several voices", current: false },
  ],
  events: ["Finished", "Needs input"],
  clips: [
    { name: "meme sobek pirate poop deck", plays: "Finished" },
    { name: "meme hel taunt directed freya", plays: "Needs input" },
    { name: "meme sobek kaiju taunt 4", plays: "Finished" },
    { name: "meme tyr other g h", plays: "Needs input" },
  ],
  footer: "Drop audio files anywhere in this window to add them",
} as const;

export const videoPlayer = {
  summary:
    "A web component playing a vehicle’s camera video beside its position on a map, with tabs for live, replay and history and a timeline of the trip.",
  vehicle: "Truck 3",
  modes: [
    { label: "Live", current: false },
    { label: "Replay", current: true },
    { label: "History", current: false },
  ],
  time: "08:42:17",
  start: "08:30",
  end: "09:00",
} as const;
