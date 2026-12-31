export type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  price: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export type BookableServiceSummary = Pick<
  Service,
  "id" | "name" | "duration_minutes" | "price"
>;

export type SelectableServiceItem = Pick<
  Service,
  "id" | "name" | "description" | "duration_minutes" | "price"
>;

export type ServicePayload = {
  name: string;
  duration_minutes: number;
  price: number;
  is_active: boolean;
};
