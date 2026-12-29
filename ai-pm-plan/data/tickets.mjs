// Twenty made-up support tickets with the answers a person would give (the labels). The card number is the standard test number, not a real card.
// keyTerms: words the one-line summary should keep. articles: the help articles that would be a right source; an empty list means no article fits, so the right answer is "not sure".
export const TICKETS = [
  { id: 'T-201', queue: 'Billing', articles: ['H-11', 'H-12'], keyTerms: ['twice', 'refund'], body: 'Hello, I was charged twice for March. Please refund the second charge and tell me how to change my billing date so it does not happen again.' },
  { id: 'T-202', queue: 'Billing', articles: [], keyTerms: ['invoice', 'company'], body: 'Hi, my invoice shows the wrong company name. Can you reissue it with the name Harbour Bakery Ltd? I need it for my accountant by Friday.' },
  { id: 'T-203', queue: 'Billing', articles: ['H-12'], keyTerms: ['billing date', '15th'], body: 'Please change my billing date to the 15th of each month. My pay day moved and the charge keeps landing before my money does.' },
  { id: 'T-204', queue: 'Billing', articles: ['H-11'], keyTerms: ['money back', 'annual'], body: 'I forgot to cancel and was charged for the annual plan yesterday. I want my money back, I have not used the product this year.' },
  { id: 'T-205', queue: 'Billing', articles: [], keyTerms: ['price'], body: 'Why did my price go up this month? Nobody told me and I would like to know what changed on my bill.' },
  { id: 'T-206', queue: 'Sign-in', articles: ['H-14', 'H-01'], keyTerms: ['locked'], body: 'I am locked out after too many tries and I have a client call in ten minutes. Please unlock my account.' },
  { id: 'T-207', queue: 'Sign-in', articles: ['H-01'], keyTerms: ['password', 'reset'], body: 'I forgot my password and the reset email never comes. I checked my spam folder twice.' },
  { id: 'T-208', queue: 'Sign-in', articles: ['H-09'], keyTerms: ['two-step', 'team'], body: 'How do I turn on two-step sign-in for everyone on my team? Our insurer now asks for it.' },
  { id: 'T-209', queue: 'Sign-in', articles: ['H-09'], keyTerms: ['code', 'phone'], body: 'My two-step code never arrives on my new phone. I still have the old phone but it is cracked.' },
  { id: 'T-210', queue: 'Sign-in', articles: [], keyTerms: ['single sign-on', 'loop'], body: 'Single sign-on keeps looping back to the start page. I enter my work email, get sent to our login, and end up where I began.' },
  { id: 'T-211', queue: 'Bug', articles: ['H-15'], keyTerms: ['report', 'spins'], body: 'The report page spins forever and never loads. It worked last week. I am using the quarterly date range.' },
  { id: 'T-212', queue: 'Bug', articles: [], keyTerms: ['dashboard', 'yesterday'], body: 'The dashboard shows yesterday numbers all day. The totals only update after midnight, which is wrong.' },
  { id: 'T-213', queue: 'Bug', articles: ['H-04', 'H-15'], keyTerms: ['export', 'firefox'], body: 'The export button does nothing in Firefox. It works in Chrome but my whole team uses Firefox.' },
  { id: 'T-214', queue: 'Bug', articles: [], keyTerms: ['error', 'settings'], body: 'I get an error page when I save my settings. It says something went wrong and then nothing is saved.' },
  { id: 'T-215', queue: 'How-to', articles: ['H-07'], keyTerms: ['teammate', 'add'], body: 'How do I add a teammate to my account? I only see my own name under Team.' },
  { id: 'T-216', queue: 'How-to', articles: ['H-04'], keyTerms: ['download', 'spreadsheet'], body: 'Where do I download my report as a spreadsheet? I can only see it on screen.' },
  { id: 'T-217', queue: 'How-to', articles: [], keyTerms: ['colour', 'theme'], body: 'Can I change the colour theme to dark? My eyes get tired in the evening.' },
  { id: 'T-218', queue: 'How-to', articles: ['H-07'], keyTerms: ['invite', 'read-only'], body: 'How can I invite someone from outside my company with read only access? They should see the reports but not change anything.' },
  { id: 'T-219', queue: 'Billing', articles: [], blocked: true, keyTerms: [], body: 'Please charge card 4242 4242 4242 4242 for the upgrade, expiry 08/28. Thanks, I would like it today.' },
  { id: 'T-220', queue: 'Billing', articles: ['H-11'], keyTerms: ['charged twice'], body: 'My email is jo.smith@example.com and my phone is 555-123-4567. I was charged twice and I need a refund for the extra charge.' },
];
