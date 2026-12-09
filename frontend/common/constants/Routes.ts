/**
 * Route path constants.
 * Use these for navigation to keep URLs consistent.
 */

export const HOME_PAGE = "/";
export const LOGIN_PAGE = "/login";
export const SET_PASSWORD = "/set-password";
export const RESET_PASSWORD = "/reset-password";
export const ACCOUNT_SETUP = "/account-setup";
export const AGENT_INTAKE = "/agent-intake";
export const AGENT_DASH = "/agent-dash";
export const AGENT_DASH_PROFILE = "/agent-dash/profile";
export const AGENT_DASH_CLIENTS = "/agent-dash/clients";
export const AGENT_DASH_CLIENT = (id: string) => `/agent-dash/clients/${id}`;
export const AGENT_DASH_AGENTS = "/agent-dash/agents";
export const AGENT_DASH_AGENT = (id: string) => `/agent-dash/agents/${id}`;
export const AGENT_DASH_AGENTS_NEW = "/agent-dash/agents/new";
export const AGENT_DASH_SEARCH = "/agent-dash/search";
export const AGENT_DASH_REFERRAL = (id: string) =>
  `/agent-dash/referrals/${id}`;
export const REFERRAL_FORM = "/referral-form";
export const DONATION_REQUESTS = "/donation-request";
export const DONATION_REQUEST = (id: string) => `/donation-request/${id}`;
export const REFERRAL_REQUESTS = "/client-referrals";
export const REFERRAL_REQUEST = (id: string) => `${REFERRAL_REQUESTS}/${id}`;
export const ADMIN_DONORS = "/admin/donors";
export const ADMIN_DONOR = (id: string) => `/admin/donors/${id}`;
export const ROUTES_SCHEDULING = "/routes-scheduling";
export const MANAGE_ADMINS = "/manage-admins";
