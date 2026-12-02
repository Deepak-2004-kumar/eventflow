import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import EventCard from '../../components/events/EventCard';
import EmptyState from '../../components/ui/EmptyState';

export default function FavoritesPage() {
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['my-favorites'],
    queryFn: async () => (await api.get('/events/user/favorites')).data.data.events,
  });

  const toggleFav = useMutation({
    mutationFn: (id) => api.post(`/events/${id}/favorite`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-favorites'] }),
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-navy-950">Saved Events</h1>
        <p className="text-sm text-slate-500">Events you bookmarked for later.</p>
      </div>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-72 animate-pulse bg-slate-100" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved events"
          description="Tap the heart icon on any event card to bookmark it here."
          action={
            <Link to="/events" className="btn-primary">
              Explore Events
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((ev) => (
            <EventCard key={ev.id} event={ev} onToggleFavorite={(id) => toggleFav.mutate(id)} />
          ))}
        </div>
      )}
    </div>
  );
}
