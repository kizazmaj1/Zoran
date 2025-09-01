
import { Booking, FieldType, NewBooking } from '../types';

export const toMinutes = (time: string): number => {
    const [h, m] = String(time).split(':').map(Number);
    return h * 60 + (m || 0);
};

export const hasConflict = (newBooking: NewBooking, existingBooking: Booking): boolean => {
    if (newBooking.date !== existingBooking.date) return false;

    const startA = toMinutes(newBooking.start_time);
    const endA = toMinutes(newBooking.end_time);
    const startB = toMinutes(existingBooking.start_time);
    const endB = toMinutes(existingBooking.end_time);

    if (startA >= endA) return false; // Invalid new booking time

    const overlap = startA < endB && startB < endA;
    if (!overlap) return false;

    // Small field conflicts only with other small fields
    if (newBooking.field_type === FieldType.Small && existingBooking.field_type === FieldType.Small) {
        return true;
    }

    // Large field conflict logic
    if (newBooking.field_type.startsWith('large') && existingBooking.field_type.startsWith('large')) {
        // Full field conflicts with any other large field
        if (newBooking.field_type === FieldType.LargeFull || existingBooking.field_type === FieldType.LargeFull) {
            return true;
        }

        // Half field conflicts
        if (newBooking.field_type === FieldType.LargeHalf && existingBooking.field_type === FieldType.LargeHalf) {
            return newBooking.field_index === existingBooking.field_index;
        }

        const quarterToHalfMap: { [key: number]: number } = { 0: 0, 1: 0, 2: 1, 3: 1 };
        if (newBooking.field_type === FieldType.LargeHalf && existingBooking.field_type === FieldType.LargeQuarter) {
            return quarterToHalfMap[existingBooking.field_index] === newBooking.field_index;
        }
        if (newBooking.field_type === FieldType.LargeQuarter && existingBooking.field_type === FieldType.LargeHalf) {
            return quarterToHalfMap[newBooking.field_index] === existingBooking.field_index;
        }

        // Quarter field conflicts
        if (newBooking.field_type === FieldType.LargeQuarter && existingBooking.field_type === FieldType.LargeQuarter) {
            return newBooking.field_index === existingBooking.field_index;
        }
    }

    return false;
};


export const getFieldLabel = (booking: Booking | NewBooking | null): string => {
    if (!booking) return '';
    switch (booking.field_type) {
        case FieldType.LargeQuarter: return `Veliki (1/4 - ${booking.field_index + 1})`;
        case FieldType.LargeHalf: return `Veliki (1/2 - ${booking.field_index + 1})`;
        case FieldType.LargeFull: return 'Veliki (ceo)';
        case FieldType.Small: return 'Mali';
        default: return 'Teren';
    }
};
