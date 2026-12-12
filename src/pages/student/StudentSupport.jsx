import { Link } from 'react-router-dom';
import { LifeBuoy, Mail, MapPin, PhoneCall, PlusCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

export function StudentSupport() {
  const { hostel } = useAuth();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Help & Support</h1>
        <p className="text-sm text-slate-600">
          Hostel emergency contacts, warden desk timings, and quick answers.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-brand-600" />
            Warden & Hostel Desk
          </h2>
          <div className="space-y-3 text-sm text-slate-700">
            <p className="flex items-center gap-2.5">
              <PhoneCall className="h-4 w-4 text-teal-600" />
              <span><strong>Phone:</strong> {hostel?.contactPhone || '—'}</span>
            </p>
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-brand-600" />
              <span><strong>Email:</strong> {hostel?.contactEmail || '—'}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-rose-500 mt-0.5 shrink-0" />
              <span><strong>Address:</strong> {hostel?.address || '—'}</span>
            </p>
          </div>
          <Link to="/student/raise-complaint" className="btn-primary w-full mt-2">
            <PlusCircle className="h-4 w-4" />
            Raise Maintenance / Support Ticket
          </Link>
        </div>

        <div className="card-surface p-6 space-y-3">
          <h2 className="text-base font-bold text-navy-900">Frequently Asked Questions</h2>
          <div className="space-y-3 text-xs text-slate-600">
            <div>
              <p className="font-bold text-navy-900">How do I submit my monthly rent payment?</p>
              <p className="mt-0.5">
                Transfer via UPI/Bank and click "Upload Payment Proof" under My Fees with your UTR
                reference. Your warden verifies it and updates your receipt.
              </p>
            </div>
            <div>
              <p className="font-bold text-navy-900">Can I change my room or bed myself?</p>
              <p className="mt-0.5">
                No, bed allocations are managed strictly by the Warden to prevent overbooking.
              </p>
            </div>
            <div>
              <p className="font-bold text-navy-900">What if a resolved issue occurs again?</p>
              <p className="mt-0.5">
                Open My Complaints and click "Reopen" on the ticket to notify your warden immediately.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
