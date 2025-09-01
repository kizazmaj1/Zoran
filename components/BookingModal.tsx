
import React, { useState, useEffect, useMemo } from 'react';
import { Booking, FieldType, NewBooking, User } from '../types';
import { hasConflict } from '../utils/booking';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newBooking: NewBooking) => Promise<boolean>;
  initialData: { date: string; startTime: string } | null;
  user: User;
  existingBookings: Booking[];
}

const BookingModal: React.FC<BookingModalProps> = ({ isOpen, onClose, onSave, initialData, user, existingBookings }) => {
    const [fieldType, setFieldType] = useState<FieldType>(FieldType.LargeQuarter);
    const [fieldIndex, setFieldIndex] = useState(0);
    const [endTime, setEndTime] = useState('');
    const [message, setMessage] = useState('');
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen && initialData) {
            const startHour = parseInt(initialData.startTime.split(':')[0], 10);
            const endHour = startHour < 23 ? startHour + 1 : 23;
            setEndTime(`${String(endHour).padStart(2, '0')}:00`);
            setFieldType(FieldType.LargeQuarter); 
            setFieldIndex(0); 
            setMessage(''); 
            setIsSaving(false);
        }
    }, [isOpen, initialData]);

    const computedPrice = useMemo(() => {
        if (!fieldType || !initialData?.startTime || !endTime) return 0;
        const baseRates: { [key in FieldType]: number } = {
            [FieldType.LargeFull]: 80,
            [FieldType.LargeHalf]: 45,
            [FieldType.LargeQuarter]: 25,
            [FieldType.Small]: 40
        };
        const [sh, sm] = initialData.startTime.split(':').map(Number);
        const [eh, em] = endTime.split(':').map(Number);
        if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return 0;
        const duration = (eh + em / 60) - (sh + sm / 60);
        if (duration <= 0) return 0;
        let multiplier = 1;
        const startHour = sh + sm / 60;
        if (startHour >= 18) multiplier = 1.3;
        else if (startHour >= 12) multiplier = 1.1;
        return Math.round(baseRates[fieldType] * multiplier * duration * 100) / 100;
    }, [fieldType, initialData, endTime]);

    const handleSave = async () => {
        if (!initialData) return;
        setMessage('');
        if (computedPrice <= 0) {
            setMessage('Krajnje vreme mora biti posle početnog.');
            return;
        }
        const newBooking: NewBooking = {
            date: initialData.date,
            start_time: initialData.startTime,
            end_time: endTime,
            field_type: fieldType,
            field_index: Number(fieldIndex),
            user_name: user.name,
            contact: user.contact,
            price: computedPrice
        };
        if (existingBookings.some(b => hasConflict(newBooking, b))) {
            setMessage('Konflikt termina! Izaberite drugo vreme ili teren.');
            return;
        }
        
        setIsSaving(true);
        const success = await onSave(newBooking);
        setIsSaving(false);

        if (!success) {
            setMessage("Došlo je do greške prilikom čuvanja. Pokušajte ponovo.");
        }
    };

    const fieldIndexOptions = useMemo(() => {
        if (fieldType === FieldType.LargeQuarter) return [0, 1, 2, 3];
        if (fieldType === FieldType.LargeHalf) return [0, 1];
        return [];
    }, [fieldType]);

    if (!isOpen || !initialData) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg relative animate-fade-in-up">
                <h3 className="text-2xl font-bold text-indigo-700 mb-4">Nova Rezervacija</h3>
                <div className="space-y-4">
                    <p className="bg-indigo-50 p-3 rounded-md text-indigo-800"><strong>Datum:</strong> {new Date(initialData.date + 'T00:00:00').toLocaleDateString('sr-RS')} | <strong>Početak:</strong> {initialData.startTime}</p>
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Kraj</label><input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} required className="w-full px-3 py-2 border border-slate-300 rounded-md" /></div>
                    <div><label className="block text-sm font-medium text-slate-700 mb-1">Vrsta terena</label><select value={fieldType} onChange={e => { setFieldType(e.target.value as FieldType); setFieldIndex(0); }} className="w-full px-3 py-2 border border-slate-300 rounded-md"><option value={FieldType.LargeQuarter}>Veliki teren (1/4)</option><option value={FieldType.LargeHalf}>Veliki teren (1/2)</option><option value={FieldType.LargeFull}>Veliki teren (ceo)</option><option value={FieldType.Small}>Mali teren</option></select></div>
                    {fieldIndexOptions.length > 0 && (<div><label className="block text-sm font-medium text-slate-700 mb-1">Deo terena</label><select value={fieldIndex} onChange={e => setFieldIndex(Number(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-md">{fieldIndexOptions.map(i => <option key={i} value={i}>{i + 1}</option>)}</select></div>)}
                    <div className="text-center bg-indigo-50 p-3 rounded-md"><span className="text-sm font-medium text-slate-700">Procenjena cena:</span><p className="text-2xl font-bold text-indigo-600">{computedPrice.toFixed(2)} RSD</p></div>
                    {message && <p className="text-sm text-center font-semibold p-2 rounded-md bg-red-100 text-red-800">{message}</p>}
                    <div className="flex justify-end gap-3 pt-4">
                        <button onClick={onClose} disabled={isSaving} className="px-4 py-2 bg-slate-200 text-slate-800 font-semibold rounded-lg hover:bg-slate-300 disabled:opacity-50">Otkaži</button>
                        <button onClick={handleSave} disabled={isSaving} className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed">{isSaving ? 'Čuvanje...' : 'Sačuvaj'}</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default BookingModal;
