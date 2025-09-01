import React from 'react';
import { Booking } from '../types';
import { getFieldLabel } from '../utils/booking';
import { SparklesIcon, TrashIcon } from './icons';

interface BookingDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerateReminder: (booking: Booking) => void;
  onFindPlayers: (booking: Booking) => void;
  onDeleteRequest: (booking: Booking) => void;
  booking: Booking | null;
}

const BookingDetailsModal: React.FC<BookingDetailsModalProps> = ({ isOpen, onClose, onGenerateReminder, onFindPlayers, onDeleteRequest, booking }) => {
    if (!isOpen || !booking) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md relative animate-fade-in-up">
                <h3 className="text-2xl font-bold text-indigo-700 mb-4">Detalji Rezervacije</h3>
                <div className="space-y-3 text-slate-700">
                    <p><strong>Teren:</strong> {getFieldLabel(booking)}</p>
                    <p><strong>Datum:</strong> {new Date(booking.date + 'T00:00:00').toLocaleDateString('sr-RS')}</p>
                    <p><strong>Vreme:</strong> {booking.start_time} - {booking.end_time}</p>
                    <p><strong>Rezervisao:</strong> {booking.user_name}</p>
                    <p><strong>Kontakt:</strong> {booking.contact}</p>
                    <p className="text-xl font-bold text-indigo-600"><strong>Cena:</strong> {booking.price.toFixed(2)} RSD</p>
                </div>
                <div className="mt-6 flex flex-col gap-2">
                    <button onClick={() => onFindPlayers(booking)} className="w-full px-4 py-2 bg-teal-500 text-white font-semibold rounded-lg hover:bg-teal-600 flex items-center justify-center"><SparklesIcon />Potraži saigrače</button>
                    <button onClick={() => onGenerateReminder(booking)} className="w-full px-4 py-2 bg-blue-500 text-white font-semibold rounded-lg hover:bg-blue-600 flex items-center justify-center"><SparklesIcon />Generiši podsetnik</button>
                    <button onClick={() => onDeleteRequest(booking)} className="w-full px-4 py-2 bg-red-500 text-white font-semibold rounded-lg hover:bg-red-600 flex items-center justify-center"><TrashIcon />Obriši Rezervaciju</button>
                    <button onClick={onClose} className="w-full mt-2 px-4 py-2 bg-slate-200 text-slate-800 font-semibold rounded-lg hover:bg-slate-300">Zatvori</button>
                </div>
            </div>
        </div>
    );
};

export default BookingDetailsModal;