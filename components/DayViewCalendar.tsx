import React from 'react';
import { Booking, FieldType } from '../types';
import { toMinutes, getFieldLabel } from '../utils/booking';

interface DayViewCalendarProps {
  bookings: Booking[];
  onSelectTime: (startTime: string) => void;
  onSelectBooking: (booking: Booking) => void;
  suggestedSlots: string[];
}

const DayViewCalendar: React.FC<DayViewCalendarProps> = ({ bookings, onSelectTime, onSelectBooking, suggestedSlots }) => {
    const hours = Array.from({ length: 16 }, (_, i) => i + 8); // 8 AM to 11 PM (23:00)
    const dayStartMinutes = 8 * 60;
    const pixelsPerHour = 64; // Corresponds to h-16 in Tailwind

    const getFieldColor = (type: FieldType): string => {
        switch(type) {
            case FieldType.Small: return 'bg-green-200 border-green-400 text-green-800';
            case FieldType.LargeQuarter: return 'bg-blue-200 border-blue-400 text-blue-800';
            case FieldType.LargeHalf: return 'bg-yellow-200 border-yellow-400 text-yellow-800';
            case FieldType.LargeFull: return 'bg-red-200 border-red-400 text-red-800';
            default: return 'bg-gray-200 border-gray-400 text-gray-800';
        }
    };

    return (
        <div className="relative bg-white p-4 rounded-xl shadow-lg">
            {/* Hour markers and clickable slots */}
            {hours.map(hour => {
                const timeString = `${String(hour).padStart(2, '0')}:00`;
                const isSuggested = suggestedSlots.includes(timeString);
                return (
                    <div key={hour} className="relative h-16 border-t border-slate-200">
                        <span className="absolute -top-3 left-2 text-xs text-slate-400 bg-white px-1">
                           {timeString}
                        </span>
                        <div 
                            className={`absolute left-16 right-4 h-full cursor-pointer group ${isSuggested ? 'suggestion-highlight' : ''}`}
                            onClick={() => onSelectTime(timeString)}
                        >
                            <div className="w-full h-full opacity-0 group-hover:bg-indigo-50 transition-opacity rounded-lg"></div>
                        </div>
                    </div>
                );
            })}
            {/* Render bookings */}
            {bookings.map(booking => {
                const top = ((toMinutes(booking.start_time) - dayStartMinutes) / 60) * pixelsPerHour;
                const height = ((toMinutes(booking.end_time) - toMinutes(booking.start_time)) / 60) * pixelsPerHour;
                return (
                    <div 
                        key={booking.id} 
                        onClick={() => onSelectBooking(booking)} 
                        className={`absolute left-16 right-4 p-2 rounded-lg border cursor-pointer overflow-hidden ${getFieldColor(booking.field_type)}`}
                        style={{ top: `${top}px`, height: `${height}px` }}
                    >
                        <p className="font-bold text-sm truncate">{getFieldLabel(booking)}</p>
                        <p className="text-xs truncate">{booking.user_name}</p>
                        <p className="text-xs truncate">{booking.start_time} - {booking.end_time}</p>
                    </div>
                );
            })}
        </div>
    );
};

export default DayViewCalendar;