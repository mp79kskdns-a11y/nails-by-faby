'use client';

import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Loader2, Check, User, Phone } from 'lucide-react';

export default function BookingPage() {
  // Data State
  const [services, setServices] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  
  // Selection State
  const [selectedService, setSelectedService] = useState<any>(null);
  const [selectedStaff, setSelectedStaff] = useState<any>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  
  // Client Details State
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  
  // App State
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // 1. Fetch Data
  useEffect(() => {
    async function fetchData() {
      const { data: sData } = await supabase.from('services').select('*');
      const { data: stData } = await supabase.from('staff').select('*');
      if (sData) setServices(sData);
      if (stData) setStaff(stData);
      setLoading(false);
    }
    fetchData();
  }, []);

  // 2. Time Slots
  const timeSlots = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

  // 3. Handle Booking (FIXED)
  async function handleBooking() {
    if (!selectedService || !selectedStaff || !selectedDate || !selectedTime || !clientName || !clientPhone) return;
    setSubmitting(true);
    setErrorMsg('');

    try {
      // A. Find or Create Client
      let { data: client } = await supabase.from('clients').select('id').eq('phone', clientPhone).single();
      
      if (!client) {
        const { data: newClient, error: clientError } = await supabase
          .from('clients')
          .insert({ full_name: clientName, phone: clientPhone })
          .select()
          .single();
        if (clientError) throw clientError;
        client = newClient;
      }

      // *** THE FIX IS HERE: We confirm client exists ***
      if (!client) throw new Error("Could not verify client account.");

      // B. Create Appointment
      const startTime = new Date(`${selectedDate}T${selectedTime}:00`);
      const endTime = new Date(startTime.getTime() + selectedService.duration_minutes * 60000);

      const { data: appointment, error: bookingError } = await supabase
        .from('appointments')
        .insert({
          client_id: client.id, // Now TS knows this is safe
          staff_id: selectedStaff.id,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          total_price: selectedService.base_price
        })
        .select()
        .single();

      if (bookingError) {
        if (bookingError.message.includes('conflicts')) throw new Error('This time slot is already taken.');
        throw bookingError;
      }

      // C. Add Service Item
      await supabase.from('appointment_items').insert({
        appointment_id: appointment.id,
        item_type: 'service',
        item_id: selectedService.id,
        price_at_booking: selectedService.base_price
      });

      setSuccess(true);

    } catch (err: any) {
      setErrorMsg(err.message || 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50 p-6">
        <div className="text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-green-800">Confirmed!</h2>
          <p className="text-green-700 mt-2">Thanks {clientName}, see you on {selectedDate}.</p>
          <button onClick={() => window.location.reload()} className="mt-6 text-green-600 font-bold hover:underline">Book Another</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 flex justify-center font-sans">
      <div className="max-w-lg w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        
        <div className="bg-black text-white p-6 text-center">
          <h1 className="text-2xl font-bold">Nails by Fab</h1>
          <p className="text-gray-400 text-sm">Online Booking</p>
        </div>

        <div className="p-6 space-y-8">
          
          {/* 1. Service */}
          <section>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">1. Service</h3>
            <div className="grid gap-3">
              {loading ? <Loader2 className="animate-spin" /> : services.map((s) => (
                <div key={s.id} onClick={() => setSelectedService(s)} className={`p-4 border rounded-xl cursor-pointer flex justify-between ${selectedService?.id === s.id ? 'border-black bg-gray-50 ring-1 ring-black' : 'hover:border-gray-300'}`}>
                  <div><span className="font-bold block">{s.name}</span><span className="text-xs text-gray-500">{s.duration_minutes}m</span></div>
                  <span className="font-bold">£{s.base_price}</span>
                </div>
              ))}
            </div>
          </section>

          {/* 2. Staff & Date */}
          {selectedService && (
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
               <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">2. Technician</h3>
               <div className="flex gap-2 mb-6">
                {staff.map((st) => (
                  <button key={st.id} onClick={() => setSelectedStaff(st)} className={`flex-1 py-3 rounded-lg text-sm font-bold border ${selectedStaff?.id === st.id ? 'bg-black text-white border-black' : 'bg-white hover:bg-gray-50'}`}>{st.name}</button>
                ))}
               </div>

               <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">3. Date & Time</h3>
               <div className="space-y-4">
                   <input type="date" className="w-full p-3 border rounded-lg outline-none focus:ring-2 focus:ring-black" onChange={(e) => setSelectedDate(e.target.value)} />
                   {selectedDate && (
                     <div className="grid grid-cols-3 gap-2">
                       {timeSlots.map(time => (
                         <button key={time} onClick={() => setSelectedTime(time)} className={`py-2 text-sm font-medium rounded border ${selectedTime === time ? 'bg-black text-white border-black' : 'hover:border-gray-400'}`}>{time}</button>
                       ))}
                     </div>
                   )}
               </div>
            </section>
          )}

          {/* 3. Details */}
          {selectedTime && (
            <section className="animate-in fade-in slide-in-from-bottom-4 duration-500">
               <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">4. Your Details</h3>
               <div className="space-y-3">
                 <div className="relative">
                   <User className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                   <input placeholder="Full Name" className="w-full pl-10 p-3 border rounded-lg" value={clientName} onChange={e => setClientName(e.target.value)} />
                 </div>
                 <div className="relative">
                   <Phone className="absolute left-3 top-3.5 w-5 h-5 text-gray-400" />
                   <input placeholder="Phone Number" className="w-full pl-10 p-3 border rounded-lg" value={clientPhone} onChange={e => setClientPhone(e.target.value)} />
                 </div>
               </div>
            </section>
          )}

          {errorMsg && <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg text-center">{errorMsg}</div>}

          <div className="pt-4 border-t border-dashed flex justify-between items-center">
            <div><p className="text-xs text-gray-500 font-bold uppercase">Total</p><p className="text-3xl font-extrabold">£{selectedService ? selectedService.base_price : '0.00'}</p></div>
            <button onClick={handleBooking} disabled={submitting || !clientPhone} className="bg-pink-600 hover:bg-pink-700 text-white px-8 py-3 rounded-xl font-bold shadow-lg disabled:opacity-50 transition-all flex items-center gap-2">
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />} {submitting ? 'Booking...' : 'Confirm'}
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}