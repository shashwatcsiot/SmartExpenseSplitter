# SplitWise Lite

SplitWise Lite is a lightweight smart expense splitter built for the Neev AI internship assignment. It helps groups create shared expense buckets, split expenses equally or with custom shares, track live balances, and view simplified settlements.

## Features

- Create multiple groups for trips, roommates, or team events
- Add members to each group
- Add expenses with description, date, payer, and participants
- Split expenses equally or by custom amount
- Calculate balances in real time
- Show simplified "who pays whom" settlements
- Auto-categorize expenses from descriptions
- Generate AI-style spending insights and category summaries
- Persist all data in browser `localStorage`
- Deploy as a static site on Vercel or Netlify

## Tech Stack

- HTML
- CSS
- Vanilla JavaScript
- Browser `localStorage` for persistence

## Architecture

- `index.html`: dashboard structure and forms
- `styles.css`: responsive UI, layout, and visual system
- `app.js`: state management, calculations, rendering, local persistence, and smart categorization

The app stores all groups, members, and expenses in a single local state object:

```js
{
  groups: [
    {
      id,
      name,
      members: [{ id, name }],
      expenses: [
        {
          id,
          description,
          amount,
          payerId,
          date,
          category,
          splitType,
          participantIds,
          splits: [{ memberId, share }]
        }
      ]
    }
  ],
  activeGroupId
}
```

Balances are computed by:

1. Crediting the payer with the full amount of each expense
2. Debiting each participant by their split share
3. Simplifying debts into the smallest settlement list using a creditor/debtor matching pass

## Running Locally

Because this is a static app, you can run it with any simple web server.

### Option 1: Open directly

Open `index.html` in a browser.

### Option 2: Use a local server

If Node.js is installed:

```bash
npx serve .
```

Then open the local URL shown in the terminal.

## Deployment

### Netlify

1. Create a new site from your GitHub repository
2. Set the publish directory to `.`
3. No build command is required

### Vercel

1. Import the GitHub repository into Vercel
2. Framework preset: `Other`
3. No build command is required
4. Output directory: `.`

## Demo Notes

- Use the `Load demo` button to prefill the app with sample data for a quick walkthrough video
- Add a custom split expense to demonstrate unequal sharing
- Show the balances and settlements sections updating automatically after each expense

## Assignment Mapping

- Create groups and add members: implemented
- Add and split expenses equally or custom: implemented
- Auto-calculate and display balances: implemented
- Clear debt and settlement summary: implemented
- AI-powered categorization and spending insights: implemented in a lightweight client-side form
