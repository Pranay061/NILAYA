import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, ShieldCheck, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { useAuth } from '../../contexts/AuthContext';

const studentSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Minimum 6 characters'),
  mobile: z.string().min(10, 'Valid mobile number required'),
  inviteCode: z.string().min(4, 'Hostel invitation code is required'),
  gender: z.string().min(1),
  courseOrOccupation: z.string().optional(),
  institution: z.string().optional(),
  parentName: z.string().optional(),
  parentMobile: z.string().optional(),
});

const wardenSchema = z.object({
  fullName: z.string().min(2, 'Warden name is required'),
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Minimum 6 characters'),
  phone: z.string().min(10, 'Valid contact number required'),
  hostelName: z.string().min(3, 'Hostel / PG name is required'),
  hostelAddress: z.string().min(5, 'Hostel address is required'),
  defaultMonthlyFee: z.coerce.number().min(500, 'Enter valid monthly fee'),
});

export function RegisterPage() {
  const [accountType, setAccountType] = useState('student');
  const [submitting, setSubmitting] = useState(false);
  const { registerStudent, registerWarden } = useAuth();
  const navigate = useNavigate();

  const studentForm = useForm({
    resolver: zodResolver(studentSchema),
    defaultValues: { gender: 'Male', inviteCode: 'NILAYA-2026' },
  });

  const wardenForm = useForm({
    resolver: zodResolver(wardenSchema),
    defaultValues: { defaultMonthlyFee: 7500 },
  });

  const handleStudentSubmit = async (values) => {
    setSubmitting(true);
    try {
      await registerStudent(values);
      toast.success('Welcome to NILAYA! Student account created.');
      navigate('/student/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleWardenSubmit = async (values) => {
    setSubmitting(true);
    try {
      const { hostel } = await registerWarden(values);
      toast.success(`Hostel "${hostel.name}" created! Invite Code: ${hostel.inviteCode}`);
      navigate('/warden/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl">
        <div className="text-center mb-6">
          <Link to="/" className="inline-block">
            <BrandLogo />
          </Link>
          <h1 className="mt-4 text-2xl font-extrabold text-navy-900">Create your NILAYA Account</h1>
          <p className="mt-1 text-sm text-slate-600">
            Join an existing hostel as a resident or register a new hostel organization.
          </p>
        </div>

        {/* Role Selector */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <button
            type="button"
            onClick={() => setAccountType('student')}
            className={`flex items-center justify-center gap-2 rounded-2xl border p-3.5 text-sm font-bold transition-all ${
              accountType === 'student'
                ? 'border-brand-600 bg-brand-50 text-brand-700 shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <UserPlus className="h-4 w-4" />
            Student Registration
          </button>
          <button
            type="button"
            onClick={() => setAccountType('warden')}
            className={`flex items-center justify-center gap-2 rounded-2xl border p-3.5 text-sm font-bold transition-all ${
              accountType === 'warden'
                ? 'border-navy-800 bg-navy-900 text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Hostel / Warden Setup
          </button>
        </div>

        <div className="card-surface p-6 sm:p-8">
          {accountType === 'student' ? (
            <form onSubmit={studentForm.handleSubmit(handleStudentSubmit)} className="space-y-4">
              <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3 text-xs text-brand-800 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-brand-600" />
                <span>
                  Students join using a Warden-issued invite code (Demo code: <strong>NILAYA-2026</strong>).
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Full Name *</label>
                  <input className="input-field" placeholder="Riya Verma" {...studentForm.register('fullName')} />
                  {studentForm.formState.errors.fullName && (
                    <p className="mt-1 text-xs text-rose-600">{studentForm.formState.errors.fullName.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-text">Hostel Invite Code *</label>
                  <input
                    className="input-field uppercase font-semibold"
                    placeholder="NILAYA-2026"
                    {...studentForm.register('inviteCode')}
                  />
                  {studentForm.formState.errors.inviteCode && (
                    <p className="mt-1 text-xs text-rose-600">{studentForm.formState.errors.inviteCode.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Email *</label>
                  <input type="email" className="input-field" placeholder="student@email.com" {...studentForm.register('email')} />
                  {studentForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-rose-600">{studentForm.formState.errors.email.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-text">Password *</label>
                  <input type="password" className="input-field" placeholder="Min 6 chars" {...studentForm.register('password')} />
                  {studentForm.formState.errors.password && (
                    <p className="mt-1 text-xs text-rose-600">{studentForm.formState.errors.password.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Mobile Number *</label>
                  <input className="input-field" placeholder="+91 98765 43210" {...studentForm.register('mobile')} />
                  {studentForm.formState.errors.mobile && (
                    <p className="mt-1 text-xs text-rose-600">{studentForm.formState.errors.mobile.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-text">Gender</label>
                  <select className="input-field" {...studentForm.register('gender')}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Course / Occupation</label>
                  <input className="input-field" placeholder="B.Tech / Software Engineer" {...studentForm.register('courseOrOccupation')} />
                </div>
                <div>
                  <label className="label-text">College / Company</label>
                  <input className="input-field" placeholder="Institution name" {...studentForm.register('institution')} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Parent / Guardian Name</label>
                  <input className="input-field" placeholder="Guardian full name" {...studentForm.register('parentName')} />
                </div>
                <div>
                  <label className="label-text">Parent / Guardian Mobile</label>
                  <input className="input-field" placeholder="+91 ..." {...studentForm.register('parentMobile')} />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5">
                {submitting ? 'Creating Student Account...' : 'Join Hostel as Student'}
              </button>
            </form>
          ) : (
            <form onSubmit={wardenForm.handleSubmit(handleWardenSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Warden / Admin Name *</label>
                  <input className="input-field" placeholder="Full name" {...wardenForm.register('fullName')} />
                  {wardenForm.formState.errors.fullName && (
                    <p className="mt-1 text-xs text-rose-600">{wardenForm.formState.errors.fullName.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-text">Contact Phone *</label>
                  <input className="input-field" placeholder="+91 98450 11223" {...wardenForm.register('phone')} />
                  {wardenForm.formState.errors.phone && (
                    <p className="mt-1 text-xs text-rose-600">{wardenForm.formState.errors.phone.message}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Work Email *</label>
                  <input type="email" className="input-field" placeholder="warden@hostel.com" {...wardenForm.register('email')} />
                  {wardenForm.formState.errors.email && (
                    <p className="mt-1 text-xs text-rose-600">{wardenForm.formState.errors.email.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-text">Password *</label>
                  <input type="password" className="input-field" placeholder="Min 6 chars" {...wardenForm.register('password')} />
                  {wardenForm.formState.errors.password && (
                    <p className="mt-1 text-xs text-rose-600">{wardenForm.formState.errors.password.message}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="label-text">Hostel / PG Name *</label>
                <input className="input-field" placeholder="e.g., Sunrise Men's PG" {...wardenForm.register('hostelName')} />
                {wardenForm.formState.errors.hostelName && (
                  <p className="mt-1 text-xs text-rose-600">{wardenForm.formState.errors.hostelName.message}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="label-text">Hostel Address *</label>
                  <input className="input-field" placeholder="Street, Area, City" {...wardenForm.register('hostelAddress')} />
                  {wardenForm.formState.errors.hostelAddress && (
                    <p className="mt-1 text-xs text-rose-600">{wardenForm.formState.errors.hostelAddress.message}</p>
                  )}
                </div>
                <div>
                  <label className="label-text">Default Fee (₹) *</label>
                  <input type="number" className="input-field" {...wardenForm.register('defaultMonthlyFee')} />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 bg-navy-900 hover:bg-navy-800">
                {submitting ? 'Setting up Hostel...' : 'Create Hostel & Warden Account'}
              </button>
            </form>
          )}

          <p className="mt-6 text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:text-brand-700">
              Sign in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
