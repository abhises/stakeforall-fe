// Shapes returned by the Stakeforall API (stakeforall-be). Dates arrive as ISO strings.

export type SkillLevel = "starter" | "skilled" | "senior" | "expert";
export type Role = "admin" | "member" | "observer";
export type Stage = "sprint" | "vote" | "continuing" | "company" | "stopped";
export type MilestoneType = "signups" | "first_paying_customer" | "working_prototype";
/** todo = Open; done and missed (dropped) are archived */
export type TaskStatus = "todo" | "in_progress" | "done" | "missed";
export type TaskPriority = "high" | "medium" | "low" | "trivial";
export type LogKind = "hours" | "help" | "review" | "prior_work";

export interface ProjectRef {
  id?: string;
  slug: string;
  name: string;
  stage: Stage;
}

export interface MemberCard {
  id: string;
  name: string;
  initials: string;
  headline: string;
  bio: string;
  funTitle: string;
  linkedinUrl: string;
  showOnAbout: boolean;
  /** API path of the profile picture, or null. Use avatarSrc() to get a URL. */
  avatarUrl: string | null;
  role: Role;
  roleLabel: string;
  leadOn: string[];
  /** Profile name parts; `name` is the full name shown everywhere */
  firstName: string;
  lastName: string;
  discordUsername: string;
  languages: string[];
  /** How well they speak each language: { Dutch: "native" } */
  languageLevels: Record<string, string>;
  freeHours: number;
  skills: { skill: string; level: SkillLevel; multiplier: number }[];
  startups: ProjectRef[];
  startupCount: number;
  activeMonths: number;
  tenureMultiplier: number;
  lifetimePoints: number;
  lifetimeShare: number;
  joinedAt: string;
  alumni: boolean;
}

export interface Session extends MemberCard {
  email: string;
  myProjects: ProjectRef[];
  pendingApplications: number;
}

export interface ProjectListItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  stage: Stage;
  teamSize: number;
  onTeam: boolean;
}

export interface ProjectDetail {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  /** "What we're building", from Workspace → Public page */
  description: string;
  stage: Stage;
  sprintNumber: number;
  milestoneType: MilestoneType;
  milestoneLabel: string;
  milestoneTitle: string;
  milestoneDeadline: string;
  voteClosesAt: string | null;
  broughtIn: boolean;
  chatChannel: string;
  budgetCents: number;
  lastMonthProfitCents: number;
  health: { score: number; label: string };
  tasks: {
    id: string;
    title: string;
    status: TaskStatus;
    owner: { id: string; name: string } | null;
    reporter: { id: string; name: string } | null;
    estimateHours: number | null;
    comment: string;
    priority: TaskPriority;
    skills: string[];
    languages: string[];
    /** yyyy-mm-dd…, or null */
    dueDate: string | null;
    /** On the Task backlog instead of the Tasks tab */
    inBacklog: boolean;
    /** In the Archive since then; null while on Tasks or the backlog */
    archivedAt: string | null;
    createdAt: string;
    /** When it was marked done (or dropped) and by whom */
    doneAt: string | null;
    doneBy: { id: string; name: string } | null;
    /** Hours logged against it, approved or waiting */
    loggedHours: number;
  }[];
  workLog: {
    id: string;
    memberId: string;
    memberName: string;
    date: string;
    hours: number;
    note: string;
    task: { id: string; title: string } | null;
    pending: boolean;
    status: "pending" | "approved" | "questioned";
    /** The question or reason from whoever reviewed it. */
    adminNote: string;
  }[];
  /** Hours logged since Monday, and how many of them wait for the lead */
  hoursThisWeek: { total: number; pending: number };
  /** Invite link to the community Discord server ("" until an admin sets it) */
  discordInvite: string;
  tasksDone: number;
  tasksLocked: boolean;
  hoursWorked: number;
  totalPoints: number;
  team: {
    memberId: string;
    name: string;
    initials: string;
    avatarUrl: string | null;
    skill: string;
    isLead: boolean;
    weeklyHours: number;
    hoursLast14Days: number;
    points: number;
    share: number;
  }[];
  teamWeeklyHours: number;
  skillFamilies: number;
  /** channelRequested: the viewer asked for access to the Discord channel */
  viewer: { onTeam: boolean; isLead: boolean; channelRequested: boolean };
  pendingLogs: { id: string; memberId: string; memberName: string; date: string; hours: number; note: string; skill: string; points: number }[];
  continuationVote: { votes: number; myVote: boolean | null; continueWeight: number; stopWeight: number; totalWeight: number };
}

export interface Payout {
  project: { slug: string; name: string };
  lastMonthProfit: number;
  teamShare: number;
  lifetimeShare: number;
  profit: number;
  team: number;
  allMembers: number;
  growth: number;
  fromTeam: number;
  fromMembers: number;
  total: number;
  perYear: number;
}

export interface Wallet {
  lifetimePoints: number;
  thisMonth: number;
  platformShare: number;
  hours: number;
  avgSkill: number;
  activeMonths: number;
  tenure: number;
  nextTenure: { multiplier: number; on: string; afterMonths: number } | null;
  months: { month: string; points: number }[];
  stakes: { slug: string; name: string; stage: Stage; yourPoints: number; teamShare: number; memberPool: number; youOwn: number }[];
  split: { team: number; allMembers: number; growth: number };
}

export interface CapTable {
  project: { slug: string; name: string; lastMonthProfit: number };
  rows: { memberId: string; name: string; initials: string; points: number; ownership: number; isYou: boolean }[];
  memberPool: number;
  growth: number;
}

export interface LedgerEntry {
  id: string;
  date: string;
  project: { slug: string; name: string };
  note: string;
  kind: LogKind;
  skill: string;
  hours: number;
  skillMultiplier: number;
  tenureMultiplier: number;
  points: number;
  status: "pending" | "approved" | "rejected" | "questioned";
  /** An admin's question or reason, when they questioned, changed or rejected these hours. */
  adminNote: string;
  approvedBy: string | null;
}

/** A logged-hours entry in the admin "Hours" review. */
export interface AdminHours {
  id: string;
  member: { id: string; name: string };
  project: { slug: string; name: string };
  date: string;
  hours: number;
  points: number;
  note: string;
  kind: LogKind;
  status: "pending" | "approved" | "rejected" | "questioned";
  adminNote: string;
  reviewed: boolean;
  /** Everything the member logged that day, on every startup. */
  dayTotal: number;
  flagged: boolean;
}

export interface Expense {
  id: string;
  project: { slug: string; name: string };
  title: string;
  receiptName: string;
  amount: number;
  status: "waiting" | "approved" | "paid" | "rejected";
  date: string;
}

export interface Pitch {
  id: string;
  title: string;
  summary: string;
  /** Link to a working prototype, or "" when there is none. */
  prototypeUrl: string;
  needs: { skill: string; matchesYou: boolean }[];
  pitchedBy: { id: string; name: string };
  status: "open" | "converted" | "closed";
  projectSlug: string | null;
  createdAt: string;
  votes: number;
  votedByYou: boolean;
  interested: { memberId: string; initials: string; name: string; skill: string }[];
  interestedByYou: boolean;
  comments: number;
  readiness: { interested: number; target: number; skillFamilies: number; ready: boolean };
}

/** The fields of the "New pitch" window. All optional; the pitcher can edit them later. */
export interface PitchInput {
  title: string;
  summary: string;
  problem: string;
  whyNow: string;
  prototypeUrl: string;
  competitors: string;
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
  extra: string;
  /** "Share pitch on front page": shown under Concepts on the public "Our projects" page. */
  showOnWebsite: boolean;
}

export interface PitchDetail extends Omit<Pitch, "comments">, PitchInput {
  /** The free-text pitch of older pitches (before the structured fields). */
  body: string;
  canEdit: boolean;
  canConvert: boolean;
  canDelete: boolean;
  comments: { id: string; body: string; createdAt: string; author: string; initials: string }[];
}

export interface Activity {
  id: string;
  kind: "milestone" | "member" | "vote" | "startup";
  text: string;
  href: string | null;
  linkLabel: string | null;
  actorInitials: string | null;
  createdAt: string;
}

export interface Proposal {
  id: string;
  title: string;
  body: string;
  createdByName: string;
  closesAt: string;
  open: boolean;
  outcome: "passed" | "rejected" | null;
  forShare: number;
  againstShare: number;
  voters: number;
  turnout: number;
  yourVote: boolean | null;
}

export interface HelpRequest {
  id: string;
  project: { slug: string; name: string };
  skill: string;
  title: string;
  hours: number;
  status: "open" | "helping" | "done";
  askedBy: { id: string; name: string };
  helper: { id: string; name: string } | null;
  createdAt: string;
  matchesYou: boolean;
  estimatedPoints: number;
  askedByYou: boolean;
  helpingYou: boolean;
}

export interface Kudos {
  id: string;
  from: { id: string; name: string };
  to: { id: string; name: string };
  message: string;
  tag: string;
  createdAt: string;
  plusOnes: number;
  plusOnedByYou: boolean;
}

export interface Application {
  id: string;
  kind: "member" | "startup";
  name: string;
  email: string;
  skills: string[];
  hoursPerWeek: string;
  idea: string;
  url: string;
  status: "pending" | "approved" | "declined";
  createdAt: string;
}

// ---------- admin ----------

export interface AdminOverview {
  stats: {
    members: number;
    suspended: number;
    applications: number;
    startups: number;
    inSprint: number;
    openVotes: number;
    leads: number;
    proofs: number;
    expenses: number;
  };
  attention: { tone: "alert" | "info" | "muted"; text: string; href: string; action: string }[];
}

export interface AdminMember extends MemberCard {
  suspended: boolean;
}

export interface Proof {
  id: string;
  project: { slug: string; name: string };
  sprintNumber: number;
  milestone: string;
  kind: string;
  url: string;
  note: string;
  sentBy: { name: string };
  status: "waiting" | "confirmed" | "sent_back";
  adminNote: string;
  createdAt: string;
}

export interface AdminExpense extends Omit<Expense, "project"> {
  project: { slug: string; name: string; budgetCents: number };
  member: { id: string; name: string };
}

export interface AdminStartup {
  slug: string;
  name: string;
  tagline: string;
  stage: Stage;
  lead: string | null;
  milestone: string;
  sprintWeek: number | null;
  teamSize: number;
  health: { score: number; label: string };
  isPublic: boolean;
  hasInvestorRoom: boolean;
  voteOutcome: "continue" | "stop" | null;
}

export type PermRole = "lead" | "member" | "observer";
export interface PermissionsView {
  permissions: { id: string; label: string; group: string }[];
  matrix: Record<PermRole, Record<string, boolean>>;
  people: { admin: number; lead: number; member: number; observer: number };
}

export interface SeatRequest {
  toolId: string;
  memberId: string;
  tool: { name: string };
  member: { name: string };
  createdAt: string;
}

// ---------- workspace ----------

export interface Workspace {
  project: {
    slug: string;
    name: string;
    stage: Stage;
    sprintNumber: number;
    milestoneTitle: string;
    description: string;
    nextMilestone: string;
    websiteUrl: string;
    isPublic: boolean;
  };
  viewer: { onTeam: boolean; isLead: boolean };
  roadmap: {
    id: string;
    title: string;
    column: "now" | "next" | "later";
    owner: { id: string; name: string } | null;
    isPublic: boolean;
    /** Target month "2027-01", or "" for an idea */
    target: string;
    doneAt: string | null;
    createdAt: string;
  }[];
  experiments: {
    id: string;
    title: string;
    /** The hypothesis */
    belief: string;
    test: string;
    success: string;
    /** worked and failed are older experiments; both show as Finished */
    status: "running" | "finished" | "worked" | "failed";
    /** The result */
    learned: string;
    owner: { id: string; name: string };
    startedOn: string | null;
    createdAt: string;
    endedAt: string | null;
  }[];
  /** source = who said it ("From"), channel = where it came in ("Source"). task_created counts as handled. */
  feedback: { id: string; quote: string; source: string; channel: string; tag: string; status: "new" | "handled" | "task_created"; receivedOn: string | null; createdAt: string }[];
  openRoles: { id: string; title: string; detail: string; hoursPerWeek: string }[];
  proofs: Proof[];
  /** Documents tab */
  links: { id: string; name: string; type: string; url: string; addedBy: { id: string; name: string } | null; createdAt: string; updatedAt: string }[];
}

// ---------- public startup page & investor room ----------

export interface PublicStartup {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  stage: Stage;
  sprintNumber: number;
  sprintWeek: number | null;
  sprintWeeks: number;
  teamSize: number;
  hoursBuilt: number;
  nextMilestone: string | null;
  milestones: { title: string; state: "hit" | "in_progress" | "next"; date: string | null }[];
  roadmap: { now: string[]; next: string[]; later: string[] };
  team: { name: string; initials: string; role: string; isLead: boolean }[];
  openRoles: { id: string; title: string; detail: string; hoursPerWeek: string }[];
  ownedByBuilders: number;
  hasInvestorRoom: boolean;
}

export interface InvestorRoom {
  name: string;
  tagline: string;
  stage: Stage;
  lastMonthProfit: number;
  budgetLeft: number;
  hoursBuilt: number;
  teamSize: number;
  milestonesHit: { title: string; date: string }[];
  hoursPerMonth: { month: string; hours: number }[];
  capTable: { team: { name: string; ownership: number }[]; memberPool: number; growth: number };
  documents: { id: string; title: string; subtitle: string }[];
}

// ---------- partner, events, library, search ----------

export interface PartnerReport {
  range: "month" | "3months" | "all";
  stats: {
    activeMembers: number;
    unemployedAtJoin: number;
    hoursWorked: number;
    startups: number;
    companies: number;
    foundWork: number;
    avgHoursPerMemberWeek: number;
  };
  hoursPerMonth: { month: string; hours: number }[];
  outcomes: { foundWork: number; companies: string[]; monthlyProfit: number; split: { team: number; allMembers: number; growth: number }; retention: number };
  skillsMix: { family: string; people: number }[];
  startups: { slug: string; name: string; stage: Stage; team: number; hours: number; isPublic: boolean }[];
  monthlyReport: boolean;
  email: string;
}

export type EventKind = "online" | "workshop" | "meetup" | "demo_day";
export interface CoopEvent {
  id: string;
  title: string;
  kind: EventKind;
  description: string;
  location: string;
  startsAt: string;
  endsAt: string;
  host: { id: string; name: string };
  linkHref: string | null;
  linkLabel: string | null;
  going: number;
  attendees: { initials: string; name: string; isYou: boolean }[];
  goingByYou: boolean;
  remindYou: boolean;
}

export interface Offer {
  id: string;
  project: { slug: string; name: string };
  title: string;
  description: string;
  price: string;
  offeredBy: { name: string };
  requests: number;
  requestedByYou: boolean;
}

export interface Tool {
  id: string;
  name: string;
  category: "design" | "build" | "grow" | "run";
  description: string;
  plan: string;
  openToAll: boolean;
  access: "granted" | "requested" | null;
}

export interface CoopDocument {
  id: string;
  title: string;
  subtitle: string;
  project: { slug: string; name: string } | null;
  requiresSignature: boolean;
  signedAt: string | null;
}

export type SearchType = "members" | "startups" | "pitches" | "documents" | "proposals" | "help" | "events" | "marketplace" | "tools";
export interface SearchHit {
  type: SearchType;
  id: string;
  title: string;
  detail: string;
  href: string;
}

export type NotificationKind =
  | "hours"
  | "expense"
  | "task"
  | "kudos"
  | "help"
  | "pitch"
  | "startup"
  | "application"
  | "milestone"
  | "tool"
  | "review"
  | "account"
  | "learning";

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  /** In-app link opened on click. */
  href: string | null;
  read: boolean;
  createdAt: string;
  actor: { id: string; name: string; initials: string } | null;
}

export interface NotificationPage {
  items: AppNotification[];
  nextCursor: string | null;
  unread: number;
}

/** One page of a list from the API. `nextOffset` is null on the last page. */
export interface Page<T> {
  items: T[];
  total: number;
  nextOffset: number | null;
}

export interface PublicProjectCard {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  stage: "sprint" | "continuing" | "vote" | "company" | "stopped";
  sprintNumber: number;
  sprintWeek: number | null;
  sprintWeeks: number;
  milestone: string;
  teamSize: number;
  openRoles: number;
  websiteUrl: string | null;
}

/** An open pitch shared on the public "Our projects" page. */
export interface PublicConcept {
  id: string;
  title: string;
  summary: string;
  prototypeUrl: string | null;
  interested: number;
  target: number;
}

export interface PublicConceptDetail extends PublicConcept {
  pitchedBy: string;
  createdAt: string;
  problem: string;
  whyNow: string;
  competitors: string;
  strengths: string;
  weaknesses: string;
  opportunities: string;
  threats: string;
  extra: string;
  body: string;
}

export interface BlogCard {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cover: string;
  color: string;
  /** Picture for the card and the top of the post; null = the coloured card with the big text. */
  coverImage: string | null;
  featured: boolean;
  author: string;
  publishedAt: string | null;
  readMinutes: number;
}

/** One block of a blog post, built in the admin post editor (types in components/sections/defs.ts). */
export interface Section {
  id: string;
  type: string;
  data: Record<string, unknown>;
  hidden?: boolean;
}

export interface BlogPostFull extends BlogCard {
  sections: Section[];
  /** Hand-written HTML; when set, shown instead of the sections. */
  html: string;
  /** The post's own CSS, limited to the article. */
  css: string;
  /** Structured data; empty = automatic BlogPosting. */
  jsonLd: string;
  seoTitle: string;
  seoDescription: string;
}

/** The text of a post in another language; empty fields show the English text. */
export interface BlogTranslation {
  title: string;
  excerpt: string;
  sections: Section[];
  html: string;
  jsonLd: string;
  seoTitle: string;
  seoDescription: string;
}

export interface BlogPostInput {
  title: string;
  slug: string;
  excerpt: string;
  sections: Section[];
  html: string;
  css: string;
  jsonLd: string;
  seoTitle: string;
  seoDescription: string;
  translations: Record<string, BlogTranslation>;
  category: string;
  cover: string;
  color: string;
  coverImage: string | null;
  featured: boolean;
  published: boolean;
  authorId: string | null;
}

/** A post as the admin editor loads it. */
export interface AdminBlogPost extends BlogPostInput {
  id: string;
  publishedAt: string | null;
  updatedAt: string;
}

/** A row of the admin posts table. */
export interface AdminBlogRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  cover: string;
  color: string;
  coverImage: string | null;
  featured: boolean;
  published: boolean;
  publishedAt: string | null;
  updatedAt: string;
  author: string | null;
  /** "en" plus every language with a translated title */
  languages: string[];
}

/** A picture in the blog's image library (admin post editor). */
export interface BlogImage {
  id: string;
  /** /api/public/blog/images/<id> */
  url: string;
  name: string;
  alt: string;
  type: string;
  size: number;
  width: number;
  height: number;
  createdAt: string;
}

/** One task with its history, for the task window on the startup page. */
export interface TaskDetail {
  id: string;
  title: string;
  comment: string;
  status: TaskStatus;
  owner: { id: string; name: string } | null;
  reporter: { id: string; name: string } | null;
  doneBy: { id: string; name: string } | null;
  estimateHours: number | null;
  priority: TaskPriority;
  skills: string[];
  languages: string[];
  dueDate: string | null;
  inBacklog: boolean;
  archivedAt: string | null;
  createdAt: string;
  doneAt: string | null;
  loggedHours: number;
  events: { id: string; text: string; actor: { id: string; name: string } | null; createdAt: string }[];
  comments: { id: string; body: string; author: { id: string; name: string } | null; createdAt: string }[];
  hours: { id: string; memberName: string; date: string; hours: number; note: string; status: string }[];
}

/** The fields of "+ Add task" and Edit. */
export interface TaskInput {
  title: string;
  comment: string;
  ownerId: string | null;
  reporterId: string | null;
  estimateHours: number | null;
  status: TaskStatus;
  priority: TaskPriority;
  skills: string[];
  languages: string[];
  dueDate: string | null;
  inBacklog: boolean;
}

/** Archive → Hours: one approved entry. */
/** One line in a project's Log tab. `text` follows the person's name; **bold** marks names of things. */
export interface ProjectLogEntry {
  id: string;
  createdAt: string;
  area: "tasks" | "backlog" | "hours" | "team" | "experiments" | "roadmap" | "documents" | "feedback" | "project";
  text: string;
  actor: { id: string; name: string; avatarUrl: string | null } | null;
  /** Set when someone changed another person's item */
  itemOwner: { id: string; name: string } | null;
}

export interface ArchivedHours {
  id: string;
  memberId: string;
  memberName: string;
  date: string;
  hours: number;
  note: string;
  task: { id: string; title: string } | null;
  approvedBy: string | null;
}

export interface AdminBlogMeta {
  categories: string[];
  colors: string[];
  authors: { id: string; name: string }[];
  subscribers: number;
}

/** Learning center: a tip, something learned, or a screencast. */
export interface LearningPost {
  id: string;
  title: string;
  description: string;
  links: string[];
  skills: string[];
  /** The startup it's about; null = any project. */
  project: { slug: string; name: string } | null;
  author: { id: string; name: string; initials: string };
  createdAt: string;
  likes: number;
  likedByYou: boolean;
  comments: number;
}

export interface LearningPostDetail extends LearningPost {
  canDelete: boolean;
  commentList: { id: string; body: string; createdAt: string; author: string; initials: string }[];
}

export interface LearningFilters {
  skills: string[];
  projects: { slug: string; name: string }[];
  popular: { kind: "skill" | "project"; value: string; label: string }[];
}
