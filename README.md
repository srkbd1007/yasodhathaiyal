# Yasodha Tailoring

## Overview
Yasodha Tailoring is a comprehensive mobile-responsive web application designed for tailoring business management. Built with modern React technologies, it provides a complete solution for managing customers, orders, payments, inventory, and business operations.

## Features

### Core Functionality
- **Customer Management**: Maintain customer profiles, contact information, and order history
- **Order Processing**: Track orders from creation through cutting, stitching, finishing, and delivery
- **Payment Tracking**: Monitor payments, dues, and financial transactions
- **Inventory & Materials**: Manage fabrics, materials, and supplies
- **Design Gallery**: Showcase completed work and designs
- **Customer Portal**: Allow customers to view their orders and request services
- **Delivery Calendar**: Schedule and track deliveries
- **Reports & Analytics**: Generate business insights and performance metrics

### Technical Features
- **Responsive Design**: Optimized for mobile, tablet, and desktop viewing
- **Real-time Updates**: Live data synchronization
- **Authentication & Authorization**: Secure user access with role-based permissions
- **Offline Capability**: Limited offline functionality for critical operations
- **Data Export**: Generate reports and export data in multiple formats
- **Backup & Recovery**: Automated data backup mechanisms

## Technology Stack

### Frontend
- **React 18** - UI library
- **React Router v6** - Client-side routing
- **TanStack Query** - State management and data fetching
- **Tailwind CSS** - Utility-first styling
- **Lucide Icons** - Icon library
- **Date-fns** - Date manipulation
- **Supabase** - Backend-as-a-service (database, auth, storage)

### Development Tools
- **Vite** - Fast build tool and development server
- **ESLint** - Code quality and linting
- **PostCSS** - CSS processing

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Git
- Supabase account (for backend services)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd yasodhathaiyal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   Create a `.env.local` file in the root directory with:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173` (or the URL shown in your terminal)

### Environment Variables
| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Supabase project URL | Yes |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |

## Project Structure

```
yasodhathaiyal/
├── src/
│   ├── components/     # Reusable UI components
│   ├── pages/          # Application pages/routes
│   ├── hooks/          # Custom React hooks
│   ├── lib/            # Utility functions and context
│   ├── assets/         # Static assets (images, icons)
│   ├── App.jsx         # Main application component
│   └── main.jsx        # Entry point
├── public/             # Static public assets
├── entities/           # Data structure definitions
├── .env.local          # Environment variables (not in git)
├── package.json        # Dependencies and scripts
├── vite.config.js      # Vite configuration
└── README.md
```

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint
- `npm test` - Run tests (when implemented)

## Deployment

### Vercel (Recommended)
1. Push code to GitHub repository
2. Import project in Vercel
3. Set environment variables in Vercel dashboard
4. Deploy

### Netlify
1. Connect GitHub repository
2. Configure build settings (`npm run build`)
3. Set environment variables
4. Deploy

### Docker
```bash
# Build Docker image
docker build -t yasodhatailor-app .

# Run container
docker run -p 5173:5173 yasodhatailor-app
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is proprietary software for Yasodha Tailoring business use.

## Contact

For support or inquiries, please contact the Yasodha Tailoring technical team.

---

*Last updated: May 2026*