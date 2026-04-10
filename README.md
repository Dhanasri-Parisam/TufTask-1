# TaskCalendar - Monthly Planning App

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3-blue?style=flat&logo=react" alt="React">
  <img src="https://img.shields.io/badge/Vite-5.4-blue?style=flat&logo=vite" alt="Vite">
  <img src="https://img.shields.io/badge/Firebase-10-orange?style=flat&logo=firebase" alt="Firebase">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License">
</p>

## Overview

TaskCalendar is a modern monthly planning and task management web application. It helps users organize their daily tasks, set time-based plans, define focus date ranges, and track consistency streaks - all in one unified calendar workspace.

## Key Features

### Core Functionality
- **Daily Task Capture**: Add tasks to any calendar day instantly
- **Time-Based Planning**: Schedule tasks with specific times for prioritization
- **Date Ranges**: Define focus periods for skills and routines
- **Streak Tracking**: Build consistency with month-long streak visualization

### UI/UX
- Clean, warm color palette (orange/brown theme)
- Responsive design (mobile, tablet, laptop, desktop)
- Glassmorphism effects
- Shimmer loading states
- LeetCode-style streak visualization

## Tech Stack

### Frontend
- **React 18** - UI library
- **Vite 5** - Build tool and dev server
- **CSS** - Custom styles (no Tailwind)

### Backend/Services
- **Firebase Authentication** - Google OAuth login
- **LocalStorage** - User-specific data persistence

### Development
- **ESLint** - Code linting
- **Preconnect Hints** - Performance optimization

## Project Structure

```
TufTask-1/
├── public/
│   ├── favicon.svg
│   ├── icons.svg
│   └── main-img.png
├── src/
│   ├── App.jsx          # Main app component
│   ├── App.css          # Global styles
│   ├── main.jsx         # Entry point
│   ├── useAuth.js       # Authentication hook
│   ├── index.css        # Root styles
│   ├── firebase.js     # Firebase config
│   ├── constants/
│   │   └── calendar.js # Calendar constants
│   └── assets/
│       └── ...
├── index.html           # HTML entry
├── package.json
├── vite.config.js
├── eslint.config.js
└── .env.example        # Environment template
```

## User Flows

### 1. Authentication
```
Login Page → Google Sign-In → Firebase Auth
         ↓
     Main Dashboard (Calendar + Sidebar)
```

### 2. Daily Task Management
```
Calendar Grid → Click Day → Add Task Modal
                              ↓
                    Task List View
```

### 3. Planning Workflow
```
Notes Tab → Add/Edit notes (text per line)
Plan Tab  → Add tasks with times
Range Tab → Define date ranges for focus areas
```

### 4. Streak Tracking
```
Complete Daily Tasks → Auto-Tracking
                        ↓
              "Live tracker" streak card
              (LeetCode-style visualization)
```

## Environment Variables

Create a `.env` file (copy from `.env.example`):

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

## Development

### Prerequisites
- Node.js 18+
- npm or yarn

### Install Dependencies
```bash
npm install
```

### Development Server
```bash
npm run dev
```

### Production Build
```bash
npm run build
```

### Preview Production Build
```bash
npm run preview
```

## Vercel Deployment

### Quick Deploy
1. Go to [Vercel](https://vercel.com)
2. Import your GitHub repository
3. Configure:
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. Add Environment Variables in Vercel dashboard
5. Deploy

### Environment Variables on Vercel
Add all your Firebase config values in the Environment Variables section.

### Custom Domain (Optional)
1. Go to Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed

## Firebase Setup

### 1. Create Project
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Create new project
3. Enable Authentication: Google Sign-In
4. Get config values from Project Settings

### 2. Security Rules
For development, use permissive rules. For production, configure as needed.

## Data Storage

### LocalStorage Keys (Per User)
Each user gets isolated storage:
```
tuftask-notes-{userId}
tuftask-plans-{userId}
tuftask-ranges-{userId}
tuftask-tasks-{userId}
```

### Data Structure
- **Notes**: Plain text, one thought per line
- **Plans**: Task name → { time, completed }
- **Ranges**: Task name → { startDate, endDate }
- **Daily Tasks**: Date → [{ id, text, completed }]

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari, Chrome Android)

## Performance Optimizations

- Font preconnect hints
- System font fallback
- Mobile-responsive breakpoints
- Lazy loading considerations
- CSS containment

## Color Palette

| Name | Hex | Usage |
|------|-----|-------|
| Primary | #e68a3a | Buttons, accents |
| Secondary | #d4772e | Gradients |
| Dark | #3e2b20 | Text |
| Muted | #8b7262 | Secondary text |
| Background | #fffbf5 | Card backgrounds |
| Border | rgba(212, 165, 116) | Borders |

## License

MIT License - Created for personal/portfolio use.

## Screenshots

The app features:
- Hero section with CTA
- Full calendar monthly view
- Three sidebar tabs (Notes, Plan, Range)
- Streak tracking visualization
- Modern responsive header

---

Happy planning! 🚀