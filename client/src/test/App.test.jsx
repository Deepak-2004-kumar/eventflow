import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastProvider } from '../context/ToastContext';
import EventCard from '../components/events/EventCard';
import LoginPage from '../pages/public/LoginPage';
import Home from '../pages/public/Home';
import Categories from '../pages/public/Categories';
import GradientText from '../components/effects/GradientText';
import AnimatedCounter from '../components/effects/AnimatedCounter';
import { api } from '../services/api';

beforeAll(() => {
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    loading: false,
    isAuthenticated: false,
    login: vi.fn().mockResolvedValue({ id: '1', full_name: 'Demo', role: 'attendee' }),
    register: vi.fn().mockResolvedValue({ id: '2', full_name: 'New', role: 'attendee' }),
    logout: vi.fn(),
  }),
}));

function renderWithProviders(ui) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ToastProvider>
        <MemoryRouter>{ui}</MemoryRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}

describe('EventFlow Homepage & Categories Redesign Tests', () => {
  it('renders EventCard with title, venue/city, pricing, and View Details CTA', () => {
    const sampleEvent = {
      id: 'evt-1',
      slug: 'ai-summit',
      title: 'AI Engineering Summit 2027',
      short_description: 'Deep dive into agentic AI systems',
      category_name: 'Technology & AI',
      venue: 'Moscone West',
      city: 'San Francisco',
      start_time: new Date(Date.now() + 86400_000).toISOString(),
      min_price: 99,
      tickets_available: 15,
      is_featured: true,
    };

    renderWithProviders(<EventCard event={sampleEvent} />);
    expect(screen.getByText('AI Engineering Summit 2027')).toBeInTheDocument();
    expect(screen.getByText(/San Francisco/)).toBeInTheDocument();
    expect(screen.getByText(/From \$99/)).toBeInTheDocument();
    expect(screen.getByText('View Details')).toBeInTheDocument();
  });

  it('fills demo credentials and toggles password visibility on split-screen LoginPage', async () => {
    renderWithProviders(<LoginPage />);
    const orgBtn = screen.getByRole('button', { name: 'Organizer' });
    fireEvent.click(orgBtn);

    const emailInput = screen.getByPlaceholderText('you@example.com');
    const passInput = screen.getByPlaceholderText('••••••••');

    await waitFor(() => {
      expect(emailInput.value).toBe('organizer@eventflow.io');
      expect(passInput.value).toBe('EventFlow@2026!');
    });

    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    fireEvent.click(toggleBtn);
    expect(passInput.type).toBe('text');
  });

  it('renders GradientText and AnimatedCounter components', () => {
    render(
      <div>
        <GradientText variant="purple-pink">Amazing Events</GradientText>
        <AnimatedCounter value={250} duration={0} suffix="+" />
      </div>
    );
    expect(screen.getByText('Amazing Events')).toHaveClass('bg-clip-text');
    expect(screen.getByText('250+')).toBeInTheDocument();
  });

  it('renders redesigned Home page sections with Discover Events. Create Memories.', async () => {
    vi.spyOn(api, 'get').mockImplementation((url) => {
      if (url.includes('/public/stats')) {
        return Promise.resolve({
          data: {
            data: {
              stats: {
                total_events: 10,
                tickets_booked: 500,
                active_organizers: 5,
                cities_covered: 4,
                confirmed_attendees: 120,
                avg_rating: 4.8,
              },
            },
          },
        });
      }
      if (url.includes('/categories')) {
        return Promise.resolve({ data: { data: { categories: [] } } });
      }
      return Promise.resolve({ data: { data: { events: [] } } });
    });

    renderWithProviders(<Home />);
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1).toHaveTextContent(/Discover Events\./i);
    expect(h1).toHaveTextContent(/Create Memories\./i);
    expect(screen.getByText('Featured Events')).toBeInTheDocument();
    expect(screen.getByText('Popular Categories')).toBeInTheDocument();
    expect(screen.getByText('Stay Updated')).toBeInTheDocument();
  });

  it('renders redesigned Categories page with all 6 unique category cards and benefits', async () => {
    vi.spyOn(api, 'get').mockResolvedValue({ data: { data: { categories: [] } } });
    renderWithProviders(<Categories />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Browse by Categories/i);
    for (const name of ['MUSIC', 'TECHNOLOGY', 'BUSINESS', 'SPORTS', 'ART', 'EDUCATION']) {
      expect(screen.getByText(name)).toBeInTheDocument();
    }
    expect(screen.getByText('Explore More Events')).toBeInTheDocument();
    expect(screen.getByText('Secure Booking')).toBeInTheDocument();
  });
});
