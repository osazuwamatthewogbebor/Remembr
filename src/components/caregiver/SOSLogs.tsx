import { useState } from "react";
import { AlertCircle, CheckCircle2, Car, X } from "lucide-react";
import { ActiveAlert, RideRequest } from "../../types";

interface SOSLogsProps {
  sosLogs: ActiveAlert[];
  activeAlert: ActiveAlert | null | undefined;
  rideRequests: RideRequest[];
  onClearAlert: () => Promise<void>;
  onApproveRide: (id: string, message: string) => Promise<void>;
  onRejectRide: (id: string) => Promise<void>;
}

export default function SOSLogs({
  sosLogs,
  activeAlert,
  rideRequests,
  onClearAlert,
  onApproveRide,
  onRejectRide,
}: SOSLogsProps) {
  const [rideMessages, setRideMessages] = useState<Record<string, string>>({});

  return (
    <div id="caregiver-sos-tab" className="space-y-6 animate-fadeIn">
      <div className="select-none">
        <h3 className="text-xs font-bold tracking-wider text-stone-400 uppercase">
          Emergency SOS Alert History
        </h3>
        <p className="text-[11px] text-stone-500">Track and respond to immediate patient help signals and geofence alerts.</p>
      </div>

      {activeAlert ? (
        <div className="bg-rose-50 border-2 border-rose-500 rounded-2xl p-4 shadow-sm flex flex-col gap-3 animate-pulse">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shrink-0">
              <AlertCircle size={18} />
            </div>
            <div>
              <span className="text-[9px] font-extrabold tracking-wider uppercase text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                ACTIVE EMERGENCY
              </span>
              <h4 className="font-display font-extrabold text-rose-950 text-sm mt-1 leading-snug">
                {activeAlert.message}
              </h4>
              <p className="text-stone-700 text-xs mt-0.5">
                Location: <span className="underline select-all text-stone-900 font-semibold">{activeAlert.location || "Surulere, Lagos"}</span> • Triggered at {activeAlert.timestamp}
              </p>
            </div>
          </div>
          <button
            onClick={onClearAlert}
            className="w-full py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
          >
            I've Responded & Solved It ✓
          </button>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 select-none">
          <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
            <CheckCircle2 size={18} />
          </div>
          <div>
            <h4 className="font-display font-bold text-emerald-900 text-sm">All Secure & Safe</h4>
            <p className="text-stone-500 text-xs mt-0.5">No active patient distress alerts at this moment.</p>
          </div>
        </div>
      )}

      {rideRequests && rideRequests.length > 0 && (
        <div className="space-y-3">
          <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Ride Requests</span>
          {rideRequests.map((req) => (
            <div
              key={req.id}
              className={`rounded-2xl p-4 border shadow-sm flex flex-col gap-3 transition-all ${
                req.status === "pending"
                  ? "bg-amber-50 border-amber-200"
                  : req.status === "approved"
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-stone-50 border-stone-200"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  req.provider === "Uber" ? "bg-black text-white" : "bg-lime-600 text-white"
                }`}>
                  <Car size={18} />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-extrabold tracking-wider uppercase bg-white/60 px-1.5 py-0.5 rounded">
                      {req.provider}
                    </span>
                    <span className={`text-[9px] font-extrabold tracking-wider uppercase px-1.5 py-0.5 rounded ${
                      req.status === "pending"
                        ? "bg-amber-100 text-amber-700"
                        : req.status === "approved"
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-stone-200 text-stone-600"
                    }`}>
                      {req.status}
                    </span>
                  </div>
                  <h4 className="font-display font-bold text-stone-900 text-sm mt-1 leading-snug">
                    Ride to {req.destination}
                  </h4>
                  <p className="text-stone-500 text-xs mt-0.5">
                    Requested at {req.timestamp}
                  </p>
                  {req.caregiverMessage && (
                    <p className="text-stone-600 text-xs mt-1 italic">
                      Message: "{req.caregiverMessage}"
                    </p>
                  )}
                  {req.rideUrl && (
                    <a
                      href={req.rideUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 underline mt-1 inline-block"
                    >
                      Open {req.provider} →
                    </a>
                  )}
                </div>
              </div>

              {req.status === "pending" && (
                <div className="flex flex-col gap-2 mt-1">
                  <textarea
                    placeholder="Add a message for your loved one (e.g. 'Hey mama, I'm coming to get you')..."
                    value={rideMessages[req.id] || ""}
                    onChange={(e) => setRideMessages(prev => ({ ...prev, [req.id]: e.target.value }))}
                    className="w-full bg-white border border-stone-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-amber-500 resize-none"
                    rows={2}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => onApproveRide(req.id, rideMessages[req.id] || "")}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 size={14} />
                      Approve & Book
                    </button>
                    <button
                      onClick={() => onRejectRide(req.id)}
                      className="flex-1 py-2 bg-stone-200 hover:bg-stone-300 text-stone-700 font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1"
                    >
                      <X size={14} />
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="space-y-3">
        <span className="text-xs font-bold text-stone-400 uppercase tracking-wider block">Past Alerts History</span>
        {(!sosLogs || sosLogs.length === 0) ? (
          <div className="text-center py-8 text-stone-400 text-xs bg-white rounded-2xl border border-stone-200/60 shadow-inner">
            No previous emergency distress calls logged.
          </div>
        ) : (
          <div className="space-y-3">
            {sosLogs.map((log, index) => (
              <div
                key={index}
                className="rounded-2xl p-4 border shadow-sm flex flex-col gap-2.5 transition-all bg-white border-stone-200/80"
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                      log.resolved ? "bg-stone-100 text-stone-600" : "bg-rose-100 text-rose-700 font-black animate-bounce"
                    }`}>
                      🚨
                    </div>
                    <div>
                      <h4 className="font-display font-extrabold text-stone-900 text-xs leading-tight">
                        {log.message}
                      </h4>
                      <span className="text-[10px] text-stone-400 block mt-0.5">
                        {log.timestamp}
                      </span>
                    </div>
                  </div>

                  {log.resolved ? (
                    <span className="text-stone-500 text-[9px] font-extrabold bg-stone-100 border border-stone-200 px-2 py-0.5 rounded-full flex items-center gap-0.5 shrink-0">
                      Resolved at {log.resolvedAt || "N/A"}
                    </span>
                  ) : (
                    <span className="text-rose-700 text-[9px] font-black bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-full flex items-center gap-0.5 shrink-0 animate-pulse">
                      Active Distress
                    </span>
                  )}
                </div>

                {log.location && (
                  <div className="text-[11px] text-stone-600 bg-stone-50 p-2 rounded-xl border border-stone-100/60 flex items-center justify-between">
                    <span className="truncate">📍 Location: {log.location}</span>
                    <a
                      href={`https://maps.google.com/?q=${encodeURIComponent(log.location)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-amber-800 font-bold hover:underline shrink-0 pl-2 text-[10px]"
                    >
                      View Map
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
