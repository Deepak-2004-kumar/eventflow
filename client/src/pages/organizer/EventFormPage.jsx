import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Trash2,
  Upload,
  Save,
  Eye,
  Send,
  Calendar,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import AnimatedPage from '../../components/ui/AnimatedPage';
import { formatCurrency } from '../../utils/format';

const emptyTicket = () => ({
  name: 'General Admission',
  description: '',
  price: 0,
  quantity_total: 100,
  max_per_order: 5,
  is_active: true,
});

function toLocalInputValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 16);
}

const STEPS = [
  { id: 1, label: 'Basic Info & Media' },
  { id: 2, label: 'Schedule & Venue' },
  { id: 3, label: 'Tickets & Pricing' },
  { id: 4, label: 'Preview & Publish' },
];

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [step, setStep] = useState(1);
  const [dragActive, setDragActive] = useState(false);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');

  const [form, setForm] = useState({
    title: '',
    short_description: '',
    description: '',
    category_id: '',
    venue: '',
    address: '',
    city: '',
    country: 'USA',
    is_online: false,
    online_url: '',
    start_time: '',
    end_time: '',
    banner_url: '',
    cancellation_policy: 'Free cancellation up to 24 hours before event start.',
    status: 'pending_approval',
    ticket_types: [emptyTicket()],
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/events/categories')).data.data.categories,
  });

  const { data: existingEvent } = useQuery({
    queryKey: ['edit-event', id],
    queryFn: async () => (await api.get(`/events/${id}`)).data.data.event,
    enabled: isEdit,
  });

  useEffect(() => {
    if (existingEvent) {
      setForm({
        title: existingEvent.title || '',
        short_description: existingEvent.short_description || '',
        description: existingEvent.description || '',
        category_id: existingEvent.category_id || '',
        venue: existingEvent.venue || '',
        address: existingEvent.address || '',
        city: existingEvent.city || '',
        country: existingEvent.country || 'USA',
        is_online: Boolean(existingEvent.is_online),
        online_url: existingEvent.online_url || '',
        start_time: toLocalInputValue(existingEvent.start_time),
        end_time: toLocalInputValue(existingEvent.end_time),
        banner_url: existingEvent.banner_url || '',
        cancellation_policy: existingEvent.cancellation_policy || '',
        status: existingEvent.status || 'draft',
        ticket_types: existingEvent.ticket_types?.length
          ? existingEvent.ticket_types
          : [emptyTicket()],
      });
    } else if (categories.length && !form.category_id) {
      setForm((prev) => ({ ...prev, category_id: categories[0].id }));
    }
  }, [existingEvent, categories]);

  const handleFileSelect = (file) => {
    if (!file) return;
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
  };

  const saveMutation = useMutation({
    mutationFn: async (submitStatus) => {
      if (!form.title || !form.description || !form.venue || !form.city || !form.start_time || !form.end_time) {
        throw new Error('Please complete all required fields across steps.');
      }
      const fd = new FormData();
      fd.append('title', form.title);
      fd.append('short_description', form.short_description || '');
      fd.append('description', form.description);
      fd.append('category_id', form.category_id);
      fd.append('venue', form.venue);
      fd.append('address', form.address || '');
      fd.append('city', form.city);
      fd.append('country', form.country || 'USA');
      fd.append('is_online', String(Boolean(form.is_online)));
      if (form.online_url) fd.append('online_url', form.online_url);
      fd.append('start_time', new Date(form.start_time).toISOString());
      fd.append('end_time', new Date(form.end_time).toISOString());
      fd.append('cancellation_policy', form.cancellation_policy || '');
      fd.append('status', submitStatus);
      if (form.banner_url) fd.append('banner_url', form.banner_url);
      if (bannerFile) fd.append('banner', bannerFile);
      fd.append('ticket_types', JSON.stringify(form.ticket_types));

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      return isEdit ? api.put(`/events/${id}`, fd, config) : api.post('/events', fd, config);
    },
    onSuccess: (res) => {
      toast.success(res.data.message);
      queryClient.invalidateQueries({ queryKey: ['organizer-events'] });
      navigate('/organizer/events');
    },
    onError: (err) => toast.error(getErrorMessage(err)),
  });

  const updateTicket = (index, field, value) => {
    setForm((prev) => {
      const copy = [...prev.ticket_types];
      copy[index] = { ...copy[index], [field]: value };
      return { ...prev, ticket_types: copy };
    });
  };

  const selectedCategoryName =
    categories.find((c) => c.id === form.category_id)?.name || 'Category';

  return (
    <AnimatedPage className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0F172A]">
          {isEdit ? 'Edit Event' : 'Create New Event'}
        </h1>
        <p className="text-sm text-[#64748B]">
          Complete each section, preview your event page, and save as draft or publish.
        </p>
      </div>

      {/* Step Indicators */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`flex items-center gap-2.5 rounded-[14px] border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
              step === s.id
                ? 'border-[#6366F1] bg-indigo-50 text-[#6366F1]'
                : step > s.id
                ? 'border-emerald-200 bg-emerald-50/50 text-emerald-700'
                : 'border-[#E2E8F0] bg-white text-[#64748B]'
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                step === s.id
                  ? 'bg-[#6366F1] text-white'
                  : step > s.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 text-[#64748B]'
              }`}
            >
              {step > s.id ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.id}
            </span>
            <span className="truncate">{s.label}</span>
          </button>
        ))}
      </div>

      {/* Step 1: Basic Info, Description, Category, Banner Upload */}
      {step === 1 && (
        <div className="card space-y-5 p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            1. Basic Information, Category & Banner
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0F172A]">Event Title *</label>
              <input
                type="text"
                required
                minLength={4}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Cloud Native Architecture Summit 2027"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">Event Category *</label>
              <select
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className="input-field mt-1"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">Short Pitch</label>
              <input
                type="text"
                value={form.short_description}
                onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                placeholder="One-line summary for event cards"
                className="input-field mt-1"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Event Description *
              </label>
              <textarea
                required
                rows={4}
                minLength={20}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Share agenda, speakers, and attendee highlights (min 20 chars)..."
                className="input-field mt-1"
              />
            </div>

            {/* Drag and Drop Banner Upload */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0F172A]">
                Event Banner Upload
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleFileSelect(e.dataTransfer.files?.[0]);
                }}
                className={`mt-1.5 flex flex-col items-center justify-center rounded-[16px] border-2 border-dashed p-6 text-center transition ${
                  dragActive
                    ? 'border-[#6366F1] bg-indigo-50/50'
                    : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#6366F1]'
                }`}
              >
                {bannerPreview || form.banner_url ? (
                  <img
                    src={bannerPreview || form.banner_url}
                    alt="Banner preview"
                    className="mb-3 h-36 w-full max-w-md rounded-xl object-cover"
                  />
                ) : (
                  <Upload className="mb-2 h-7 w-7 text-[#6366F1]" />
                )}
                <p className="text-xs font-semibold text-[#0F172A]">
                  Drag and drop an image here, or{' '}
                  <label className="cursor-pointer text-[#6366F1] underline">
                    browse files
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleFileSelect(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </p>
                <p className="mt-1 text-[11px] text-[#64748B]">PNG, JPG, WebP up to 5MB</p>
              </div>
              <input
                type="url"
                value={form.banner_url}
                onChange={(e) => setForm({ ...form, banner_url: e.target.value })}
                placeholder="Or paste an external image URL (https://...)"
                className="input-field mt-2"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={() => setStep(2)} className="btn-primary">
              Next: Date & Venue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Date & Time + Venue Information */}
      {step === 2 && (
        <div className="card space-y-5 p-6">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            2. Date, Time & Venue Information
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">Start Date & Time *</label>
              <input
                type="datetime-local"
                required
                value={form.start_time}
                onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">End Date & Time *</label>
              <input
                type="datetime-local"
                required
                value={form.end_time}
                onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">Venue Name *</label>
              <input
                type="text"
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                placeholder="Moscone West Center"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">City *</label>
              <input
                type="text"
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="San Francisco"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">Street Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="800 Howard St"
                className="input-field mt-1"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0F172A]">Country</label>
              <input
                type="text"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
                className="input-field mt-1"
              />
            </div>
          </div>

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(1)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" onClick={() => setStep(3)} className="btn-primary">
              Next: Ticket Configuration <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Ticket Configuration & Quantity / Pricing */}
      {step === 3 && (
        <div className="card space-y-5 p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              3. Ticket Configuration, Quantity & Pricing
            </h2>
            <button
              type="button"
              onClick={() =>
                setForm((prev) => ({
                  ...prev,
                  ticket_types: [...prev.ticket_types, emptyTicket()],
                }))
              }
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Tier
            </button>
          </div>

          <div className="space-y-4">
            {form.ticket_types.map((tt, idx) => (
              <div key={idx} className="rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-semibold text-[#64748B]">Tier Name</label>
                    <input
                      type="text"
                      required
                      value={tt.name}
                      onChange={(e) => updateTicket(idx, 'name', e.target.value)}
                      className="input-field mt-1"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-[#64748B]">Price ($)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      required
                      value={tt.price}
                      onChange={(e) => updateTicket(idx, 'price', Number(e.target.value))}
                      className="input-field mt-1"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-[#64748B]">Quantity</label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={tt.quantity_total}
                      onChange={(e) => updateTicket(idx, 'quantity_total', Number(e.target.value))}
                      className="input-field mt-1"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-[#64748B]">Max / Order</label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      required
                      value={tt.max_per_order}
                      onChange={(e) => updateTicket(idx, 'max_per_order', Number(e.target.value))}
                      className="input-field mt-1"
                    />
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1">
                    {form.ticket_types.length > 1 && !tt.id && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            ticket_types: prev.ticket_types.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded-xl p-2.5 text-rose-500 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0F172A]">Cancellation Policy</label>
            <input
              type="text"
              value={form.cancellation_policy}
              onChange={(e) => setForm({ ...form, cancellation_policy: e.target.value })}
              className="input-field mt-1"
            />
          </div>

          <div className="flex justify-between">
            <button type="button" onClick={() => setStep(2)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" onClick={() => setStep(4)} className="btn-primary">
              Next: Preview Event <Eye className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Preview Event & Publish / Save Draft */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="relative h-52 bg-[#0F172A]">
              <img
                src={
                  bannerPreview ||
                  form.banner_url ||
                  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80'
                }
                alt="Preview"
                className="h-full w-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 to-transparent" />
              <div className="absolute bottom-5 left-6 right-6 text-white">
                <span className="rounded-full bg-[#6366F1] px-3 py-1 text-xs font-semibold">
                  {selectedCategoryName}
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold">
                  {form.title || 'Untitled Event'}
                </h2>
              </div>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex flex-wrap gap-4 text-xs text-[#64748B]">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-[#6366F1]" />
                  {form.start_time ? new Date(form.start_time).toLocaleString() : 'Start date not set'}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#6366F1]" />
                  {form.venue || 'Venue'}, {form.city || 'City'}
                </span>
              </div>
              <p className="text-sm text-[#64748B]">
                {form.description || 'No description entered yet.'}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {form.ticket_types.map((tt, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs"
                  >
                    <span className="font-bold text-[#0F172A]">
                      {tt.name} ({tt.quantity_total} qty)
                    </span>
                    <span className="font-bold text-[#6366F1]">{formatCurrency(tt.price)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" onClick={() => setStep(3)} className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Back to Tickets
            </button>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate('draft')}
                className="btn-secondary"
              >
                <Save className="h-4 w-4" /> Save Draft
              </button>
              <button
                type="button"
                disabled={saveMutation.isPending}
                onClick={() => saveMutation.mutate('pending_approval')}
                className="btn-primary"
              >
                <Send className="h-4 w-4" />
                {saveMutation.isPending
                  ? 'Submitting...'
                  : isEdit
                  ? 'Save & Publish'
                  : 'Publish Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AnimatedPage>
  );
}
