import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Modal from "../../components/Modal";
import AdminServiceCard from "../../components/AdminServiceCard";
import EmptyStateCard from "../../components/EmptyStateCard";
import { AdminServiceCardSkeleton, Skeleton } from "../../components/Skeleton";
import ServiceForm from "../../components/ServiceForm";
import { supabase } from "../../lib/supabase";
import type { Service, ServicePayload } from "../../types/serviceType";

export const ADMIN_SERVICES_QUERY_KEY = ["admin", "services"] as const;

export async function fetchAdminServices(): Promise<Service[]> {
  const { data, error } = await supabase
    .from("services")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export default function AdminServices() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);

  const { data: services = [], isLoading: loading } = useQuery({
    queryKey: ADMIN_SERVICES_QUERY_KEY,
    queryFn: fetchAdminServices,
    staleTime: 1000 * 60 * 5,
  });

  const activeCount = services.filter((s) => s.is_active).length;

  const handleOpenAdd = () => {
    setEditingService(null);
    setIsOpen(true);
  };

  const handleOpenEdit = (service: Service) => {
    setEditingService(service);
    setIsOpen(true);
  };

  const handleCloseModal = () => {
    setIsOpen(false);
    setEditingService(null);
  };

  const handleSave = async (payload: ServicePayload) => {
    if (editingService) {
      const { data, error } = await supabase
        .from("services")
        .update(payload)
        .eq("id", editingService.id)
        .select()
        .single();

      if (!error && data) {
        queryClient.setQueryData<Service[]>(
          ADMIN_SERVICES_QUERY_KEY,
          (prev = []) =>
            prev.map((s) => (s.id === editingService.id ? data : s)),
        );
        handleCloseModal();
      }
      return;
    }

    const { data, error } = await supabase
      .from("services")
      .insert(payload)
      .select()
      .single();

    if (!error && data) {
      queryClient.setQueryData<Service[]>(
        ADMIN_SERVICES_QUERY_KEY,
        (prev = []) => [...prev, data],
      );
      handleCloseModal();
    }
  };

  const handleToggleActive = async (service: Service) => {
    const nextActive = !service.is_active;

    if (
      !nextActive &&
      !window.confirm(
        `Hide "${service.name}"? Clients won't be able to book it until you activate it again.`,
      )
    ) {
      return;
    }

    const { error } = await supabase
      .from("services")
      .update({ is_active: nextActive })
      .eq("id", service.id);

    if (!error) {
      queryClient.setQueryData<Service[]>(
        ADMIN_SERVICES_QUERY_KEY,
        (prev = []) =>
          prev.map((s) =>
            s.id === service.id ? { ...s, is_active: nextActive } : s,
          ),
      );
    }
  };

  const handleDelete = async (service: Service) => {
    if (!window.confirm(`Delete "${service.name}"? This cannot be undone.`)) {
      return;
    }

    const { error } = await supabase
      .from("services")
      .delete()
      .eq("id", service.id);

    if (!error) {
      queryClient.setQueryData<Service[]>(
        ADMIN_SERVICES_QUERY_KEY,
        (prev = []) => prev.filter((s) => s.id !== service.id),
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="admin-heading">Services</h1>
          {loading ? (
            <Skeleton className="h-4 w-28 mt-1" />
          ) : (
            <p className="text-muted text-sm mt-0.5 tabular-nums">
              {activeCount} active · {services.length} total
            </p>
          )}
        </div>
        <button className="btn-primary text-sm" onClick={handleOpenAdd}>
          + Add Service
        </button>
      </div>

      <Modal
        isOpen={isOpen}
        onClose={handleCloseModal}
        title={editingService ? "Edit Service" : "New Service"}
      >
        <ServiceForm
          initialValues={editingService}
          onSubmit={handleSave}
          onCancel={handleCloseModal}
        />
      </Modal>

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading services">
          <span className="sr-only">Loading services...</span>
          {[1, 2, 3, 4].map((n) => (
            <AdminServiceCardSkeleton key={n} />
          ))}
        </div>
      ) : services.length === 0 ? (
        <EmptyStateCard message='No services yet. Click "+ Add Service" to add your first one.' />
      ) : (
        <div className="space-y-3">
          {services.map((service) => (
            <AdminServiceCard
              key={service.id}
              service={service}
              onEdit={handleOpenEdit}
              onToggleActive={handleToggleActive}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
