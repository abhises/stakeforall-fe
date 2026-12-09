import type {
  AdminHours,
  ArchivedHours,
  ProjectLogEntry,
  TaskDetail,
  TaskInput,
  TaskStatus,
  BlogImage,
  AdminBlogMeta,
  AdminBlogPost,
  AdminBlogRow,
  BlogCard,
  BlogPostFull,
  BlogPostInput,
  PublicConcept,
  PublicConceptDetail,
  PublicProjectCard,
  Activity,
  NotificationPage,
  Page,
  AdminExpense,
  AdminMember,
  AdminOverview,
  AdminStartup,
  Application,
  CoopDocument,
  CoopEvent,
  InvestorRoom,
  Offer,
  PartnerReport,
  PermissionsView,
  PermRole,
  Proof,
  PublicStartup,
  SearchHit,
  SearchType,
  SeatRequest,
  Tool,
  Workspace,
  CapTable,
  Expense,
  HelpRequest,
  Kudos,
  LedgerEntry,
  MemberCard,
  Payout,
  Pitch,
  PitchDetail,
  PitchInput,
  LearningFilters,
  LearningPost,
  LearningPostDetail,
  ProjectDetail,
  ProjectListItem,
  Proposal,
  Session,
  Wallet,
} from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Errors that belong to one request field, keyed by field name, so forms can show them under that input. */
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** The per-field errors of a failed call, or {} when the error isn't about specific fields. */
export const fieldErrors = (err: unknown): Record<string, string> => (err instanceof ApiError ? err.fields : {});

/** All calls send the session cookie. A 401 means "not logged in". */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: { "content-type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Is stakeforall-be running?");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const issues = (body?.issues ?? []) as { path: string; message: string }[];
    const fields: Record<string, string> = {};
    for (const i of issues) fields[i.path] ??= i.message;
    if (typeof body?.field === "string") fields[body.field] = body.error;
    const detail = issues.length ? `: ${issues.map((i) => `${i.path} ${i.message}`).join(", ")}` : "";
    throw new ApiError(res.status, `${body?.error ?? `Request failed (${res.status})`}${detail}`, fields);
  }
  return body as T;
}

const post = <T>(path: string, data?: unknown) =>
  request<T>(path, { method: "POST", body: data === undefined ? undefined : JSON.stringify(data) });
const patch = <T>(path: string, data: unknown) => request<T>(path, { method: "PATCH", body: JSON.stringify(data) });
const put = <T>(path: string, data: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(data) });
const del = (path: string) => request<void>(path, { method: "DELETE" });
/** offset/limit query fields for paged lists. */
const pg = (offset: number, limit: number) => ({ offset: String(offset), limit: String(limit) });

const qs = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1])).toString();
  return s ? `?${s}` : "";
};

export const api = {
  // public
  publicTeam: () =>
    request<{ id: string; name: string; initials: string; funTitle: string; linkedinUrl: string | null; avatarUrl: string | null }[]>("/public/team"),
  stats: () => request<{ startups: number; inSprint: number; companies: number; members: number }>("/public/stats"),
  apply: (data: { kind: "member" | "startup"; name: string; email: string; skills: string[]; idea: string; url?: string; contact_me_by_fax_only?: string }) =>
    post<{ id: string }>("/public/applications", data),

  // auth
  login: (email: string, password: string, remember: boolean) => post<Session>("/auth/login", { email, password, remember }),
  logout: () => post<void>("/auth/logout"),
  me: () => request<Session>("/auth/me"),

  // projects
  projects: (offset = 0, limit = 20) => request<Page<ProjectListItem>>(`/projects${qs(pg(offset, limit))}`),
  project: (slug: string) => request<ProjectDetail>(`/projects/${slug}`),
  requestChannelAccess: (slug: string, discordUsername: string) => post<void>(`/projects/${slug}/channel-request`, { discordUsername }),
  joinProject: (slug: string, weeklyHours: number) => post<ProjectDetail>(`/projects/${slug}/join`, { weeklyHours }),
  leaveProject: (slug: string) => post<ProjectDetail>(`/projects/${slug}/leave`),
  setStage: (slug: string, stage: string, milestoneTitle?: string) =>
    post<ProjectDetail>(`/projects/${slug}/stage`, { stage, milestoneTitle }),
  voteContinuation: (slug: string, cont: boolean) => post<ProjectDetail>(`/projects/${slug}/continuation-votes`, { continue: cont }),
  addTask: (slug: string, data: TaskInput) => post<ProjectDetail>(`/projects/${slug}/tasks`, data),
  task: (slug: string, taskId: string) => request<TaskDetail>(`/projects/${slug}/tasks/${taskId}`),
  updateTask: (slug: string, taskId: string, data: Partial<TaskInput> & { status?: TaskStatus; archived?: boolean }) =>
    patch<ProjectDetail>(`/projects/${slug}/tasks/${taskId}`, data),
  bulkTasks: (slug: string, ids: string[], action: "todo" | "in_progress" | "done" | "backlog" | "tasks" | "archive" | "restore" | "delete") =>
    post<ProjectDetail>(`/projects/${slug}/tasks/bulk`, { ids, action }),
  commentOnTask: (slug: string, taskId: string, body: string) => post<unknown>(`/projects/${slug}/tasks/${taskId}/comments`, { body }),
  deleteTask: (slug: string, taskId: string) => request<ProjectDetail>(`/projects/${slug}/tasks/${taskId}`, { method: "DELETE" }),
  logHours: (slug: string, data: { hours: number; date: string; note: string; taskId?: string | null; skill?: string }) =>
    post<unknown>(`/projects/${slug}/timelogs`, data),
  reviewLog: (slug: string, logId: string, data: { action: "approve" | "question" | "reject"; hours?: number; note?: string }) =>
    post<ProjectDetail>(`/projects/${slug}/timelogs/${logId}/review`, data),
  decideLog: (slug: string, logId: string, approve: boolean) =>
    post<ProjectDetail>(`/projects/${slug}/timelogs/${logId}/decision`, { approve }),
  decideLogs: (slug: string, ids: string[], approve: boolean) => post<ProjectDetail>(`/projects/${slug}/timelogs/decisions`, { ids, approve }),
  projectLog: (slug: string, q: { q?: string; memberId?: string; area?: string; days: number; changes: "all" | "others"; limit: number; offset: number }) =>
    request<Page<ProjectLogEntry> & { everything: number }>(
      `/projects/${slug}/log?${new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]))}`,
    ),
  archivedHours: (slug: string, q: { q?: string; memberId?: string; from?: string; limit: number; offset: number }) =>
    request<Page<ArchivedHours> & { totalHours: number }>(
      `/projects/${slug}/timelogs?${new URLSearchParams(Object.entries(q).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]))}`,
    ),
  claimExpense: (slug: string, data: { title: string; receiptName: string; amount: number; date: string }) =>
    post<unknown>(`/projects/${slug}/expenses`, data),
  payout: (slug: string, profit?: number) =>
    request<Payout>(`/projects/${slug}/payout${profit === undefined ? "" : `?profit=${profit}`}`),

  // members
  member: (id: string) => request<MemberCard & { kudos: { id: string; message: string; tag: string; createdAt: string; from: { name: string } }[] }>(`/members/${id}`),
  members: (params: { q?: string; skill?: string; language?: string; status?: string; open?: string }) =>
    request<{ members: MemberCard[]; total: number }>(`/members${qs(params)}`),
  /** The directory, one page at a time, newest members first. `overall` counts everyone in that status. */
  memberDirectory: (params: { q?: string; skill?: string; language?: string; status?: string; open?: string }, offset = 0, limit = 20) =>
    request<Page<MemberCard> & { overall: number }>(`/members${qs({ ...params, ...pg(offset, limit) })}`),
  memberFilters: () => request<{ skills: string[]; languages: string[] }>("/members/filters"),
  skillGaps: () =>
    request<{ skill: string; wantedBy: string[]; members: number; freeHours: number; gap: number }[]>("/members/skill-gaps"),
  availability: () => request<MemberCard[]>("/members/availability"),
  updateMe: (data: {
    firstName?: string;
    lastName?: string;
    headline?: string;
    bio?: string;
    funTitle?: string;
    linkedinUrl?: string;
    discordUsername?: string;
    showOnAbout?: boolean;
    freeHours?: number;
    languages?: { name: string; level: string }[];
    skills?: string[];
  }) =>
    patch<void>("/members/me", data),
  /** Upload a profile picture (already resized in the browser). */
  uploadAvatar: async (image: Blob) => {
    let res: Response;
    try {
      res = await fetch(`${API_URL}/members/me/avatar`, { method: "PUT", credentials: "include", headers: { "content-type": image.type }, body: image });
    } catch {
      throw new ApiError(0, "Can't reach the server. Is stakeforall-be running?");
    }
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, body?.error ?? `Upload failed (${res.status})`, {});
    return body as { avatarUrl: string };
  },
  removeAvatar: () => del("/members/me/avatar"),
  review: (memberId: string, skill: string, level: string) => post<unknown>(`/members/${memberId}/reviews`, { skill, level }),

  // wallet
  wallet: () => request<Wallet>("/wallet"),
  capTable: (slug: string) => request<CapTable>(`/wallet/cap-table/${slug}`),
  ledger: (params: { q?: string; project?: string; kind?: string }, offset = 0, limit = 20) =>
    request<Page<LedgerEntry> & { totals: { hours: number; points: number } }>(`/wallet/ledger${qs({ ...params, ...pg(offset, limit) })}`),
  ledgerCsvUrl: (params: { q?: string; project?: string; kind?: string }) =>
    `${API_URL}/wallet/ledger${qs({ ...params, format: "csv" })}`,
  expenses: (offset = 0, limit = 20) => request<Page<Expense>>(`/wallet/expenses${qs(pg(offset, limit))}`),

  // pitches
  pitches: (sort: string, matched: boolean, offset = 0, limit = 20) =>
    request<Page<Pitch>>(`/pitches${qs({ sort, matched: matched ? "true" : undefined, ...pg(offset, limit) })}`),
  pitch: (id: string) => request<PitchDetail>(`/pitches/${id}`),
  createPitch: (data: PitchInput) => post<{ id: string }>("/pitches", data),
  updatePitch: (id: string, data: Partial<PitchInput>) => patch<unknown>(`/pitches/${id}`, data),
  deletePitch: (id: string, feedback = "") => request<void>(`/pitches/${id}`, { method: "DELETE", body: JSON.stringify({ feedback }) }),
  votePitch: (id: string) => post<{ voted: boolean }>(`/pitches/${id}/vote`),
  interest: (id: string, skill?: string) => post<{ interested: boolean }>(`/pitches/${id}/interest`, { skill }),
  comment: (id: string, body: string) => post<unknown>(`/pitches/${id}/comments`, { body }),
  convertPitch: (id: string, data: { slug: string; milestoneType: string; milestoneTitle: string }) =>
    post<{ slug: string }>(`/pitches/${id}/convert`, data),

  // learning center
  learning: (f: { q?: string; skill?: string; project?: string; sort?: string }, offset = 0, limit = 20) =>
    request<Page<LearningPost>>(`/learning${qs({ ...f, ...pg(offset, limit) })}`),
  learningFilters: () => request<LearningFilters>("/learning/filters"),
  learningPost: (id: string) => request<LearningPostDetail>(`/learning/${id}`),
  shareLearning: (data: { title: string; project?: string; description: string; links: string[]; skills: string[] }) =>
    post<{ id: string }>("/learning", data),
  likeLearning: (id: string) => post<{ liked: boolean }>(`/learning/${id}/like`),
  commentLearning: (id: string, body: string) => post<unknown>(`/learning/${id}/comments`, { body }),
  deleteLearning: (id: string) => del(`/learning/${id}`),

  // community
  communityCounts: () => request<{ proposals: number; help: number }>("/community/counts"),
  activity: (kind?: string, offset = 0, limit = 20) => request<Page<Activity>>(`/community/activity${qs({ kind, ...pg(offset, limit) })}`),
  proposals: (offset = 0, limit = 20) => request<Page<Proposal> & { yourWeight: number }>(`/community/proposals${qs(pg(offset, limit))}`),
  createProposal: (data: { title: string; body: string; days: number }) => post<{ id: string }>("/community/proposals", data),
  voteProposal: (id: string, inFavour: boolean) => post<unknown>(`/community/proposals/${id}/votes`, { inFavour }),
  help: (matches: boolean, offset = 0, limit = 20) =>
    request<Page<HelpRequest>>(`/community/help${qs({ matches: matches ? "true" : undefined, ...pg(offset, limit) })}`),
  askHelp: (data: { project: string; skill: string; title: string; hours: number }) => post<{ id: string }>("/community/help", data),
  takeHelp: (id: string) => post<unknown>(`/community/help/${id}/take`),
  finishHelp: (id: string) => post<unknown>(`/community/help/${id}/done`),
  kudos: (offset = 0, limit = 20) => request<Page<Kudos> & { tags: string[] }>(`/community/kudos${qs(pg(offset, limit))}`),
  giveKudos: (data: { toId: string; message: string; tag: string }) => post<unknown>("/community/kudos", data),
  plusOne: (id: string) => post<{ plusOned: boolean }>(`/community/kudos/${id}/plus-one`),

  // admin
  applications: (status: "pending" | "handled" | "all", offset = 0, limit = 20) =>
    request<Page<Application>>(`/admin/applications${qs({ status, ...pg(offset, limit) })}`),
  approveApplication: (id: string) =>
    post<{ memberId: string; email: string; emailSent: boolean; setupUrl: string | null }>(`/admin/applications/${id}/approve`),
  sendPasswordLink: (id: string) => post<{ emailSent: boolean; setupUrl: string | null }>(`/admin/members/${id}/password-link`),
  deleteMember: (id: string) => request<{ mode: "removed" | "anonymised" }>(`/admin/members/${id}`, { method: "DELETE" }),
  forgotPassword: (email: string) => post<void>("/auth/forgot-password", { email }),
  passwordToken: (token: string) =>
    request<{ purpose: "welcome" | "reset"; name: string; email: string }>(`/auth/password-token?token=${encodeURIComponent(token)}`),
  setPassword: (token: string, password: string) => post<Session>("/auth/set-password", { token, password }),
  changePassword: (currentPassword: string, newPassword: string) => post<void>("/auth/change-password", { currentPassword, newPassword }),
  declineApplication: (id: string) => post<Application>(`/admin/applications/${id}/decline`),
  adminOverview: () => request<AdminOverview>("/admin/overview"),
  adminSettings: () => request<{ discordInvite: string }>("/admin/settings"),
  saveAdminSettings: (data: { discordInvite: string }) => put<{ discordInvite: string }>("/admin/settings", data),
  notifications: (cursor?: string) => request<NotificationPage>(`/notifications${qs({ cursor })}`),
  markNotificationRead: (id: string, read = true) => post<{ unread: number }>(`/notifications/${encodeURIComponent(id)}/read`, { read }),
  markAllNotificationsRead: () => post<{ unread: number }>("/notifications/read-all"),
  deleteNotification: (id: string) => request<{ unread: number }>(`/notifications/${encodeURIComponent(id)}`, { method: "DELETE" }),
  adminCounts: () => request<{ applications: number; proofs: number; expenses: number; hours: number }>("/admin/counts"),
  adminHours: (view: "flagged" | "questioned" | "all", offset = 0, limit = 20) =>
    request<Page<AdminHours>>(`/admin/hours${qs({ view, ...pg(offset, limit) })}`),
  reviewHours: (id: string, data: { action: "approve" | "question" | "reject"; hours?: number; note?: string }) =>
    post<void>(`/admin/hours/${id}`, data),
  adminMembers: (q?: string, offset = 0, limit = 20) => request<Page<AdminMember>>(`/admin/members${qs({ q, ...pg(offset, limit) })}`),
  updateMember: (id: string, data: { role?: string; suspended?: boolean }) => patch<void>(`/admin/members/${id}`, data),
  proofs: (offset = 0, limit = 20) => request<Page<Proof>>(`/admin/proofs${qs(pg(offset, limit))}`),
  decideProof: (id: string, decision: "confirm" | "send_back", note = "") => post<unknown>(`/admin/proofs/${id}/decision`, { decision, note }),
  adminExpenses: (offset = 0, limit = 20) => request<Page<AdminExpense>>(`/admin/expenses${qs(pg(offset, limit))}`),
  decideExpense: (slug: string, id: string, status: "approved" | "paid" | "rejected") =>
    post<unknown>(`/projects/${slug}/expenses/${id}/status`, { status }),
  adminStartups: (offset = 0, limit = 20) => request<Page<AdminStartup>>(`/admin/startups${qs(pg(offset, limit))}`),
  createStartup: (data: { name: string; slug: string; tagline: string; leadId: string; milestoneType: string; milestoneTitle: string }) =>
    post<{ slug: string }>("/admin/startups", data),
  updateStartup: (slug: string, data: { isPublic?: boolean; investorCode?: string }) => patch<void>(`/admin/startups/${slug}`, data),
  permissions: () => request<PermissionsView>("/admin/permissions"),
  setPermission: (role: PermRole, permission: string, allowed: boolean) =>
    put<PermissionsView["matrix"]>("/admin/permissions", { role, permission, allowed }),
  seatRequests: () => request<SeatRequest[]>("/community/tools/requests"),
  grantSeat: (toolId: string, memberId: string) => post<unknown>(`/community/tools/${toolId}/seats/${memberId}/grant`),

  // workspace
  workspace: (slug: string) => request<Workspace>(`/projects/${slug}/workspace`),
  addRoadmap: (slug: string, data: { title: string; column: string; ownerId?: string | null; isPublic?: boolean; target?: string; done?: boolean }) =>
    post<unknown>(`/projects/${slug}/workspace/roadmap`, data),
  updateRoadmap: (slug: string, id: string, data: { title?: string; column?: string; isPublic?: boolean; target?: string; done?: boolean }) =>
    patch<unknown>(`/projects/${slug}/workspace/roadmap/${id}`, data),
  deleteRoadmap: (slug: string, id: string) => del(`/projects/${slug}/workspace/roadmap/${id}`),
  addExperiment: (
    slug: string,
    data: { title: string; belief: string; test?: string; success?: string; ownerId?: string; status?: "running" | "finished"; startedOn?: string | null; learned?: string },
  ) => post<unknown>(`/projects/${slug}/workspace/experiments`, data),
  updateExperiment: (
    slug: string,
    id: string,
    data: { title?: string; belief?: string; ownerId?: string; status?: "running" | "finished"; startedOn?: string | null; learned?: string },
  ) => patch<unknown>(`/projects/${slug}/workspace/experiments/${id}`, data),
  deleteExperiment: (slug: string, id: string) => del(`/projects/${slug}/workspace/experiments/${id}`),
  experimentResult: (slug: string, id: string, status: "worked" | "failed", learned: string) =>
    post<unknown>(`/projects/${slug}/workspace/experiments/${id}/result`, { status, learned }),
  addFeedback: (slug: string, data: { quote: string; source: string; channel: string; tag?: string; receivedOn?: string | null; status?: "new" | "handled" }) =>
    post<unknown>(`/projects/${slug}/workspace/feedback`, data),
  updateFeedback: (slug: string, id: string, data: { quote?: string; source?: string; channel?: string; receivedOn?: string | null; status?: "new" | "handled" }) =>
    patch<unknown>(`/projects/${slug}/workspace/feedback/${id}`, data),
  deleteFeedback: (slug: string, id: string) => del(`/projects/${slug}/workspace/feedback/${id}`),
  feedbackAction: (slug: string, id: string, action: "make_task" | "archive") =>
    post<unknown>(`/projects/${slug}/workspace/feedback/${id}`, { action }),
  addLink: (slug: string, data: { name: string; type: string; url: string }) => post<unknown>(`/projects/${slug}/workspace/links`, data),
  updateLink: (slug: string, id: string, data: { name?: string; type?: string; url?: string }) => patch<unknown>(`/projects/${slug}/workspace/links/${id}`, data),
  deleteLink: (slug: string, id: string) => del(`/projects/${slug}/workspace/links/${id}`),
  updateDetails: (slug: string, data: { description?: string; nextMilestone?: string; websiteUrl?: string }) =>
    patch<void>(`/projects/${slug}/workspace/details`, data),
  addRole: (slug: string, data: { title: string; detail: string; hoursPerWeek: string }) =>
    post<unknown>(`/projects/${slug}/workspace/roles`, data),
  deleteRole: (slug: string, id: string) => del(`/projects/${slug}/workspace/roles/${id}`),
  sendProof: (slug: string, data: { kind: string; url: string; note: string }) => post<Proof>(`/projects/${slug}/workspace/proofs`, data),

  // public startup page & investor room (no login)
  publicStartups: () => request<PublicProjectCard[]>("/public/startups"),
  publicConcepts: () => request<PublicConcept[]>("/public/startups/concepts"),
  publicConcept: (id: string) => request<PublicConceptDetail>(`/public/startups/concepts/${id}`),
  blog: (lang: string) => request<{ categories: string[]; posts: BlogCard[] }>(`/public/blog${qs({ lang })}`),
  blogPost: (slug: string, lang: string) => request<BlogPostFull>(`/public/blog/${encodeURIComponent(slug)}${qs({ lang })}`),
  subscribe: (email: string) => post<void>("/public/blog/subscribe", { email }),
  investorInterest: (data: { name: string; email: string; amount?: number; startup: string; message: string }) =>
    post<{ ok: true }>("/public/investor-interest", data),
  adminBlogMeta: () => request<AdminBlogMeta>("/admin/blog/meta"),
  adminBlogPosts: (params: { page: number; pageSize: number; q: string; status: string; category: string }) =>
    request<{ items: AdminBlogRow[]; total: number; page: number; pageSize: number }>(
      `/admin/blog${qs({ ...params, page: String(params.page), pageSize: String(params.pageSize) })}`,
    ),
  adminBlogPost: (id: string) => request<AdminBlogPost>(`/admin/blog/${id}`),
  saveBlogPost: (id: string | null, data: BlogPostInput) =>
    id ? request<AdminBlogPost>(`/admin/blog/${id}`, { method: "PUT", body: JSON.stringify(data) }) : post<AdminBlogPost>("/admin/blog", data),
  siteTexts: () => request<{ data: Record<string, Record<string, string>> }>("/admin/texts"),
  saveSiteTexts: (changes: { key: string; locale: string; text: string | null }[]) =>
    request<{ data: Record<string, Record<string, string>> }>("/admin/texts", { method: "PUT", body: JSON.stringify({ changes }) }),
  deleteBlogPost: (id: string) => del(`/admin/blog/${id}`),
  blogImages: (page: number, q: string) =>
    request<{ items: BlogImage[]; total: number; page: number; pageSize: number }>(`/admin/blog/images${qs({ page: String(page), q })}`),
  /** Upload a picture to the blog's image library (resized in the browser first, see lib/images.ts). */
  uploadBlogImage: async (image: Blob, meta: { name: string; alt: string; width: number; height: number }) => {
    let res: Response;
    try {
      res = await fetch(`${API_URL}/admin/blog/images`, {
        method: "POST",
        credentials: "include",
        headers: {
          "content-type": image.type,
          "x-file-name": encodeURIComponent(meta.name),
          "x-alt": encodeURIComponent(meta.alt),
          "x-width": String(meta.width),
          "x-height": String(meta.height),
        },
        body: image,
      });
    } catch {
      throw new ApiError(0, "Can't reach the server. Is stakeforall-be running?");
    }
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(res.status, body?.error ?? `Upload failed (${res.status})`, {});
    return body as BlogImage;
  },
  updateBlogImage: (id: string, alt: string) => patch<BlogImage>(`/admin/blog/images/${id}`, { alt }),
  deleteBlogImage: (id: string) => del(`/admin/blog/images/${id}`),
  publicStartup: (slug: string) => request<PublicStartup>(`/public/startups/${slug}`),
  applyForRole: (slug: string, data: { roleId: string; name: string; email: string; note: string }) =>
    post<unknown>(`/public/startups/${slug}/apply`, data),
  investorRoom: (slug: string, code: string) => post<InvestorRoom>(`/public/startups/${slug}/investors`, { code }),
  investorDocument: (slug: string, id: string, code: string) =>
    post<{ title: string; body: string }>(`/public/startups/${slug}/investors/documents/${id}`, { code }),

  // partner portal
  partnerReport: (range: string) => request<PartnerReport>(`/partner/report${qs({ range })}`),
  partnerSettings: (monthlyReport: boolean) => patch<void>("/partner/settings", { monthlyReport }),

  // events
  events: (when: string, kind?: string, offset = 0, limit = 20) =>
    request<Page<CoopEvent>>(`/events${qs({ when, kind, ...pg(offset, limit) })}`),
  createEvent: (data: { title: string; kind: string; description: string; location: string; startsAt: string; endsAt: string }) =>
    post<{ id: string }>("/events", data),
  rsvp: (id: string, data: { going?: boolean; remind?: boolean }) => post<unknown>(`/events/${id}/rsvp`, data),
  eventIcsUrl: (id: string) => `${API_URL}/events/${id}/ics`,

  // marketplace, tools, documents
  offers: () => request<Offer[]>("/community/marketplace"),
  createOffer: (data: { project: string; title: string; description: string; price: string }) =>
    post<{ id: string }>("/community/marketplace", data),
  requestOffer: (id: string) => post<{ requested: boolean }>(`/community/marketplace/${id}/request`),
  tools: (category?: string) => request<Tool[]>(`/community/tools${qs({ category })}`),
  requestSeat: (id: string) => post<{ requested: boolean }>(`/community/tools/${id}/seat`),
  documents: () => request<CoopDocument[]>("/community/documents"),
  document: (id: string) => request<{ title: string; subtitle: string; body: string }>(`/community/documents/${id}`),
  signDocument: (id: string) => post<unknown>(`/community/documents/${id}/sign`),
  documentsToSign: () => request<{ count: number }>("/community/documents-to-sign"),

  // search
  search: (q: string, type?: SearchType) => request<{ q: string; hits: SearchHit[] }>(`/search${qs({ q, type })}`),
};
