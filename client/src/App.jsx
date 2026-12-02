import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import PublicLayout from './layouts/PublicLayout';
import AttendeeLayout from './layouts/AttendeeLayout';
import OrganizerLayout from './layouts/OrganizerLayout';
import AdminLayout from './layouts/AdminLayout';
import ProtectedRoute from './routes/ProtectedRoute';

// Lazy-loaded pages for optimal bundle splitting
const LandingPage = lazy(() => import('./pages/public/LandingPage'));
const EventsPage = lazy(() => import('./pages/public/EventsPage'));
const EventDetailsPage = lazy(() => import('./pages/public/EventDetailsPage'));
const CategoriesPage = lazy(() => import('./pages/public/CategoriesPage'));
const AboutPage = lazy(() => import('./pages/public/AboutPage'));
const LoginPage = lazy(() => import('./pages/public/LoginPage'));
const RegisterPage = lazy(() => import('./pages/public/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/public/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/public/ResetPasswordPage'));

const AttendeeOverview = lazy(() => import('./pages/attendee/AttendeeOverview'));
const MyBookingsPage = lazy(() => import('./pages/attendee/MyBookingsPage'));
const MyTicketsPage = lazy(() => import('./pages/attendee/MyTicketsPage'));
const FavoritesPage = lazy(() => import('./pages/attendee/FavoritesPage'));
const AttendeeCalendarPage = lazy(() => import('./pages/attendee/AttendeeCalendarPage'));
const BecomeOrganizerPage = lazy(() => import('./pages/attendee/BecomeOrganizerPage'));
const NotificationsPage = lazy(() => import('./pages/attendee/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/attendee/ProfilePage'));

const OrganizerOverview = lazy(() => import('./pages/organizer/OrganizerOverview'));
const OrganizerEventsPage = lazy(() => import('./pages/organizer/OrganizerEventsPage'));
const EventFormPage = lazy(() => import('./pages/organizer/EventFormPage'));
const OrganizerTicketsPage = lazy(() => import('./pages/organizer/OrganizerTicketsPage'));
const OrganizerAttendeesPage = lazy(() => import('./pages/organizer/OrganizerAttendeesPage'));
const QrScannerPage = lazy(() => import('./pages/organizer/QrScannerPage'));
const OrganizerAnalyticsPage = lazy(() => import('./pages/organizer/OrganizerAnalyticsPage'));
const OrganizerRevenuePage = lazy(() => import('./pages/organizer/OrganizerRevenuePage'));
const OrganizerHelpPage = lazy(() => import('./pages/organizer/OrganizerHelpPage'));

const AdminOverview = lazy(() => import('./pages/admin/AdminOverview'));
const AdminEventsPage = lazy(() => import('./pages/admin/AdminEventsPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminApplicationsPage = lazy(() => import('./pages/admin/AdminApplicationsPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'));
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function RouteLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-[#6366F1]" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoader />}>
      <Routes>
        {/* Public Marketplace & Auth */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/explore" element={<EventsPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:id" element={<EventDetailsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Attendee Portal (Light Lavender Theme with Purple Sidebar) */}
        <Route element={<ProtectedRoute allowedRoles={['attendee', 'organizer', 'admin']} />}>
          <Route path="/attendee" element={<AttendeeLayout />}>
            <Route index element={<Navigate to="/attendee/dashboard" replace />} />
            <Route path="dashboard" element={<AttendeeOverview />} />
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="tickets" element={<MyTicketsPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="calendar" element={<AttendeeCalendarPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="become-organizer" element={<BecomeOrganizerPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<ProfilePage />} />
          </Route>

          {/* Legacy /dashboard alias */}
          <Route path="/dashboard" element={<AttendeeLayout />}>
            <Route index element={<AttendeeOverview />} />
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="tickets" element={<MyTicketsPage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="calendar" element={<AttendeeCalendarPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="become-organizer" element={<BecomeOrganizerPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<ProfilePage />} />
          </Route>
        </Route>

        {/* Organizer Studio (Almost-Black & Dark Navy with Neon Purple Glow) */}
        <Route element={<ProtectedRoute allowedRoles={['organizer', 'admin']} />}>
          <Route path="/organizer" element={<OrganizerLayout />}>
            <Route index element={<Navigate to="/organizer/dashboard" replace />} />
            <Route path="dashboard" element={<OrganizerOverview />} />
            <Route path="events" element={<OrganizerEventsPage />} />
            <Route path="create-event" element={<EventFormPage />} />
            <Route path="events/new" element={<EventFormPage />} />
            <Route path="events/:id/edit" element={<EventFormPage />} />
            <Route path="tickets" element={<OrganizerTicketsPage />} />
            <Route path="attendees" element={<OrganizerAttendeesPage />} />
            <Route path="scanner" element={<QrScannerPage />} />
            <Route path="analytics" element={<OrganizerAnalyticsPage />} />
            <Route path="revenue" element={<OrganizerRevenuePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="settings" element={<ProfilePage />} />
            <Route path="help" element={<OrganizerHelpPage />} />
          </Route>
        </Route>

        {/* Admin Console (Deep Navy + Dark Blue Cards + Magenta & Cyan) */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminOverview />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="organizers" element={<AdminApplicationsPage />} />
            <Route path="applications" element={<AdminApplicationsPage />} />
            <Route path="events" element={<AdminEventsPage />} />
            <Route path="approvals" element={<AdminEventsPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="payments" element={<AdminPaymentsPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            <Route path="settings" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
