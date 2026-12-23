export const STORAGE_KEYS = {
  JOB_PREFIX: "job_",
  JOB_INDEX: "job_index",
};

export const JOB_STATUSES = [
  "saved",
  "applied",
  "in_process",
  "technical_test",
  "interview",
  "offer",
  "rejected",
  "discarded",
];

// Centralized labels make future i18n / language toggle straightforward
export const STATUS_LABELS = {
  saved: "Saved",
  applied: "Applied",
  in_process: "In Process",
  technical_test: "Technical Test",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  discarded: "Discarded",
};

export const DEFAULT_STATUS = "applied";