import { useMemo, useState } from 'react';
import { BedDouble, Edit3, Plus, Trash2, UserPlus, UserMinus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { useHostelData } from '../../contexts/DataContext';
import {
  allocateStudentToRoom,
  createRoom,
  deleteVacantRoom,
  removeStudentFromRoom,
  updateRoom,
} from '../../services/roomService';
import { Modal } from '../../components/ui/Modal';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { EmptyState } from '../../components/ui/EmptyState';
import { ROOM_TYPES } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatters';

const BED_LETTERS = ['Bed A', 'Bed B', 'Bed C', 'Bed D', 'Bed E', 'Bed F'];

export function WardenRooms() {
  const { hostel, isDemo } = useAuth();
  const { rooms, students } = useHostelData();

  const [floorFilter, setFloorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [roomForm, setRoomForm] = useState({
    roomNumber: '',
    floor: '1st Floor',
    roomType: 'Double Sharing',
    totalCapacity: 2,
    monthlyRent: 8500,
    manualMaintenance: false,
  });
  const [savingRoom, setSavingRoom] = useState(false);

  const [allocModalRoom, setAllocModalRoom] = useState(null);
  const [allocStudentId, setAllocStudentId] = useState('');
  const [allocBed, setAllocBed] = useState('Bed A');
  const [allocating, setAllocating] = useState(false);

  const [confirmDeleteRoom, setConfirmDeleteRoom] = useState(null);

  const floors = useMemo(() => Array.from(new Set(rooms.map((r) => r.floor))), [rooms]);

  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (floorFilter !== 'all' && r.floor !== floorFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      return true;
    });
  }, [rooms, floorFilter, statusFilter]);

  const openAddRoom = () => {
    setEditingRoom(null);
    setRoomForm({
      roomNumber: '',
      floor: '1st Floor',
      roomType: 'Double Sharing',
      totalCapacity: 2,
      monthlyRent: hostel?.defaultMonthlyFee || 8000,
      manualMaintenance: false,
    });
    setRoomModalOpen(true);
  };

  const openEditRoom = (room) => {
    setEditingRoom(room);
    setRoomForm({
      roomNumber: room.roomNumber,
      floor: room.floor,
      roomType: room.roomType,
      totalCapacity: room.totalCapacity,
      monthlyRent: room.monthlyRent,
      manualMaintenance: Boolean(room.manualMaintenance || room.status === 'Maintenance'),
    });
    setRoomModalOpen(true);
  };

  const handleSaveRoom = async (e) => {
    e.preventDefault();
    if (!roomForm.roomNumber.trim()) {
      toast.error('Room number is required.');
      return;
    }
    setSavingRoom(true);
    try {
      const payload = {
        ...roomForm,
        totalCapacity: Number(roomForm.totalCapacity),
        monthlyRent: Number(roomForm.monthlyRent),
        status: roomForm.manualMaintenance ? 'Maintenance' : undefined,
      };
      if (editingRoom) {
        await updateRoom(editingRoom.id, payload, isDemo);
        toast.success(`Updated Room ${roomForm.roomNumber}`);
      } else {
        await createRoom(hostel.id, payload, isDemo);
        toast.success(`Created Room ${roomForm.roomNumber}`);
      }
      setRoomModalOpen(false);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingRoom(false);
    }
  };

  const openAllocateModal = (room) => {
    const occupants = students.filter((s) => s.roomId === room.id && s.accountStatus === 'Active');
    const usedBeds = new Set(occupants.map((o) => o.bedNumber));
    const freeBed =
      BED_LETTERS.slice(0, room.totalCapacity).find((b) => !usedBeds.has(b)) || 'Bed A';
    setAllocBed(freeBed);
    setAllocStudentId('');
    setAllocModalRoom(room);
  };

  const handleAllocate = async (e) => {
    e.preventDefault();
    if (!allocStudentId || !allocModalRoom) return;
    setAllocating(true);
    try {
      await allocateStudentToRoom(
        {
          hostelId: hostel.id,
          studentId: allocStudentId,
          roomId: allocModalRoom.id,
          bedNumber: allocBed,
        },
        isDemo
      );
      toast.success(`Allocated ${allocBed} in Room ${allocModalRoom.roomNumber}`);
      setAllocModalRoom(null);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAllocating(false);
    }
  };

  const handleVacateBed = async (stu) => {
    try {
      await removeStudentFromRoom({ hostelId: hostel.id, studentId: stu.id }, isDemo);
      toast.success(`Vacated ${stu.fullName} from Room ${stu.roomNumber}`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteRoom = async () => {
    if (!confirmDeleteRoom) return;
    try {
      await deleteVacantRoom(confirmDeleteRoom.id, isDemo);
      toast.success(`Deleted Room ${confirmDeleteRoom.roomNumber}`);
      setConfirmDeleteRoom(null);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const eligibleStudents = students.filter(
    (s) => s.accountStatus === 'Active' && s.roomId !== allocModalRoom?.id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Room & Bed Management</h1>
          <p className="text-sm text-slate-600">
            Visual bed occupancy, room capacity enforcement, and instant resident transfers.
          </p>
        </div>
        <button type="button" onClick={openAddRoom} className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Room
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={floorFilter}
          onChange={(e) => setFloorFilter(e.target.value)}
          className="input-field w-auto min-w-[150px]"
        >
          <option value="all">All Floors</option>
          {floors.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="input-field w-auto min-w-[180px]"
        >
          <option value="all">All Room Statuses</option>
          <option value="Available">Available</option>
          <option value="Partially Occupied">Partially Occupied</option>
          <option value="Fully Occupied">Fully Occupied</option>
          <option value="Maintenance">Maintenance</option>
        </select>
      </div>

      {filteredRooms.length === 0 ? (
        <EmptyState
          icon={BedDouble}
          title="No rooms match your filter"
          description="Add a new room or adjust the floor/status filter."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredRooms.map((room) => {
            const occupants = students.filter(
              (s) => s.roomId === room.id && s.accountStatus === 'Active'
            );
            const bedSlots = BED_LETTERS.slice(0, room.totalCapacity);

            return (
              <div key={room.id} className="card-surface p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-extrabold text-navy-900">
                          Room {room.roomNumber}
                        </h3>
                        <StatusBadge value={room.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {room.floor} • {room.roomType} • {formatCurrency(room.monthlyRent)}/mo
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditRoom(room)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                        title="Edit Room"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {room.occupiedBeds === 0 && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteRoom(room)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete Vacant Room"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Occupancy bar */}
                  <div className="mt-4">
                    <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                      <span>
                        {room.occupiedBeds} / {room.totalCapacity} Beds Occupied
                      </span>
                      <span className="text-emerald-700">{room.availableBeds} Available</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          room.status === 'Maintenance'
                            ? 'bg-orange-400'
                            : room.availableBeds === 0
                              ? 'bg-brand-600'
                              : 'bg-teal-500'
                        }`}
                        style={{
                          width: `${
                            room.totalCapacity > 0
                              ? Math.min(100, (room.occupiedBeds / room.totalCapacity) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Bed slots */}
                  <div className="mt-4 space-y-2">
                    {bedSlots.map((bedLabel) => {
                      const resident = occupants.find((o) => o.bedNumber === bedLabel);
                      return (
                        <div
                          key={bedLabel}
                          className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs border ${
                            resident
                              ? 'border-slate-200 bg-slate-50'
                              : 'border-dashed border-emerald-300 bg-emerald-50/40'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-navy-900">{bedLabel}: </span>
                            {resident ? (
                              <span className="text-slate-700">{resident.fullName}</span>
                            ) : (
                              <span className="text-emerald-700 font-medium">Vacant Bed</span>
                            )}
                          </div>
                          {resident && (
                            <button
                              type="button"
                              onClick={() => handleVacateBed(resident)}
                              className="text-slate-400 hover:text-rose-600 p-1"
                              title="Remove from bed"
                            >
                              <UserMinus className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={room.availableBeds === 0 || room.status === 'Maintenance'}
                    onClick={() => openAllocateModal(room)}
                    className="btn-secondary w-full py-2 text-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {room.status === 'Maintenance'
                      ? 'Under Maintenance'
                      : room.availableBeds === 0
                        ? 'Room Full'
                        : 'Assign / Transfer Student'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add/Edit Room Modal */}
      <Modal
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title={editingRoom ? `Edit Room ${editingRoom.roomNumber}` : 'Add New Room'}
      >
        <form onSubmit={handleSaveRoom} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-text">Room Number *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., 304"
                value={roomForm.roomNumber}
                onChange={(e) => setRoomForm({ ...roomForm, roomNumber: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Floor *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., 3rd Floor"
                value={roomForm.floor}
                onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="label-text">Room Type</label>
              <select
                className="input-field"
                value={roomForm.roomType}
                onChange={(e) => setRoomForm({ ...roomForm, roomType: e.target.value })}
              >
                {ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Bed Capacity *</label>
              <input
                type="number"
                min={1}
                max={6}
                className="input-field"
                value={roomForm.totalCapacity}
                onChange={(e) => setRoomForm({ ...roomForm, totalCapacity: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Monthly Rent (₹)</label>
              <input
                type="number"
                className="input-field"
                value={roomForm.monthlyRent}
                onChange={(e) => setRoomForm({ ...roomForm, monthlyRent: e.target.value })}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 pt-1">
            <input
              type="checkbox"
              checked={roomForm.manualMaintenance}
              onChange={(e) => setRoomForm({ ...roomForm, manualMaintenance: e.target.checked })}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            Mark room as Under Maintenance (blocks new allocations)
          </label>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setRoomModalOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={savingRoom} className="btn-primary">
              {savingRoom ? 'Saving...' : editingRoom ? 'Update Room' : 'Create Room'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Bed Allocation Modal */}
      <Modal
        open={Boolean(allocModalRoom)}
        onClose={() => setAllocModalRoom(null)}
        title={`Assign Bed in Room ${allocModalRoom?.roomNumber}`}
        subtitle="Select a resident and an available bed slot."
      >
        <form onSubmit={handleAllocate} className="space-y-4">
          <div>
            <label className="label-text">Select Student *</label>
            <select
              required
              className="input-field"
              value={allocStudentId}
              onChange={(e) => setAllocStudentId(e.target.value)}
            >
              <option value="">Choose resident...</option>
              {eligibleStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.registrationNumber}) —{' '}
                  {s.roomNumber ? `Currently Rm ${s.roomNumber}` : 'Unassigned'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-text">Bed Slot *</label>
            <select
              className="input-field"
              value={allocBed}
              onChange={(e) => setAllocBed(e.target.value)}
            >
              {BED_LETTERS.slice(0, allocModalRoom?.totalCapacity || 2).map((b) => {
                const taken = students.some(
                  (s) =>
                    s.roomId === allocModalRoom?.id &&
                    s.bedNumber === b &&
                    s.accountStatus === 'Active'
                );
                return (
                  <option key={b} value={b} disabled={taken}>
                    {b} {taken ? '(Occupied)' : '(Available)'}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setAllocModalRoom(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={allocating} className="btn-primary">
              {allocating ? 'Assigning...' : 'Confirm Allocation'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDeleteRoom)}
        onClose={() => setConfirmDeleteRoom(null)}
        onConfirm={handleDeleteRoom}
        title="Delete Vacant Room"
        message={`Delete Room ${confirmDeleteRoom?.roomNumber}? Only vacant rooms can be deleted.`}
        confirmLabel="Delete Room"
      />
    </div>
  );
}
