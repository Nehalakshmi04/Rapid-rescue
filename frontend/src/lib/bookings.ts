// Labels and colours for bookings, shared by My bookings and the admin panel.
export const BOOKING_STATUS_STYLE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800',
  confirmed: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  cancelled: 'bg-slate-200 text-slate-700',
  rejected: 'bg-red-100 text-red-800',
};

export const BOOKING_KIND_LABEL: Record<string, string> = {
  consultation: 'Consultation', petService: 'Pet service', vetVisit: 'Vet visit', providerApplication: 'Provider application', contactMessage: 'Contact message',
};

