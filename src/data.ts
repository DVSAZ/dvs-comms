export interface Template {
  id: string
  category: string
  channel: 'SMS' | 'Email'
  trigger: string
  name: string
  subject: string
  message: string
  tokens: string[]
  notes: string
  status: 'Active' | 'Draft' | 'Archived'
}

export interface BusinessInfoItem {
  label: string
  value: string
  note: string
}

export interface PackageItem {
  label: string
  value: string
  note: string
}

export interface Flow {
  flowName: string
  step: number
  timing: string
  channel: string
  template: string
  goal: string
}

export interface TokenInfo {
  token: string
  meaning: string
  example: string
  notes: string
}

export interface AppData {
  businessInfo: BusinessInfoItem[]
  packages: PackageItem[]
  flows: Flow[]
  tokens: TokenInfo[]
  templates: Template[]
}

export const STORAGE_KEY = 'dvs-communications-hub-data-v2'

export const sampleTokenValues: Record<string, string> = {
  '{{first_name}}': 'Maria',
  '{{full_name}}': 'Maria Lopez',
  '{{address}}': '123 Main St, Peoria, AZ',
  '{{levels}}': '1-story',
  '{{service_type}}': 'Premium 1-2-3 See-It-Clean',
  '{{appt_date}}': 'April 8, 2026',
  '{{appt_time}}': '11:00 AM',
  '{{option_1}}': 'Tuesday at 11:00 AM',
  '{{option_2}}': 'Wednesday at 1:00 PM',
  '{{preferred_windows}}': 'Mornings this week',
  '{{eta_minutes}}': '25',
  '{{delay_minutes}}': '15',
  '{{issue_description}}': 'Dryer takes 2 cycles to dry',
  '{{photos}}': 'Attached',
  '{{question}}': 'How long does cleaning take?',
  '{{review_link}}': 'https://example.com/review',
  '{{payment_link}}': 'https://example.com/pay',
  '{{estimate_link}}': 'https://example.com/estimate',
  '{{unit_count}}': '12',
  '{{Customer_Name}}': 'Maria Lopez',
  '{{Referred_Customer}}': 'Daniel Ramirez',
  '{{Next_Service_Date}}': 'October 8, 2026',
  '{{Total_Rewards}}': '30',
}

export const defaultData: AppData = {
  businessInfo: [
    { label: 'Business Name', value: 'Dryer Vent Squad West Valley', note: '' },
    { label: 'Phone', value: '623-294-1826', note: '' },
    { label: 'Email', value: 'westvalley@dryerventsquad.com', note: '' },
    { label: 'Website', value: 'www.dryerventsquadaz.com', note: '' },
    { label: 'Hours', value: 'Mon\u2013Sat: 8AM\u20136PM', note: '' },
    { label: 'Primary CTA', value: 'Reply with your address and whether the home is 1-story or 2-story.', note: 'Use this to qualify new leads fast.' },
  ],
  packages: [
    { label: 'Safety Inspection', value: '$119 (1-story) / $139 (2-story)', note: 'Fee applies toward approved repairs.' },
    { label: 'Premium 1-2-3 See-It-Clean', value: '$179 (1-story) / $209 (2-story)', note: 'Camera inspection, lint screen and dryer cavity cleaning, full-path rotary brush clean, sealed HEPA vacuum, post-clean proof.' },
    { label: 'Ultimate Protection', value: '$299 (1-story) / $339 (2-story)', note: 'Everything in Premium plus DryerFlex upgrade, before-and-after documentation, and a 3-year parts and labor warranty.' },
    { label: 'Roof Access Fee', value: '$59', note: 'Applies when roof access is needed.' },
    { label: '90-Day Clog-Free Guarantee', value: 'On qualifying systems', note: 'Use only when the system qualifies.' },
  ],
  flows: [
    { flowName: 'Missed Call Recovery', step: 1, timing: 'Immediate', channel: 'SMS', template: 'Missed Call - Main Menu', goal: 'Catch missed callers fast.' },
    { flowName: 'Missed Call Recovery', step: 2, timing: 'Customer replies 1', channel: 'SMS', template: 'Reply 1 - Schedule Cleaning Intake', goal: 'Move toward booking.' },
    { flowName: 'Missed Call Recovery', step: 3, timing: 'Customer replies 2', channel: 'SMS', template: 'Reply 2 - Cleaning Questions', goal: 'Answer objections and convert.' },
    { flowName: 'Missed Call Recovery', step: 4, timing: 'Customer replies 3', channel: 'SMS', template: 'Reply 3 - Repair Intake', goal: 'Route to repair flow.' },
    { flowName: 'Website / Form Lead', step: 1, timing: 'Immediate', channel: 'SMS or Email', template: 'New Lead - Quick Response / Email - Pricing + Process', goal: 'Acknowledge and qualify.' },
    { flowName: 'Website / Form Lead', step: 2, timing: '2\u20134 hours no reply', channel: 'SMS', template: 'No Response Follow-Up 1', goal: 'Recover warm leads.' },
    { flowName: 'Website / Form Lead', step: 3, timing: '24 hours no reply', channel: 'SMS or Email', template: 'No Response Follow-Up 2 / Email - Follow-Up', goal: 'Second attempt.' },
    { flowName: 'Booked Appointment', step: 1, timing: 'At booking', channel: 'SMS + Email', template: 'Booked Confirmation - SMS / Booked Confirmation - Email', goal: 'Confirm details.' },
    { flowName: 'Booked Appointment', step: 2, timing: 'Day before', channel: 'SMS', template: 'Reminder - Tomorrow', goal: 'Reduce no-shows.' },
    { flowName: 'Booked Appointment', step: 3, timing: 'Day of', channel: 'SMS', template: 'On My Way', goal: 'Set arrival expectations.' },
    { flowName: 'Repair Estimate', step: 1, timing: 'Estimate sent', channel: 'SMS + Email', template: 'Estimate Ready - SMS / Estimate Ready - Email', goal: 'Prompt approval.' },
    { flowName: 'Post-Service', step: 1, timing: 'At completion', channel: 'SMS + Email', template: 'Service Completed - Thank You / Completion Report - Email', goal: 'Wrap service cleanly.' },
    { flowName: 'Post-Service', step: 2, timing: '1\u20133 days later', channel: 'SMS or Email', template: 'Review Request - SMS / Review Request - Email', goal: 'Collect reviews.' },
  ],
  tokens: [
    { token: '{{first_name}}', meaning: 'Customer first name', example: 'Maria', notes: '' },
    { token: '{{full_name}}', meaning: 'Customer full name', example: 'Maria Lopez', notes: '' },
    { token: '{{address}}', meaning: 'Service address', example: '123 Main St, Peoria, AZ', notes: '' },
    { token: '{{levels}}', meaning: 'Home type', example: '1-story', notes: 'Use 1-story or 2-story.' },
    { token: '{{service_type}}', meaning: 'Service booked or requested', example: 'Premium 1-2-3 See-It-Clean', notes: '' },
    { token: '{{appt_date}}', meaning: 'Appointment date', example: 'April 8, 2026', notes: '' },
    { token: '{{appt_time}}', meaning: 'Appointment time', example: '11:00 AM', notes: '' },
    { token: '{{option_1}}', meaning: 'Scheduling option 1', example: 'Tuesday at 11:00 AM', notes: '' },
    { token: '{{option_2}}', meaning: 'Scheduling option 2', example: 'Wednesday at 1:00 PM', notes: '' },
    { token: '{{eta_minutes}}', meaning: 'Arrival ETA', example: '25', notes: '' },
    { token: '{{delay_minutes}}', meaning: 'Delay amount', example: '15', notes: '' },
    { token: '{{issue_description}}', meaning: 'Problem summary', example: 'Dryer takes 2 cycles to dry', notes: '' },
    { token: '{{review_link}}', meaning: 'Google review URL', example: 'https://...', notes: 'Insert your actual review link.' },
    { token: '{{payment_link}}', meaning: 'Invoice/payment URL', example: 'https://...', notes: 'Insert your payment link.' },
    { token: '{{Customer_Name}}', meaning: 'Referring customer name', example: 'Maria Lopez', notes: 'Use the customer receiving the referral credit.' },
    { token: '{{Referred_Customer}}', meaning: 'Booked referral customer name', example: 'Daniel Ramirez', notes: 'Use the customer who booked service from the referral.' },
    { token: '{{Next_Service_Date}}', meaning: 'Next recommended service date', example: 'October 8, 2026', notes: 'Used to remind the customer when service is due again.' },
    { token: '{{Total_Rewards}}', meaning: 'Total DVS Dollars balance', example: '30', notes: 'Enter the numeric reward total without a dollar sign.' },
  ],
  templates: [
    {
      id: crypto.randomUUID(),
      category: 'Missed Call',
      channel: 'SMS',
      trigger: 'Auto-send after a missed inbound call',
      name: 'Missed Call - Main Menu',
      subject: '',
      message: 'Hi! We apologize for missing your call. A member of our team will return your call as soon as possible.\n\nIf you\u2019re reaching out about dryer vent cleaning or repairs and would prefer to continue by text, just reply with:\n1 to schedule a cleaning\n2 to ask a question about cleaning\n3 if you need a repair\n\nThank you for contacting Dryer Vent Squad West Valley!\n623-294-1826',
      tokens: [],
      notes: 'Primary missed-call auto-response.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Missed Call',
      channel: 'SMS',
      trigger: 'Customer replies 1',
      name: 'Reply 1 - Schedule Cleaning Intake',
      subject: '',
      message: 'Great! We\u2019d be happy to help you get scheduled.\n\nPlease reply with:\n\u2022 Your full name\n\u2022 Service address\n\u2022 Whether the home is 1-story or 2-story\n\u2022 Your preferred day and time\n\nOur Premium 1-2-3 See-It-Clean service is $179 for a 1-story home and $209 for a 2-story home, with flat-rate pricing and no surprise fees.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{full_name}}', '{{address}}', '{{levels}}', '{{preferred_windows}}'],
      notes: 'Use after customer replies 1.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Missed Call',
      channel: 'SMS',
      trigger: 'Customer replies 2',
      name: 'Reply 2 - Cleaning Questions',
      subject: '',
      message: 'Absolutely \u2014 we\u2019re happy to help.\n\nOur cleaning includes a live camera inspection, lint screen and dryer cavity cleaning, full-path rotary brush cleaning from the appliance to the exterior termination, and post-clean camera verification so you can see the results.\n\nWhat question can we answer for you?\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{question}}'],
      notes: 'Use after customer replies 2.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Missed Call',
      channel: 'SMS',
      trigger: 'Customer replies 3',
      name: 'Reply 3 - Repair Intake',
      subject: '',
      message: 'Thanks for reaching out. We can help with dryer vent repairs, reroutes, corrections, and upgrades.\n\nPlease reply with:\n\u2022 Your full name\n\u2022 Service address\n\u2022 A brief description of the issue\n\u2022 Photos, if available\n\nOnce we review it, we\u2019ll recommend the best next step.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{full_name}}', '{{address}}', '{{issue_description}}', '{{photos}}'],
      notes: 'Use after customer replies 3.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Lead Response',
      channel: 'SMS',
      trigger: 'New inbound form, text, Yelp, Facebook, or voicemail lead',
      name: 'New Lead - Quick Response',
      subject: '',
      message: 'Hi {{first_name}}! Thanks for reaching out to Dryer Vent Squad West Valley.\n\nWe help with dryer vent cleaning, inspections, repairs, and upgrades. Send us your service address and whether the home is 1-story or 2-story, and we\u2019ll confirm pricing and the next available appointment.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{first_name}}', '{{address}}', '{{levels}}'],
      notes: 'General new lead text.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Lead Response',
      channel: 'SMS',
      trigger: 'Customer asks for cleaning price',
      name: 'Cleaning Pricing - Quick Quote',
      subject: '',
      message: 'Our current flat-rate options are:\n\n\u2022 Safety Inspection: $119 (1-story) / $139 (2-story)\n\u2022 Premium 1-2-3 See-It-Clean: $179 / $209\n\u2022 Ultimate Protection: $299 / $339\n\nReply with your address and whether the home is 1-story or 2-story, and we\u2019ll help you choose the best option.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{address}}', '{{levels}}'],
      notes: 'Pricing summary.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Lead Response',
      channel: 'Email',
      trigger: 'Website/contact form inquiry',
      name: 'Email - Pricing + Process',
      subject: 'Dryer Vent Service Information',
      message: 'Hi {{first_name}},\n\nThank you for reaching out to Dryer Vent Squad West Valley. We appreciate the opportunity to help.\n\nOur process is simple and transparent:\n1) Inspection \u2014 live in-duct camera inspection so you can see inside your vent\n2) Cleaning \u2014 full-path rotary brush cleaning with a sealed HEPA vacuum system\n3) Final Check \u2014 post-clean camera verification so you can see the results\n\nCurrent flat-rate pricing:\n\u2022 Safety Inspection: $119 for a 1-story home / $139 for a 2-story home\n\u2022 Premium 1-2-3 See-It-Clean: $179 / $209\n\u2022 Ultimate Protection: $299 / $339\n\nReply with your address and whether your home is 1-story or 2-story, and we\u2019ll send the next available appointment options.\n\nWarm regards,\nThe Dryer Vent Squad West Valley Team\n\ud83d\udcde 623-294-1826\n\ud83c\udf10 www.dryerventsquadaz.com\n\u2709\ufe0f westvalley@dryerventsquad.com',
      tokens: ['{{first_name}}', '{{address}}', '{{levels}}'],
      notes: 'Primary email reply.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Scheduling',
      channel: 'SMS',
      trigger: 'Offer available time slots',
      name: 'Offer Appointment Times - 2 Options',
      subject: '',
      message: 'Great \u2014 our next available times are {{option_1}} or {{option_2}}.\n\nLet us know which works best for you and we\u2019ll get you scheduled.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{option_1}}', '{{option_2}}'],
      notes: 'Simple scheduling.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Scheduling',
      channel: 'SMS',
      trigger: 'Appointment confirmed',
      name: 'Booked Confirmation - SMS',
      subject: '',
      message: 'You\u2019re all set! We have you scheduled for {{appt_date}} at {{appt_time}} for {{service_type}} at {{address}}.\n\nIf anything changes, just reply here.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{appt_date}}', '{{appt_time}}', '{{service_type}}', '{{address}}'],
      notes: 'Text booking confirmation.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Scheduling',
      channel: 'Email',
      trigger: 'Appointment confirmed',
      name: 'Booked Confirmation - Email',
      subject: 'Your dryer vent service is scheduled',
      message: 'Hi {{first_name}},\n\nYou\u2019re officially scheduled for {{service_type}} on {{appt_date}} at {{appt_time}} at:\n\n{{address}}\n\nIf there are any gate codes, parking notes, or special access instructions, feel free to reply and let us know.\n\nWe look forward to serving you.\n\nWarm regards,\nThe Dryer Vent Squad West Valley Team\n\ud83d\udcde 623-294-1826\n\ud83c\udf10 www.dryerventsquadaz.com\n\u2709\ufe0f westvalley@dryerventsquad.com',
      tokens: ['{{first_name}}', '{{service_type}}', '{{appt_date}}', '{{appt_time}}', '{{address}}'],
      notes: 'Email booking confirmation.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Reminders',
      channel: 'SMS',
      trigger: 'Day-before reminder',
      name: 'Reminder - Tomorrow',
      subject: '',
      message: 'Friendly reminder: we\u2019re scheduled to see you tomorrow, {{appt_date}}, at {{appt_time}} for {{service_type}} at {{address}}.\n\nReply YES to confirm, or reply here if you need to make a change.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{appt_date}}', '{{appt_time}}', '{{service_type}}', '{{address}}'],
      notes: 'Day-before reminder.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Reminders',
      channel: 'SMS',
      trigger: 'Technician en route',
      name: 'On My Way',
      subject: '',
      message: 'Hi {{first_name}} \u2014 we\u2019re on the way and expect to arrive in about {{eta_minutes}} minutes. See you soon!\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{first_name}}', '{{eta_minutes}}'],
      notes: 'On-the-way message.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Inspection',
      channel: 'SMS',
      trigger: 'Customer needs diagnostic visit',
      name: 'Safety Inspection Offer',
      subject: '',
      message: 'For situations involving poor airflow, suspected damage, disconnections, or code concerns, our Safety Inspection is the best starting point.\n\nIt includes visual inspection, in-duct camera inspection, airflow testing, termination inspection, photo documentation, and repair recommendations.\n\nPrice: $119 for 1-story / $139 for 2-story, and the fee applies toward approved repairs.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{levels}}'],
      notes: 'Inspection explanation.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Repairs',
      channel: 'SMS',
      trigger: 'Estimate ready',
      name: 'Estimate Ready - SMS',
      subject: '',
      message: 'Hi {{first_name}} \u2014 your estimate is ready. Please review it and let us know if you\u2019d like to move forward. We\u2019ll be happy to answer any questions.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{first_name}}', '{{estimate_link}}'],
      notes: 'Use once estimate is sent.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Completion',
      channel: 'SMS',
      trigger: 'Job completed',
      name: 'Service Completed - Thank You',
      subject: '',
      message: 'Thank you for choosing Dryer Vent Squad West Valley. Your {{service_type}} is complete.\n\nIf we promised before/after photos or camera proof, we\u2019ll send them shortly. Let us know if you have any questions.\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{service_type}}'],
      notes: 'Completion text.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Reviews',
      channel: 'SMS',
      trigger: 'Positive completion or satisfied customer',
      name: 'Review Request - SMS',
      subject: '',
      message: 'Hi {{first_name}} \u2014 thank you again for choosing Dryer Vent Squad West Valley.\n\nIf we earned it, we\u2019d be grateful for a quick 5-star review. It helps other homeowners find a trusted local company.\n\nReview link: {{review_link}}\n\nThank you!\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{first_name}}', '{{review_link}}'],
      notes: 'Review ask.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Payment',
      channel: 'SMS',
      trigger: 'Invoice or payment link sent',
      name: 'Payment Link Sent',
      subject: '',
      message: 'Here is your secure payment link: {{payment_link}}\n\nOnce payment is completed, we\u2019ll send your receipt. Thank you!\n\nDryer Vent Squad West Valley\n623-294-1826',
      tokens: ['{{payment_link}}'],
      notes: 'Payment link.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Warranty',
      channel: 'Email',
      trigger: 'Customer asks about warranty or guarantee',
      name: 'Warranty + Guarantee - Email',
      subject: 'Warranty and guarantee information',
      message: 'Hi {{first_name}},\n\nOur qualifying cleanings include a 90-day clog-free guarantee on eligible systems.\n\nFor qualifying installed upgrades and repair work, we also offer a 3-year parts and labor warranty where applicable. If we identify structural issues that affect eligibility, we\u2019ll document them and explain the options clearly.\n\nPlease reply if you\u2019d like us to review your specific situation.\n\nWarm regards,\nThe Dryer Vent Squad West Valley Team\n\ud83d\udcde 623-294-1826\n\ud83c\udf10 www.dryerventsquadaz.com\n\u2709\ufe0f westvalley@dryerventsquad.com',
      tokens: ['{{first_name}}'],
      notes: 'Warranty clarification.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Property Manager',
      channel: 'Email',
      trigger: 'Property manager asks about recurring or tenant service',
      name: 'Property Manager Introduction',
      subject: 'Dryer vent service for managed properties',
      message: 'Hi {{first_name}},\n\nThank you for reaching out regarding dryer vent service for your property or portfolio.\n\nWe provide dryer vent cleaning, inspections, repairs, and upgrade recommendations with clear documentation and transparent pricing. We can coordinate directly with tenants or site contacts and provide notes, images, and recommendations as needed.\n\nReply with the property address, number of units or dryers involved, and your preferred scheduling window, and we\u2019ll help you put together the right plan.\n\nWarm regards,\nThe Dryer Vent Squad West Valley Team\n\ud83d\udcde 623-294-1826\n\ud83c\udf10 www.dryerventsquadaz.com\n\u2709\ufe0f westvalley@dryerventsquad.com',
      tokens: ['{{first_name}}', '{{address}}', '{{unit_count}}', '{{preferred_windows}}'],
      notes: 'Property manager template.',
      status: 'Active',
    },
    {
      id: crypto.randomUUID(),
      category: 'Referral Rewards',
      channel: 'Email',
      trigger: 'Referred customer books service',
      name: 'Referral Thank You - DVS Dollars',
      subject: '🎉 You’ve Earned $10 in DVS Dollars – Thanks for the Referral!',
      message:
        'Hi {{Customer_Name}},\n\nWe’ve got great news – your referral just came through! {{Referred_Customer}} booked their dryer vent service with us, and thanks to your recommendation, you’ve earned $10 in DVS Dollars! 🎉\n\nThat credit is now available on your account and can be used toward any of our services – including cleanings, booster fan installs, bird guard protection, and more. DVS Dollars never expire and stack all year long, so every referral keeps growing your savings!\n\n🔔 Heads-up: Your next service isn’t due until {{Next_Service_Date}}, so there’s plenty of time to continue earning rewards.\n________________________________________\n🏆 Referral Rewards Summary\nTotal DVS Dollars Earned: ${{Total_Rewards}}\nNext Service Due: {{Next_Service_Date}}\nRedeemable Toward: Any service or product\n________________________________________\nHere’s how our Referral Program works:\n✔️ Refer a friend → earn $10 in DVS Dollars\n✔️ Your friend gets expert, reliable service\n✔️ You stack rewards with no earning limits 💰\n\nThank you for helping spread the word about Dryer Vent Squad West Valley. Your trust and support truly fuel our growth!\n\nWarm regards,\nThe Dryer Vent Squad West Valley team\n📞 623-294-1826\n📧 WestValley@DryerVentSquad.com\n🌐 DryerVentSquadAZ.com',
      tokens: ['{{Customer_Name}}', '{{Referred_Customer}}', '{{Next_Service_Date}}', '{{Total_Rewards}}'],
      notes: 'Referral reward thank-you email sent after the referred customer books service.',
      status: 'Active',
    },
  ],
}
