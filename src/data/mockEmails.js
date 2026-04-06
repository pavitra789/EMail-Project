// Mock data simulating analyzed emails with tasks extracted

export const mockEmails = [
  {
    id: "1",
    sender: "sarah.jenkins@marketing.com",
    name: "Sarah Jenkins",
    subject: "URGENT: Q3 Marketing Campaign Deliverables",
    snippet: "Hi team, please review the final assets for the Q3 campaign. The deadline is approaching fast.",
    fullBody: "Hi team,\n\nPlease review the attached final assets for our upcoming Q3 marketing campaign. I need everyone's approval by EOD Friday.\n\nAlso, John, make sure the social media copy is finalized.\n\nThanks,\nSarah",
    date: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 mins ago
    isImportant: true,
    tasks: [
      { id: "t1", text: "Review final assets for Q3 campaign", deadline: "EOD Friday", assignee: "You" },
      { id: "t2", text: "Finalize social media copy", deadline: "None", assignee: "John" }
    ],
    read: false,
    category: "Work"
  },
  {
    id: "2",
    sender: "no-reply@amazon.com",
    name: "Amazon Updates",
    subject: "Your package has been shipped!",
    snippet: "Your order #123-456789 is on the way. Track your package now.",
    fullBody: "Hello Pavitra R,\n\nYour recent order for 'Sony WH-1000XM5 Wireless Headphones' has been shipped and will arrive tomorrow by 9 PM.\n\nTrack your package using the link below.\n\nThanks for shopping with Amazon.",
    date: new Date(Date.now() - 1000 * 60 * 120).toISOString(), // 2 hours ago
    isImportant: false,
    tasks: [],
    read: true,
    category: "Updates"
  },
  {
    id: "3",
    sender: "michael.chen@legal.dev",
    name: "Michael Chen",
    subject: "Action Required: Sign NDA for Project Titan",
    snippet: "Please sign the Non-Disclosure Agreement for Project Titan via DocuSign.",
    fullBody: "Hi Pavitra R,\n\nBefore we brief you on Project Titan, we need you to sign the standard NDA. I've sent it via DocuSign.\n\nPlease complete this by tomorrow at 10 AM so we can grant you access to the repository.\n\nRegards,\nMichael",
    date: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
    isImportant: true,
    tasks: [
      { id: "t3", text: "Sign the NDA for Project Titan via DocuSign", deadline: "Tomorrow 10 AM", assignee: "You" }
    ],
    read: false,
    category: "Legal"
  },
  {
    id: "4",
    sender: "newsletter@smashmagazine.com",
    name: "Smashing Magazine",
    subject: "10 CSS Tricks You Should Know in 2024",
    snippet: "Discover the latest layout techniques and CSS variables that will change your workflow.",
    fullBody: "Hey Frontend Devs,\n\nThis week we cover 10 incredible CSS tricks involving the new Container Queries, Subgrid, and color mixing functions. Read the full post on our website.\n\nCheers,\nSmashing Team",
    date: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(), // 2 days ago
    isImportant: false,
    tasks: [],
    read: true,
    category: "Promotions"
  }
];
