export const normalizeOrderFieldValue = (value) => {
  if (value === undefined || value === null) return "";
  return String(value).trim().toLowerCase();
};

export const buildOrderStatusPatchPayload = ({
  status,
  paymentStatus,
  initialStatus,
  initialPaymentStatus,
}) => {
  const payload = {};
  const nextStatus = normalizeOrderFieldValue(status);
  const origStatus = normalizeOrderFieldValue(initialStatus);
  const nextPayment = normalizeOrderFieldValue(paymentStatus);
  const origPayment = normalizeOrderFieldValue(initialPaymentStatus);

  if (nextStatus && nextStatus !== origStatus) {
    payload.status = nextStatus;
  }

  if (nextPayment && nextPayment !== origPayment) {
    payload.payment_status = nextPayment;
  }

  return payload;
};

export const sanitizeOrderStatusPatchPayload = (payload) => {
  const cleanPayload = {};
  const normalizedStatus = normalizeOrderFieldValue(payload?.status);
  const normalizedPaymentStatus = normalizeOrderFieldValue(
    payload?.payment_status
  );

  if (normalizedStatus) {
    cleanPayload.status = normalizedStatus;
  }
  if (normalizedPaymentStatus) {
    cleanPayload.payment_status = normalizedPaymentStatus;
  }

  return cleanPayload;
};

export const canUpdateOrderStatus = (order) => {
  if (!order || typeof order !== "object") return false;
  const status = normalizeOrderFieldValue(order.status);
  const paymentStatus = normalizeOrderFieldValue(order.payment_status);
  return !(status === "delivered" && paymentStatus === "paid");
};
