# MileX Frontend

MileX is a role-based customer onboarding and logistics account management system.
The frontend is built with Next.js and communicates with the MileX Express/MySQL backend.

## Repositories

- Frontend: https://github.com/sajibsaj66/milex-front-end
- Backend: https://github.com/sajibsaj66/milex-back-end

## Main Roles

| Role | Responsibility |
| --- | --- |
| Key Account Manager (KAM) | Creates recommendations, collects signed agreements, completes customer profiles, and activates accounts |
| Sales Coordinator | Calculates rates, forwards rates for approval, and generates offer letters |
| Line Manager | Reviews, approves, or rejects proposed rates |

## Complete Business Flow

```text
KAM creates recommendation
        |
        v
PENDING_RATE
Sales calculates and forwards rate
        |
        v
PENDING_APPROVAL
Line Manager approves or requests revision
        |
        +---- Revision ----> PENDING_RATE
        |
        v
APPROVED_PENDING_OFFER
Sales generates offer letter
        |
        v
OFFER_DELIVERED
KAM uploads signed agreement
        |
        v
PENDING_PROFILE
KAM completes profile and uploads documents
        |
        v
ACTIVE
```

## Step-by-Step User Flow

### 1. KAM Creates a Recommendation

The KAM opens `Recommendations` and completes:

1. Basic company information
2. Financial terms
3. Contact persons
4. Shipping information
5. Recommendation note

After submission:

- The account enters `Pipeline Accounts`.
- Its state becomes `PENDING_RATE`.
- It appears in the Sales Coordinator's queue.

### 2. Sales Prepares the Rate

The Sales Coordinator opens the record from `Your Queue` or `Task Queue & Record`.

Sales can:

- Auto-compute a rate
- Manually edit the rate
- Attach a rate sheet
- Forward the rate to the Line Manager

After forwarding, the state becomes `PENDING_APPROVAL`.

### 3. Line Manager Reviews the Rate

The Line Manager can:

- Approve the rate
- Reject it with a required revision note

If rejected, the account returns to the Sales queue as `PENDING_RATE`.

If approved, the state becomes `APPROVED_PENDING_OFFER`.

### 4. Sales Generates the Offer

Sales generates the offer letter. The account then becomes `OFFER_DELIVERED` and moves to the KAM queue.

### 5. KAM Collects the Agreement

The KAM:

1. Prints or generates the agreement
2. Uploads the signed agreement
3. Clicks `Agreement Signed - Continue`

The account state becomes `PENDING_PROFILE`.

### 6. KAM Completes the Final Profile

The KAM selects:

- Regular Account, or
- Provisional Account

The KAM then completes the final profile and uploads the required documents:

- Signed Agreement
- Customer TIN
- Customer BIN
- Trade License

The generated offer letter is accepted as the required offer document.

### 7. Account Activation

After all required information and documents are available, the KAM clicks:

```text
Activate & Distribute Profile
```

The account:

- Leaves `Pipeline Accounts`
- Appears in `Active Accounts`
- Leaves all role queues
- Receives the status `ACTIVE & DISTRIBUTED`

## Dashboard Meaning

### Active Accounts

Accounts that completed the full onboarding process and reached the `ACTIVE` state.
This is shared data and is the same for every role.

### Pipeline Accounts

All accounts that have started onboarding but are not yet active.
This is shared data and is the same for every role.

### Your Queue

Only accounts that currently require action from the logged-in role.
`Your Queue` and `Task Queue & Record` use the same role-based data.

## Queue Ownership

| Workflow State | Responsible Role |
| --- | --- |
| `PENDING_RATE` | Sales Coordinator |
| `PENDING_APPROVAL` | Line Manager |
| `APPROVED_PENDING_OFFER` | Sales Coordinator |
| `OFFER_DELIVERED` | KAM |
| `PENDING_PROFILE` | KAM and Sales Coordinator |
| `ACTIVE` | No pending queue action |

## Demo Login

All demo accounts use the password `123456`.

| Role | Email |
| --- | --- |
| KAM | `kam@milex.com` |
| Sales Coordinator | `sales@milex.com` |
| Line Manager | `manager@milex.com` |

## Local Setup

Requirements:

- Node.js 20.9 or newer
- Running MileX backend

```bash
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Run the development server:

```bash
npm run dev
```

Open the URL shown by Next.js, normally:

```text
http://localhost:3000
```

## Useful Commands

```bash
npm run dev
npm run lint
npm run build
npm start
```

## Main Frontend Structure

```text
app/                    Next.js routes
components/auth/        Login UI
components/kam/         KAM dashboard and workflow
components/sales/       Sales dashboard and workflow
components/line-manager/ Line Manager dashboard and workflow
components/customers/   Active and pipeline account tables
components/shared/      Shared guards and UI
lib/auth.js             Login and session handling
lib/database.js         Backend API client and dashboard selectors
lib/workflow.js         Workflow helpers
```

