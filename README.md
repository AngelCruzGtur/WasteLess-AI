# WasteLess AI

Built by [Angel Cruz](https://angelcruzgtur.com) at NVIDIA GTC 2026 · [Project page](https://angelcruzgtur.com/project/wasteless-ai/)

An AI-powered food redistribution platform that connects restaurants with surplus food to shelters in need. Built with Next.js, Supabase, Leaflet maps, and NVIDIA's Mistral Nemotron AI model.

## Features

- **Interactive Map** - Leaflet + OpenStreetMap with custom markers for restaurants (amber) and shelters (color-coded by urgency)
- **Pickup Radius Visualization** - NUKEMAP-inspired circular overlays showing food pickup zones
- **AI Distribution Agent** - NVIDIA Mistral Nemotron analyzes shelter needs, distances, and urgency to recommend optimal food distribution
- **Real-time Shelter Tracking** - Monitor food supply levels across all shelters with urgency indicators (critical/low/stable)
- **Food Posting System** - Restaurants can post surplus food with type, quantity, pickup radius, and expiration time
- **Road Distance Calculation** - Uses OSRM for accurate driving distances and travel times
- **Donation History** - Track all donations with status (pending/completed/expired)

## Tech Stack

| Category | Technology |
|----------|------------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| UI Components | shadcn/ui (Radix UI) |
| Database | Supabase (PostgreSQL) |
| Maps | Leaflet + react-leaflet + OpenStreetMap |
| AI | NVIDIA Mistral Nemotron |
| Data Fetching | SWR |
| Routing | OSRM (Open Source Routing Machine) |

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm (recommended) or npm
- Supabase account
- NVIDIA API key (from [build.nvidia.com](https://build.nvidia.com))

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/AngelCruzGtur/WasteLess-AI.git
   cd WasteLess-AI
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   # Supabase
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key

   # NVIDIA AI
   NVIDIA_API_KEY=your_nvidia_api_key
   ```

4. **Set up the database**
   
   Run the SQL scripts in your Supabase SQL editor:
   ```bash
   # First, create the tables
   scripts/001_create_tables.sql

   # Then, seed with demo data (optional)
   scripts/002_seed_demo_data.sql
   ```

5. **Run the development server**
   ```bash
   pnpm dev
   ```

6. **Open the app**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

## Project Structure

```
wasteless-ai/
├── app/
│   ├── api/
│   │   ├── ai-agent/         # NVIDIA AI endpoint
│   │   ├── data/             # Data fetching endpoint
│   │   └── donations/        # Donations CRUD
│   ├── globals.css           # Tailwind + theme tokens
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Main dashboard
├── components/
│   ├── ui/                   # shadcn/ui components
│   ├── ai-distribution-panel.tsx
│   ├── distribution-map.tsx
│   ├── food-posting-form.tsx
│   └── shelter-status-card.tsx
├── lib/
│   ├── supabase/             # Supabase client setup
│   ├── geo-utils.ts          # Distance calculations
│   ├── types.ts              # TypeScript interfaces
│   └── utils.ts              # Utility functions
├── scripts/
│   ├── 001_create_tables.sql
│   └── 002_seed_demo_data.sql
└── public/
```

## Database Schema

| Table | Description |
|-------|-------------|
| `restaurants` | Restaurant locations with contact info |
| `shelters` | Shelter data including capacity, occupancy, food supply levels |
| `donations` | Food donations with type, quantity, radius, expiration |
| `distribution_plans` | AI-generated distribution recommendations |

## AI Features

The AI Distribution Agent uses NVIDIA's Mistral Nemotron model to:

- Analyze shelter urgency based on food supply days
- Calculate optimal distribution considering road distances
- Prioritize critical shelters (< 1 day supply)
- Explain recommendations with specific data points
- Suggest balanced allocation across multiple shelters

### Quick Actions

- **Check Urgent Needs** - Find shelters with critical food supplies
- **Optimize Distribution** - Get AI recommendations for active donations
- **Shelter Overview** - Summary of all shelter statuses

## Environment Variables

| Variable | Description |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous key |
| `NVIDIA_API_KEY` | NVIDIA API key for Mistral Nemotron |

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- [OpenStreetMap](https://www.openstreetmap.org/) for map tiles
- [OSRM](http://project-osrm.org/) for routing
- [NVIDIA](https://build.nvidia.com/) for AI capabilities
- [Supabase](https://supabase.com/) for backend infrastructure
- [shadcn/ui](https://ui.shadcn.com/) for beautiful components

## Author

Made by **Angel Cruz**, computer science student at San José State University and software team member on Spartan Racing (SJSU Formula SAE).

[Portfolio](https://angelcruzgtur.com) · [LinkedIn](https://www.linkedin.com/in/angel-cruz-gtur/) · [GitHub](https://github.com/AngelCruzGtur)
