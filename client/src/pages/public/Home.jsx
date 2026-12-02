import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/effects/PageTransition';
import RevealSection from '../../components/effects/RevealSection';
import HeroSection from '../../components/home/HeroSection';
import FeaturedEvents from '../../components/home/FeaturedEvents';
import PopularCategories from '../../components/home/PopularCategories';
import Statistics from '../../components/home/Statistics';
import Newsletter from '../../components/home/Newsletter';

export default function Home() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: statsData } = useQuery({
    queryKey: ['public-stats'],
    queryFn: async () => (await api.get('/public/stats')).data.data.stats,
  });

  const { data: categoriesData = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/events/categories')).data.data.categories,
  });

  const { data: eventsData = [], isLoading: eventsLoading } = useQuery({
    queryKey: ['home-featured-events'],
    queryFn: async () => {
      const res = await api.get('/events?limit=4&sort=popular');
      return res.data.data.events || [];
    },
  });

  const favMutation = useMutation({
    mutationFn: (eventId) => api.post(`/events/${eventId}/favorite`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['home-featured-events'] }),
    onError: (err) => toast.error(getErrorMessage(err, 'Sign in to save events')),
  });

  const handleFavorite = (eventId) => {
    if (!isAuthenticated) {
      toast.info('Please sign in to save favorite events.');
      return;
    }
    favMutation.mutate(eventId);
  };

  return (
    <PageTransition className="bg-[#07051A]">
      <HeroSection stats={statsData} />

      <RevealSection>
        <FeaturedEvents
          events={eventsData}
          isLoading={eventsLoading}
          onToggleFavorite={handleFavorite}
        />
      </RevealSection>

      <RevealSection>
        <PopularCategories dbCategories={categoriesData} />
      </RevealSection>

      <RevealSection>
        <Statistics stats={statsData} />
      </RevealSection>

      <RevealSection>
        <Newsletter />
      </RevealSection>
    </PageTransition>
  );
}
