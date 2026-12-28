/* =========================================================================
   ENPA — EDITABLE CONTENT
   -------------------------------------------------------------------------
   Everything a teacher/student might want to change lives in this one file.
   Edit the strings, numbers, tables, matching pairs and quiz questions here;
   no HTML or JavaScript changes are needed.

   Source material: devnotes/Q_N_A_INOVASI.docx, devnotes/DRAF_ENPA.pptx,
   devnotes/devnotes.md and the Construct 3 event sheet from enpa_project.
   ========================================================================= */
window.ENPA_CONTENT = {
  title: {
    short: "eNPA",
    full: "NON-PROFIT ORGANIZATION ACCOUNT",
    tagline: "Educational Non-Profit Accounting App",
    authors: ["MUHAMMAD ZAKI BIN AB. MULUK", "ZARIYAH BINTI ABDULLAH"]
  },

  intro: {
    kicker: "DO YOU KNOW ABOUT",
    heading: "NON-PROFIT ACCOUNT?",
    // Each paragraph is typed out one after another on the Introduction screen.
    paragraphs: [
      "A Non-Profit Organization Account refers to the accounting system used by organizations that operate to provide services and benefits to the public or their members rather than to earn profit. These organizations include charities, clubs, religious institutions, educational societies, and non-governmental organizations (NGOs).",
      "The main purpose of this accounting system is to record financial transactions accurately, ensure transparency and accountability, and show how funds such as donations, grants, sponsorships, and membership fees are utilized. Unlike business organizations, non-profit organizations do not distribute profits to owners or shareholders. Instead, any surplus earned is reinvested into the organization to support its activities and objectives.",
      "Non-profit organizations usually prepare several financial statements, including the Receipts and Payments Account, Income and Expenditure Account, and Balance Sheet or Statement of Financial Position. The Receipts and Payments Account records all cash received and paid during a specific period, while the Income and Expenditure Account determines whether the organization has a surplus or deficit. The Balance Sheet shows the organization's assets, liabilities, and accumulated funds.",
      "Proper accounting practices are important for non-profit organizations to maintain public trust, ensure responsible management of funds, and support effective decision-making for future programs and activities."
    ]
  },

  menu: {
    heading: "Select your option",
    subtitle: "Choose a module to begin learning",
    options: [
      { key: "ebook",    letter: "A", icon: "📖", name: "eBook",    caption: "Theory & worked accounts" },
      { key: "game",     letter: "B", icon: "🎮", name: "Game",     caption: "Mix & Match activity" },
      { key: "quiz",     letter: "C", icon: "❓", name: "Quiz",     caption: "Test your understanding" },
      { key: "exercise", letter: "D", icon: "✏️", name: "Exercise", caption: "Chess Club practice case" }
    ]
  },

  ebook: {
    heading: "eBook",
    subheading: "A Non-Profit Organization Account",
    topics: [
      { n: 1, title: "Receipts & Payments Account", text: "Records all cash received and paid during a specific period. It is a summary of the cash book and includes both capital and revenue items." },
      { n: 2, title: "Subscriptions Account", text: "A ledger account used to calculate subscription income for the current year, adjusting for opening/closing accrued and prepaid subscriptions." },
      { n: 3, title: "Trading Account", text: "Prepared for clubs with trading activities (e.g. sales of drinks). Shows cost of sales and gross profit from sales of goods." },
      { n: 4, title: "Income & Expenditure Account", text: "The NPO equivalent of a Profit & Loss Account. Matches revenue income against expenses to determine Surplus or Deficit." },
      { n: 5, title: "Statement of Financial Position", text: "Shows non-current and current assets, liabilities and the Accumulated Fund (the NPO equivalent of capital) at a point in time." }
    ],
    caseTitle: "Worked Example · Chess Club (year ended 31 August 2024)",
    // Tables are editable rows of [label, amount]; group each side with a title.
    worked: [
      {
        title: "(a) Subscription Account",
        leftTitle: "Debit", rightTitle: "Credit",
        left: [["1/9/2023 Balance b/d", "350"], ["31/8/2024 Income & Expenditure", "12,120"], ["Balance c/d", "600"], ["Total", "13,070"]],
        right: [["1/9/2023 Balance b/d", "480"], ["31/8/2024 Bank", "11,800"], ["Balance c/d", "790"], ["Total", "13,070"]]
      },
      {
        title: "(b) Trading Account",
        leftTitle: "Cost of sales", rightTitle: "Sales & profit",
        left: [["Opening stock", "1,890"], ["Purchase", "2,198"], ["", "4,088"], ["(-) Closing stock", "(2,560)"], ["Cost of sales", "1,528"]],
        right: [["Sales", "3,490"], ["Profit", "1,962"], ["Total", "3,490"]]
      },
      {
        title: "(c) Income & Expenditure Account",
        leftTitle: "Expenses", rightTitle: "Income",
        left: [["Club worker salary", "1,300"], ["Utility", "380"], ["Maintenance expense", "1,460"], ["Lockers rent", "1,145"], ["Rental - hall", "2,000"], ["Trophies and prizes", "860"], ["Surplus", "9,917"], ["Total", "15,917"]],
        right: [["Subscriptions", "12,120"], ["Tournament fees", "690"], ["Profit - drinks", "1,962"], ["Total", "15,917"]]
      },
      {
        title: "(d) Statement of Financial Position",
        leftTitle: "Assets", rightTitle: "Equity & Liabilities",
        left: [["Non-current assets", ""], ["Sport equipment", "34,500"], ["Current assets", ""], ["Closing stock", "2,560"], ["Cash", "9,782"], ["Accrued lockers rent", "145"], ["Accrued subscription", "790"], ["Total current assets", "13,277"], ["Total assets", "47,777"]],
        right: [["Owner's equity", ""], ["Accumulated fund", "34,960"], ["(+) Surplus", "9,917"], ["Entrance subscription", "2,300"], ["Total equity", "47,177"], ["Current liabilities", ""], ["Prepaid subscriptions", "600"], ["Total equity & liabilities", "47,777"]]
      }
    ]
  },

  question: {
    heading: "Question",
    intro: "Following is the Receipt and Payment Account of Chess Club for the year ended 31 August 2024.",
    receiptPayment: {
      leftTitle: "Receipts (RM)", rightTitle: "Payments (RM)",
      left: [["Balance b/d", "3,200"], ["Tournament fees", "690"], ["Entrance subscriptions", "2,300"], ["Subscriptions", "11,800"], ["Sales - drinks", "3,490"], ["Total", "22,480"], ["Balance b/d", "9,782"]],
      right: [["Club's worker salary", "1,300"], ["Utility", "380"], ["Sports equipment", "4,500"], ["Maintenance expenses", "1,460"], ["Lockers rent", "1,000"], ["Rental - Hall", "2,000"], ["Trophies and prizes", "860"], ["Purchases - drinks", "2,198"], ["Balance c/d", "9,782"], ["Total", "22,480"]]
    },
    additionalHeading: "Additional information — balances of assets and liabilities",
    additional: [
      ["Sports equipment", "30,000", "?"],
      ["Stock - Drinks", "1,890", "2,560"],
      ["Accrued lockers rent", "-", "145"],
      ["Accrued subscriptions", "350", "790"],
      ["Prepaid subscriptions", "480", "600"]
    ],
    note: "Entrance subscriptions are assumed as capital receipt.",
    required: [
      "(a) Subscriptions Account",
      "(b) Trading Account for the year ended 31 August 2024",
      "(c) Income and Expenditure Account for the year ended 31 August 2024",
      "(d) Statement of Financial Position as at 31 August 2024"
    ]
  },

  game: {
    heading: "Game",
    subheading: "Mix & Match",
    instruction: "Drag a term onto its matching value — or tap a term, then tap its value. Press Check Answer when all pairs are placed.",
    // Each object: { id, text } — one list for terms, one for values.
    // The correct answer is the matching `id` in both lists. Easy to edit!
    terms: [
      { id: "a", text: "Subscriptions income" },
      { id: "b", text: "Profit from drinks" },
      { id: "c", text: "Total income (I&E)" },
      { id: "d", text: "Surplus" },
      { id: "e", text: "Closing stock" },
      { id: "f", text: "Sport equipment" }
    ],
    values: [
      { id: "c", text: "15,917" },
      { id: "e", text: "2,560" },
      { id: "a", text: "12,120" },
      { id: "f", text: "34,500" },
      { id: "b", text: "1,962" },
      { id: "d", text: "9,917" }
    ]
  },

  quiz: {
    heading: "Quiz",
    subheading: "Test your understanding",
    // Add, remove or edit questions freely. `answer` is the index of `options`.
    questions: [
      {
        q: "Which account records all cash received and paid during a period?",
        options: ["Income & Expenditure Account", "Receipts and Payments Account", "Trading Account", "Statement of Financial Position"],
        answer: 1,
        explain: "The Receipts and Payments Account is a summary of the cash book for the period."
      },
      {
        q: "In a Non-Profit Organization, any surplus earned is usually…",
        options: ["Distributed to shareholders", "Paid as dividends", "Reinvested into the organization's activities", "Carried to a profit & loss account"],
        answer: 2,
        explain: "NPOs do not distribute profits; surplus is reinvested to support their objectives."
      },
      {
        q: "What is the NPO equivalent of Capital / Owner's Equity?",
        options: ["Accumulated Fund", "Cost of Sales", "Prepaid Subscriptions", "Surplus"],
        answer: 0,
        explain: "The Accumulated Fund represents the members' contribution plus accumulated surpluses."
      },
      {
        q: "Which financial statement determines the Surplus or Deficit of a club?",
        options: ["Receipts and Payments Account", "Subscriptions Account", "Income & Expenditure Account", "Cash Book"],
        answer: 2,
        explain: "The Income & Expenditure Account matches revenue income with expenses for the year."
      },
      {
        q: "Opening stock RM 1,890 + Purchases RM 2,198 − Closing stock RM 2,560 gives…",
        options: ["Cost of sales RM 1,528", "Gross profit RM 1,962", "Sales RM 3,490", "Surplus RM 9,917"],
        answer: 0,
        explain: "1,890 + 2,198 − 2,560 = 1,528 (Cost of sales); Sales 3,490 − 1,528 = Profit 1,962."
      }
    ]
  },

  exercise: {
    heading: "Exercise",
    subheading: "Chess Club · Year ended 31 August 2024",
    // Answer blocks are shown when "Show Answer" is pressed.
    // Figures are reproduced from the project's Q_N_A_INOVASI.docx source.
    answers: [
      { key: "a", title: "(a) Subscription Account", table: "subscription" },
      { key: "b", title: "(b) Trading Account", table: "trading" },
      { key: "c", title: "(c) Income & Expenditure Account", table: "ie" },
      { key: "d", title: "(d) Statement of Financial Position", table: "sfp" }
    ]
  },

  end: {
    heading: "THANK YOU",
    subheading: "NON-PROFIT ORGANIZATION ACCOUNT"
  }
};
