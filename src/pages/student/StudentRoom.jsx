import { BedDouble, CheckCircle2, Info, PhoneCall } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { formatCurrency } from '../../utils/formatters';

export function StudentRoom() {
  const { hostel } = useAuth();
  const { myStudent, rooms } = useHostelData();

  const myRoom = rooms.find(
    (r) => r.id === myStudent?.roomId || r.roomNumber === myStudent?.roomNumber
  );

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">My Room & Facilities</h1>
        <p className="text-sm text-slate-600">
          View your current bed allocation, room amenities, and warden contact details.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <BedDouble className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-navy-900">
                  {myRoom ? `Room ${myRoom.roomNumber}` : 'Not Assigned Yet'}
                </h2>
                <p className="text-xs text-slate-500">
                  {myRoom ? `${myRoom.floor} • ${myRoom.roomType}` : 'Contact warden for bed allocation'}
                </p>
              </div>
            </div>
            {myRoom && <StatusBadge value={myRoom.status} />}
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 text-sm">
            <div>
              <p className="text-xs text-slate-500">Assigned Bed</p>
              <p className="font-bold text-navy-900">{myStudent?.bedNumber || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Monthly Rent</p>
              <p className="font-bold text-navy-900">
                {formatCurrency(myRoom?.monthlyRent || myStudent?.monthlyFee || 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Room Capacity</p>
              <p className="font-bold text-navy-900">
                {myRoom ? `${myRoom.occupiedBeds} / ${myRoom.totalCapacity} Beds` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Hostel</p>
              <p className="font-bold text-navy-900 truncate">{hostel?.name}</p>
            </div>
          </div>

          <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-3 text-xs text-brand-800 flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-brand-600" />
            <span>
              Room transfers or bed changes can only be performed by your Hostel Warden. Raise a
              request or contact the warden office for room change requests.
            </span>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card-surface p-6">
            <h3 className="text-sm font-bold text-navy-900 mb-3">Hostel Facilities Included</h3>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {(hostel?.facilities || ['High-Speed Wi-Fi', '24x7 Power Backup', 'RO Drinking Water']).map(
                (fac) => (
                  <li key={fac} className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                    <span>{fac}</span>
                  </li>
                )
              )}
            </ul>
          </div>

          <div className="card-surface p-6 space-y-2">
            <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-brand-600" />
              Hostel Support Contact
            </h3>
            <p className="text-sm text-slate-700">
              <strong>Phone:</strong> {hostel?.contactPhone || '—'}
            </p>
            <p className="text-sm text-slate-700">
              <strong>Email:</strong> {hostel?.contactEmail || '—'}
            </p>
            <p className="text-xs text-slate-500">{hostel?.address}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
