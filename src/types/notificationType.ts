export type BookingCreatedMetadata = {
  client_name: string;
  booking_date: string; // "YYYY-MM-DD"
  start_time: string; // "HH:MM"
  end_time: string; // "HH:MM"
  total_price: number;
  service_names: string[];
  notes: string | null;
};

export type NotificationType = "booking_created";

export type AdminNotification = {
  id: string;
  type: NotificationType;
  entity_type: "booking";
  entity_id: string;
  metadata: BookingCreatedMetadata;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
};
