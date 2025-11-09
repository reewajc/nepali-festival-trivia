# Festival Trivia - Frontend

React-based frontend application for the Festival Trivia game with real-time multiplayer functionality.

## Features

- **Responsive Design**: Optimized for screens from 320px to 1920px
- **Mobile-First**: Touch-friendly UI with 44x44px minimum touch targets
- **Real-time Updates**: WebSocket integration for live game updates
- **Code Splitting**: Lazy-loaded routes for optimal performance
- **PWA Ready**: Manifest and mobile optimizations included

## Tech Stack

- React 18 with TypeScript
- Tailwind CSS for styling
- React Router for navigation
- Zustand for state management
- WebSocket for real-time communication
- Vite for build tooling

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Responsive Breakpoints

- `xs`: 320px (small phones)
- `sm`: 640px (phones)
- `md`: 768px (tablets)
- `lg`: 1024px (laptops)
- `xl`: 1280px (desktops)
- `2xl`: 1920px (large screens)

## Mobile Optimizations

- Orientation change handling
- Touch-optimized buttons (min 44x44px)
- Prevented pull-to-refresh
- Optimized tap highlighting
- PWA manifest for home screen installation
- Lazy loading for faster initial load

## Bundle Optimization

- Code splitting by route
- Vendor chunk separation (React, Zustand)
- Asset optimization and hashing
- Tree shaking enabled
- Minification with esbuild

## Environment Variables

Create a `.env` file based on `.env.example`:

```
VITE_API_URL=https://api.example.com
VITE_WS_URL=wss://ws.example.com
```
