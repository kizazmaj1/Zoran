
export interface User {
  name: string;
  contact: string;
  loginKey?: number;
}

export enum FieldType {
  LargeQuarter = 'large-quarter',
  LargeHalf = 'large-half',
  LargeFull = 'large-full',
  Small = 'small',
}

export interface Booking {
  id: string;
  date: string;
  start_time: string;
  end_time: string;
  field_type: FieldType;
  field_index: number;
  user_name: string;
  contact: string;
  price: number;
}

export type NewBooking = Omit<Booking, 'id'>;
