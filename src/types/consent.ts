/** Trạng thái consent trả về trong response đăng nhập (`data.consent`). */
export type ConsentInfo = {
  required?: boolean;
  enforcement_enabled?: boolean;
  has_accepted_current?: boolean;
  required_policy_version?: string;
  accepted_policy_version?: string | null;
  accepted_at?: string | null;
  server_date?: string;
  server_time?: string;
};

/** Nội dung policy hiện hành — `GET /consent/policy`. */
export type ConsentPolicy = {
  id: number;
  policy_code: string;
  version: string;
  locale: string;
  title: string;
  intro: string;
  content: string;
  acknowledgement_text: string;
  image_url: string | null;
  content_format: string;
  content_sha256: string;
  effective_at: string;
  server_date: string;
  server_time: string;
};

/** Payload `POST /consent/accept`. */
export type AcceptConsentPayload = {
  policy_version: string;
  policy_hash: string;
  accepted: boolean;
  accepted_name: string;
  client_platform: 'web';
};
