# Aurora - Emergency Voice Alert System

Aurora is a voice-activated emergency alert application that listens for distress keywords and automatically sends SMS and phone call alerts to your emergency contacts.

## Features

- **Voice Recognition**: Continuously listens for emergency keywords like "help", "emergency", "danger"
- **Emergency Contacts**: Add and manage up to 5 emergency contacts with drag-and-drop priority ordering
- **SMS Alerts**: Sends text message alerts to all emergency contacts when a keyword is detected
- **Phone Calls**: Makes automated phone calls to your primary (first priority) contact
- **Location Tracking**: Captures GPS coordinates when an emergency is triggered
- **Customizable Keywords**: Configure which words trigger an emergency alert

---

## Tech Stack

- **Frontend**: React, TypeScript, Tailwind CSS, Vite
- **Backend**: Supabase (Lovable Cloud)
- **SMS/Calls**: Twilio API
- **UI Components**: Shadcn/ui, Radix UI
- **Drag & Drop**: @hello-pangea/dnd

---

## Project Structure

```
src/
├── components/
│   ├── AddContactForm.tsx      # Form to add emergency contacts
│   ├── ContactCard.tsx         # Individual contact display card
│   ├── DraggableContactList.tsx # Drag-and-drop contact ordering
│   ├── Header.tsx              # App header with navigation
│   ├── KeywordSettings.tsx     # Configure trigger keywords
│   ├── ListeningButton.tsx     # Start/stop voice listening
│   ├── LocationDisplay.tsx     # Show current GPS location
│   └── StatusIndicator.tsx     # Listening status indicator
├── hooks/
│   ├── useContacts.ts          # Contact CRUD operations
│   ├── useLocation.ts          # GPS location hook
│   └── useSpeechRecognition.ts # Voice recognition hook
├── pages/
│   ├── Dashboard.tsx           # Main dashboard page
│   ├── Index.tsx               # Landing page
│   ├── Settings.tsx            # Settings page
│   └── NotFound.tsx            # 404 page
└── integrations/
    └── supabase/               # Database client (auto-generated)

supabase/
└── functions/
    └── send-emergency-alert/   # Edge function for Twilio SMS/calls
        └── index.ts
```

---

## Database Schema

### contacts
| Column     | Type      | Description                    |
|------------|-----------|--------------------------------|
| id         | UUID      | Primary key                    |
| name       | TEXT      | Contact name                   |
| phone      | TEXT      | Phone number (with country code)|
| priority   | INTEGER   | Contact priority (1 = highest) |
| created_at | TIMESTAMP | Creation timestamp             |
| updated_at | TIMESTAMP | Last update timestamp          |

### emergency_alerts
| Column          | Type      | Description                      |
|-----------------|-----------|----------------------------------|
| id              | UUID      | Primary key                      |
| contact_id      | UUID      | Reference to contact             |
| contact_name    | TEXT      | Contact name at time of alert    |
| contact_phone   | TEXT      | Phone number at time of alert    |
| keyword_detected| TEXT      | The keyword that triggered alert |
| location_lat    | FLOAT     | GPS latitude                     |
| location_lng    | FLOAT     | GPS longitude                    |
| alert_type      | TEXT      | Type of alert (sms/call)         |
| status          | TEXT      | Alert status                     |
| error_message   | TEXT      | Error details if failed          |
| created_at      | TIMESTAMP | When alert was sent              |

---

## Configuration

### Twilio Setup (Required for SMS/Calls)

This project uses Twilio to send SMS messages and make phone calls. You need a Twilio account.

#### Step 1: Create a Twilio Account
1. Go to [https://www.twilio.com/try-twilio](https://www.twilio.com/try-twilio)
2. Sign up for a free trial account
3. Verify your phone number

#### Step 2: Get Your Twilio Credentials
1. Log into [Twilio Console](https://console.twilio.com/)
2. Find your credentials on the dashboard:
   - **Account SID**: Starts with `AC...`
   - **Auth Token**: Click to reveal

#### Step 3: Get a Twilio Phone Number
1. In Twilio Console, go to **Phone Numbers** → **Manage** → **Buy a number**
2. Choose a number with SMS and Voice capabilities
3. Copy the phone number (format: `+1XXXXXXXXXX`)

#### Step 4: Configure Secrets in Lovable

> ⚠️ **IMPORTANT**: Twilio credentials are stored as **secrets in Lovable Cloud**, NOT in code files.

To update Twilio credentials:
1. Open your project in Lovable
2. Ask the AI: "Update my Twilio secrets"
3. Or go to **Settings** → **Cloud** → **Secrets**

The following secrets need to be configured:

| Secret Name          | Description                        | Example Value           |
|----------------------|-------------------------------------|-------------------------|
| `TWILIO_ACCOUNT_SID`   | Your Twilio Account SID            | `ACd7b5e212e522ff71e3...` |
| `TWILIO_AUTH_TOKEN`    | Your Twilio Auth Token             | `c98e7ee6efe9b9de7a94...` |
| `TWILIO_PHONE_NUMBER`  | Your Twilio phone number           | `+15155193712`            |

#### Trial Account Limitations

If using a Twilio trial account:
1. **Verify recipient numbers**: Go to [Verified Caller IDs](https://console.twilio.com/us1/develop/phone-numbers/manage/verified) and add all phone numbers you want to receive alerts
2. **Enable geo-permissions**: Go to [Geo Permissions](https://console.twilio.com/us1/develop/sms/settings/geo-permissions) and enable the countries you need (e.g., India)
3. Trial messages will include "Sent from your Twilio trial account" prefix

---

## How It Works

1. **Start Listening**: Click the microphone button on the Dashboard
2. **Voice Detection**: The app continuously listens for configured keywords
3. **Keyword Match**: When a keyword is detected (e.g., "help", "emergency")
4. **Alert Triggered**: 
   - SMS sent to ALL emergency contacts
   - Phone call made to the PRIMARY contact (priority #1)
5. **Location Captured**: GPS coordinates are recorded with the alert

---

## Edge Function

The `send-emergency-alert` edge function handles Twilio API calls:

**Location**: `supabase/functions/send-emergency-alert/index.ts`

**Endpoint**: Called automatically when an emergency is triggered

**What it does**:
- Sends SMS to all contacts
- Makes a phone call to the primary contact
- Logs alert results to the database

---

## Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

---

## Environment Variables

The following environment variables are auto-configured by Lovable Cloud:

| Variable                      | Description              |
|-------------------------------|--------------------------|
| `VITE_SUPABASE_URL`            | Supabase project URL     |
| `VITE_SUPABASE_PUBLISHABLE_KEY`| Supabase anon key        |

> ⚠️ **Do NOT edit the `.env` file manually** - it's auto-generated by Lovable.

---

## Troubleshooting

### SMS not received
1. Check Twilio Console for message status
2. Verify recipient number is verified (trial accounts)
3. Enable geo-permissions for recipient's country
4. Ensure phone number format includes country code (e.g., `+919840524745`)

### Voice recognition not working
1. Allow microphone permissions in browser
2. Use Chrome or Edge (best support for Web Speech API)
3. Speak clearly near the microphone

### Edge function errors
1. Check that all Twilio secrets are configured
2. View edge function logs in Lovable Cloud

---

## Security & Privacy

- Audio is processed locally in the browser (not stored)
- No continuous recordings stored
- Contacts data stored securely in database
- Only emergency events are logged

---

## Future Enhancements

- Multi-language keyword support
- Integration with wearable devices
- Silent mode alert triggers
- Alert history dashboard

---

## License

MIT
