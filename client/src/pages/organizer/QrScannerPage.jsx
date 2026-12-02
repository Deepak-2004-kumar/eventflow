import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Html5Qrcode } from 'html5-qrcode';
import { motion } from 'framer-motion';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  QrCode,
  Keyboard,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import PageTransition from '../../components/effects/PageTransition';
import GradientText from '../../components/effects/GradientText';
import AnimatedCounter from '../../components/effects/AnimatedCounter';

export default function QrScannerPage() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selectedEventId, setSelectedEventId] = useState('');
  const [gate, setGate] = useState('Main Entrance');
  const [manualCode, setManualCode] = useState('');
  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanHistory, setScanHistory] = useState([]);

  const scannerRef = useRef(null);
  const lastScannedRef = useRef({ code: '', ts: 0 });

  const { data: events = [] } = useQuery({
    queryKey: ['organizer-events'],
    queryFn: async () => (await api.get('/organizer/events')).data.data.events,
  });

  const { data: attendees = [] } = useQuery({
    queryKey: ['organizer-attendees', selectedEventId],
    queryFn: async () =>
      (
        await api.get('/organizer/attendees', {
          params: selectedEventId ? { eventId: selectedEventId } : {},
        })
      ).data.data.attendees,
  });

  const totalScanned = attendees.filter((a) => a.ticket_status === 'checked_in').length;
  const remainingAttendees = attendees.filter((a) => a.ticket_status === 'valid').length;

  const checkInMutation = useMutation({
    mutationFn: (payload) => api.post('/organizer/check-in', payload),
    onSuccess: (res) => {
      const { ticket, meta } = res.data.data;
      toast.success(res.data.message);
      setScanHistory((prev) => [
        {
          id: Date.now(),
          status: 'success',
          code: ticket.ticket_code,
          holder: ticket.holder_name,
          event: meta.event_title,
          tier: meta.ticket_type_name,
          message: res.data.message,
          time: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 14),
      ]);
      queryClient.invalidateQueries({ queryKey: ['organizer-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['organizer-attendees'] });
    },
    onError: (err, variables) => {
      const msg = getErrorMessage(err);
      const errCode = err?.response?.data?.code;
      toast.error(msg);
      setScanHistory((prev) => [
        {
          id: Date.now(),
          status: errCode === 'DUPLICATE_CHECK_IN' ? 'duplicate' : 'invalid',
          code: variables.qr_payload,
          message: msg,
          time: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 14),
      ]);
    },
  });

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setScanning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    try {
      const html5Qr = new Html5Qrcode('ef-qr-reader');
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          const now = Date.now();
          if (
            decodedText === lastScannedRef.current.code &&
            now - lastScannedRef.current.ts < 3500
          ) {
            return;
          }
          lastScannedRef.current = { code: decodedText, ts: now };
          checkInMutation.mutate({
            qr_payload: decodedText,
            ...(selectedEventId ? { event_id: selectedEventId } : {}),
            scan_method: 'qr_camera',
            gate,
          });
        },
        () => {}
      );
      setScanning(true);
    } catch (err) {
      setCameraError(
        err?.message ||
          'Unable to access camera. Allow camera permissions or use manual ticket verification below.'
      );
      setScanning(false);
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    const trimmed = manualCode.trim();
    checkInMutation.mutate({
      qr_payload: trimmed,
      ...(selectedEventId ? { event_id: selectedEventId } : {}),
      scan_method: trimmed.startsWith('EF1:') ? 'qr_camera' : 'manual_code',
      gate,
    });
    setManualCode('');
  };

  return (
    <PageTransition className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-white">
          QR Gate <GradientText variant="cyan-blue">Scanner</GradientText>
        </h1>
        <p className="text-sm text-slate-400">
          Cryptographic pass verification with animated laser scanning and duplicate prevention.
        </p>
      </div>

      {/* Live Attendance Stats */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400">Checked-In Tickets</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-emerald-400">
              <AnimatedCounter value={totalScanned} />
            </p>
          </div>
          <ShieldCheck className="h-9 w-9 text-emerald-400" />
        </div>
        <div className="card flex items-center justify-between p-5">
          <div>
            <p className="text-xs font-semibold uppercase text-slate-400">Remaining Attendees</p>
            <p className="mt-1 font-display text-3xl font-extrabold text-cyan-300">
              <AnimatedCounter value={remainingAttendees} />
            </p>
          </div>
          <Users className="h-9 w-9 text-cyan-400" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="card space-y-4 p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Scope to Event
                </label>
                <select
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="input-field mt-1"
                >
                  <option value="">All My Events</option>
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">Check-In Gate</label>
                <input
                  type="text"
                  value={gate}
                  onChange={(e) => setGate(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
            </div>

            {/* Gradient Border Scanner Viewport + Animated Laser Line */}
            <div className="rounded-[22px] bg-gradient-to-r from-[#6366F1] via-[#8B5CF6] to-[#06B6D4] p-[2px] shadow-glow">
              <div className="relative overflow-hidden rounded-[20px] bg-[#070B14] p-5 text-center text-white">
                <div className="relative mx-auto max-w-sm overflow-hidden rounded-xl">
                  <div id="ef-qr-reader" />
                  {scanning && (
                    <div className="animate-scan-laser pointer-events-none absolute left-4 right-4 h-0.5 bg-gradient-to-r from-transparent via-[#06B6D4] to-transparent shadow-[0_0_12px_#06B6D4]" />
                  )}
                </div>

                {!scanning && (
                  <div className="relative py-10">
                    <div className="animate-scan-laser pointer-events-none absolute left-10 right-10 h-0.5 bg-gradient-to-r from-transparent via-[#8B5CF6] to-transparent opacity-60" />
                    <QrCode className="mx-auto h-12 w-12 text-cyan-300" />
                    <p className="mt-3 text-sm font-bold text-white">
                      Align Ticket QR Inside Frame
                    </p>
                    <p className="mx-auto mt-1 max-w-xs text-xs text-slate-400">
                      Start the camera scanner or paste a signed QR payload / ticket code below.
                    </p>
                  </div>
                )}

                {cameraError && (
                  <p className="mt-3 rounded-xl bg-rose-500/20 p-3 text-xs text-rose-200">
                    {cameraError}
                  </p>
                )}

                <div className="mt-4 flex justify-center">
                  {scanning ? (
                    <button type="button" onClick={stopCamera} className="btn-danger">
                      <CameraOff className="h-4 w-4" /> Stop Camera
                    </button>
                  ) : (
                    <button type="button" onClick={startCamera} className="btn-primary">
                      <Camera className="h-4 w-4" /> Start Camera Scanner
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Manual Fallback */}
            <form onSubmit={handleManualSubmit} className="border-t border-white/10 pt-4">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Keyboard className="h-3.5 w-3.5 text-cyan-300" />
                Manual Verification (Ticket Code or Signed QR Payload)
              </label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="EF-TKT-XXXXXXXX or EF1:..."
                  className="input-field font-mono text-xs"
                />
                <button type="submit" disabled={checkInMutation.isPending} className="btn-primary shrink-0">
                  Verify & Check In
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Animated Verification Feed */}
        <div className="lg:col-span-5">
          <div className="card p-5">
            <h2 className="font-display text-lg font-bold text-white">Live Verification Log</h2>
            <p className="text-xs text-slate-400">
              Real-time validation responses from the check-in API.
            </p>

            <div className="mt-4 space-y-3">
              {scanHistory.length === 0 ? (
                <p className="rounded-xl border border-dashed border-white/15 py-10 text-center text-xs text-slate-400">
                  No scans recorded yet in this session.
                </p>
              ) : (
                scanHistory.map((item) => {
                  const isSuccess = item.status === 'success';
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`rounded-xl border p-3.5 ${
                        isSuccess
                          ? 'border-emerald-500/40 bg-emerald-500/15'
                          : 'border-rose-500/40 bg-rose-500/15'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {isSuccess ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
                          )}
                          <span
                            className={`text-xs font-bold ${
                              isSuccess ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                          >
                            {isSuccess
                              ? `Valid Pass: ${item.holder}`
                              : item.status === 'duplicate'
                              ? 'Already Used'
                              : 'Invalid Ticket'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">{item.time}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-200">{item.message}</p>
                      <p className="mt-1 truncate font-mono text-[11px] text-slate-400">{item.code}</p>
                    </motion.div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
