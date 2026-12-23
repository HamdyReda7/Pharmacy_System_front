import {
  formatPrescriptionDate,
  getPrescriptionStatusMeta,
} from "../../admin/Prescriptions/prescriptionHelpers.js";

export { formatPrescriptionDate, getPrescriptionStatusMeta };

/**
 * Allowed prescription status values accepted by Pharmacist Backend PATCH API:
 * pending | confirmed | delivered | cancelled
 */
export const VERIFIED_PRESCRIPTION_STATUSES = [
  "pending",
  "confirmed",
  "delivered",
  "cancelled",
];

const PHARMACIST_PRESCRIPTION_STATUS_MAP = {
  pending: {
    key: "prescriptionsPage.pharmacistStatusPending",
    badgeClass: "pending",
  },
  confirmed: {
    key: "prescriptionsPage.pharmacistStatusConfirmed",
    badgeClass: "confirmed",
  },
  delivered: {
    key: "prescriptionsPage.statusDelivered",
    badgeClass: "delivered",
  },
  cancelled: {
    key: "prescriptionsPage.pharmacistStatusCancelled",
    badgeClass: "cancelled",
  },
};

export const getPharmacistPrescriptionStatusMeta = (status, t) => {
  const normalized = normalizePrescriptionStatus(status);
  const mapped = PHARMACIST_PRESCRIPTION_STATUS_MAP[normalized];
  if (mapped) {
    return { label: t(mapped.key), badgeClass: mapped.badgeClass };
  }
  return getPrescriptionStatusMeta(status, t);
};

export const normalizePrescriptionStatus = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim().toLowerCase();
};

export const isVerifiedPrescriptionStatus = (status) =>
  VERIFIED_PRESCRIPTION_STATUSES.includes(normalizePrescriptionStatus(status));

export const buildPrescriptionStatusPayload = ({ status, pharmacistNotes }) => {
  const normalizedStatus = normalizePrescriptionStatus(status);
  const trimmedNotes =
    pharmacistNotes !== undefined && pharmacistNotes !== null
      ? String(pharmacistNotes).trim()
      : "";

  return {
    status: normalizedStatus,
    pharmacist_notes: trimmedNotes,
  };
};

export const mergeUpdatedPrescription = (existing, updated, fallbackPayload) => {
  const base = existing || {};
  const next = updated && typeof updated === "object" ? updated : {};

  return {
    ...base,
    ...next,
    status: next.status ?? fallbackPayload?.status ?? base.status,
    pharmacist_notes:
      next.pharmacist_notes !== undefined
        ? next.pharmacist_notes
        : fallbackPayload?.pharmacist_notes ?? base.pharmacist_notes,
    reviewer: next.reviewer ?? base.reviewer,
    reviewed_at: next.reviewed_at ?? base.reviewed_at,
  };
};
