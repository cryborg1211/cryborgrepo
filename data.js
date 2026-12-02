// Course content. Edit this file when the roadmap changes (lesson names, criteria, weights).
// Note: changing the number or order of exercises shifts saved ticks; export a JSON backup first.
window.COURSE = {
  title: '5-week roadmap: data, Claude and dashboards',
  weeks: 5,
  passKpi: 75,
  moduleMin: 60,
  modules: [
    {
      id: 'M1', name: 'Drive and security', short: 'Drive and security', weight: 20, hours: 4, weeks: [1], min: 75,
      intro: 'Learn this first. One Google account is shared by Drive, Gmail, Calendar and the Claude connector, so lock the account first, then set up folders, then secure each file, and finally Docs and Sheets basics.',
      tips: [
        'Turn on 2-Step Verification during the lesson, not later at home.',
        'My Drive is for personal drafts; work data goes in the Shared drive.',
        'Restricted files (guests, contracts, payroll) are never set to “Anyone with the link”.'
      ],
      exercises: [
        'Account security: open Manage your Google Account from your Gmail picture, turn on 2-Step Verification, remove unknown devices and apps; in Claude Pro turn off the setting that lets your data improve the model',
        'Folders: My Drive vs Shared drive; build the 7 folders 00 to 99; name files DATE_Source_Content_vN',
        'Per-file access: classify Public, Internal, Restricted; share as “Restricted” with the right role, block downloads; review access on 10 files',
        'Docs and Sheets: restore an old version from Version history; give feedback with Suggesting and Comment; accept or reject suggestions',
        'Use it for real at least 3 days: new files saved in the right folder with the right name'
      ],
      criteria: [
        'Account has 2-Step Verification and no unknown apps with Drive access',
        'Standard folders in place, 90%+ of new files correctly named',
        'No Restricted file set to “Anyone with the link”; outsiders only have Viewer access',
        'Can restore an old version of a file; gives feedback with Suggesting and reviews suggestions correctly'
      ],
      timed: { text: 'Find 3 specific files and change 1 file from “Anyone with the link” to “Restricted”', minutes: 5 }
    },
    {
      id: 'M2', name: 'Mail, Calendar, Trello', short: 'Mail, Calendar, Trello', weight: 5, hours: 3, weeks: [1], min: 60,
      intro: 'Learn after Drive because sending files by mail reuses the file access rules from M1. Trello comes last because mail you Cc to Trello becomes cards you drag onto the board. Gmail labels and filters are handled by HR.',
      tips: [
        'Send files as Drive links instead of attachments, and set the right access before sending.',
        'Mail asking you to log in to an extranet or confirm a payment: do not click the link, go there yourself using the saved address.',
        'Save your Trello Inbox address in Gmail contacts as “Trello Inbox” so Cc is quick.'
      ],
      exercises: [
        'Gmail basics: send, reply, forward, Cc and Bcc; send a file as a Drive link with the right access',
        'Search, Archive and Trash: search by sender; archive finished mail; recover mail from Trash',
        'Spot fake mail and dangerous links: check the real sender; read the domain before the first /; spot look-alike letters, odd endings, short links; unknown files, QR codes, pages asking for access; Report phishing',
        'Calendar: answer an invite (Yes, Maybe, No), join Google Meet; create your own event with Meet, invite a partner, 15-minute notification',
        'Trello: open the board, add cards, set members and dates, drag cards; Cc mail into the Trello Inbox and drag it to the board; view Planner'
      ],
      criteria: [
        'Sends 3 files as Drive links with the right access',
        'Correctly judges 5/5 sample mails and 5/5 sample links as real or fake',
        'Answers 1 invite correctly and creates 1 Meet event with a notification',
        '90%+ of Trello cards have a date and an owner; at least one card came from mail Cc’d to Trello'
      ],
      timed: { text: 'Cc 3 mails into Trello, drag them to the board and set dates; answer 1 meeting invite', minutes: 10 }
    },
    {
      id: 'M3', name: 'Claude basics on the desktop app', short: 'Claude basics', weight: 15, hours: 5, weeks: [2], min: 60,
      intro: 'Claude searches fast, you check. Use the Claude desktop app: turn on the right features, write 5-part prompts, ask Claude to critique, and open every source link yourself before using a figure or a law.',
      tips: [
        'Mark each piece of information: Verified, Not checked, Not found. Drop anything Not found.',
        'Important legal questions go in the “ask the lawyer” column.',
        'Never paste Restricted data (guests, contracts, payroll) into Claude.'
      ],
      exercises: [
        'Open the desktop app: start a new chat, attach a file, find old chats',
        'Turn features on and off: web search, connectors, memory; turn off model training in Settings',
        'Write a 5-part prompt (role, context, task, output format, limits); compare with a one-line prompt',
        'Ask Claude to critique: weak points, missing data, what would change the answer',
        'Ask for sources: every figure and law has a link; open and check at least 10 items',
        'Market research: competitor table for the same segment with source links, saved in 05_Research',
        'Legal list: document name, in force or not, link to the original text, saved in Legal_list'
      ],
      criteria: [
        'Every figure and law has a source that opens',
        '90%+ of items verified',
        'Clearly separates Fact, Inference and Unclear',
        'Conclusions lead to actions (price, promotion, questions for the lawyer)'
      ],
      timed: { text: 'New legal question: list of documents with original links, at most 1 item wrong', minutes: 20 }
    },
    {
      id: 'M4', name: 'Mastering Claude: Projects, skills, agents, Code, Research', short: 'Mastering Claude', weight: 10, hours: 7, weeks: [2, 3], min: 60,
      intro: 'Give Claude work so results are stable, repeatable and safe. Projects keep instructions and files, skills package repeat jobs, connectors let Claude do multi-step tasks, the Code tab handles hard file work, and Research digs deep for figures and data. Some features may not be on every plan: check on the account.',
      tips: [
        'No Restricted data in a Project, skill or connector.',
        'Anything Claude does outside (sending mail, changing data) needs a person to approve first.',
        'In the Code tab: work on a copy of the folder, read the plan first, click Allow only when you understand the step.'
      ],
      exercises: [
        'Projects: one Project with instructions and reference files; a library of 10 hotel prompts saved in 00_Rules',
        'Skills: turn a repeat job (weekly rate report) into a skill; run it 3 times',
        'Basic agent without code: give Claude a multi-step task through connectors, with a point where you approve',
        'Code tab for hard tasks: choose a work folder (a copy), read the plan, Allow or Deny each step; merge or clean several files',
        'Research: deep research on one market question; check 5 figures against the original sources',
        'Find figures and niche data: ask for official data, small sources and tables; record each source in the source log',
        'Insight: Claude reads sample_prices.xlsx and writes 3 insights; you check each number',
        'Safety skill: paste a link (do not click) or a mail; Claude points out signs of phishing or data theft, gives a verdict (Safe, Suspicious, Dangerous) and what to do'
      ],
      criteria: [
        'Project has instructions and reference files, no Restricted data',
        'Skill gives the same format 3/3 times',
        'A person approves before every outside action; Code tab work done on a copy',
        'Insights and research figures match the source 5/5'
      ],
      timed: { text: 'Group 20 guest reviews into 5 themes, usable result', minutes: 15 }
    },
    {
      id: 'M5', name: 'Collecting and cleaning data, no code', short: 'Collecting data', weight: 15, hours: 6, weeks: [3, 4], min: 60,
      intro: 'A source must pass 3 checks: allowed, trustworthy, stable. Booking.com, Agoda, Traveloka, Tripadvisor and Google usually forbid automated collection: use official exports or look and type by hand.',
      tips: [
        'Order of preference: official export, then Sheets formulas, then Claude collects for you.',
        'Keep raw data as it is; only change the clean copy and log every step.'
      ],
      exercises: [
        'Pick 3–4 datasets to collect and choose sources',
        'Build a data source log in Sheets in 00_Rules; run the 3 checks on each source and record them',
        'Official export from the extranet or PMS, or a Sheets template for manual entry',
        'IMPORTHTML, IMPORTXML, IMPORTDATA formulas for allowed pages',
        'Claude collects with a skill or agent from M4; compare 5 rows with the original page',
        'Save raw in 01, clean into 02, keep a cleaning log',
        'Check quality with formulas; collect no personal data'
      ],
      criteria: [
        'Sources pass the 3 checks and the checks are recorded',
        'Raw and clean kept apart',
        'Every row traces to a source and a time',
        'Blank cells under 5%, no duplicate rows'
      ],
      timed: { text: 'Rerun the process and update new data from raw to clean', minutes: 20 }
    },
    {
      id: 'M6', name: 'Dashboard for the Board of Directors', short: 'Dashboard', weight: 25, hours: 6, weeks: [4, 5], min: 60,
      intro: 'Google Sheets is the master copy and where the dashboard is built. Claude and Excel only read it or get an export, never write back.',
      tips: [
        'Every chart must answer one decision question.',
        'A published CSV link can be seen by anyone with the link: only use it for Public data.'
      ],
      exercises: [
        'Sketch 5–7 metrics: Occupancy, ADR, RevPAR, price index, review score, revenue by channel',
        'Data model: operations table, competitor rates, reviews; keys are date and hotel name',
        'SUMIFS, XLOOKUP, QUERY formulas; cross-check 5 numbers',
        'Build a one-page dashboard in Sheets with color alerts',
        'Show source and last update date; share as view only',
        'Claude reviews the dashboard and writes 3 insights; you check the numbers',
        'Connect Claude, export to Excel, check the Excel numbers match Sheets'
      ],
      criteria: [
        'Numbers match the source (check 5 numbers, in Sheets and Excel)',
        'Every chart answers one decision question',
        'Source and update date shown',
        'Update and export in 10 minutes or less'
      ],
      timed: { text: 'Add one new metric to the dashboard and recheck the numbers', minutes: 20 }
    },
    {
      id: 'M7', name: 'Capstone: market and pricing report', short: 'Capstone', weight: 10, hours: 4, weeks: [5], min: 75,
      intro: 'Run the whole chain for one real question, for example: should we raise weekend prices next month?',
      tips: [
        'Every point in the recommendation has figures and a source link.',
        'The timed check tests the SOP: someone who never took the course can follow it.'
      ],
      exercises: [
        'Pick one real question',
        'Run the whole chain: brief, Claude research, legal and terms check, collect, clean, dashboard',
        'One-page recommendation, every point with figures and a source',
        'One-page SOP so someone else can update it weekly',
        'Present for 10 minutes to the decision maker'
      ],
      criteria: [
        'Full chain traces back from the conclusion to the sources',
        'Follows the recorded data and legal rules',
        'Someone else can follow the SOP',
        'Recommendation is backed by figures'
      ],
      timed: { text: 'Someone else updates the dashboard using the SOP, asking at most 2 questions', minutes: 30 }
    }
  ],
  compliance: [
    'Collecting from a source whose terms forbid it, or without checking the terms',
    'Leaving Restricted data on “Anyone with the link”, or giving it to Claude without permission',
    'Using a figure or law from Claude without checking the original source',
    'Letting Claude send mail, change master data or log in for you without an approval step'
  ]
};
