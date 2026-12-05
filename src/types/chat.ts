import { JobType } from "./job"

export type ChatFileType = {
  id: number
  fileName: string
  extension: string
  originalName: string
  mimeType: string
  storageKey: string
  url: string
  url1920?: string
  url720?: string
  url150?: string
}

export type ChatLocationType = {
  id: number
  longitude: number
  latitude: number
}

export type ChatMessageType = {
  id: number
  text?: string
  ownerType: "customer" | "pro" | "system"
  createdAt: string
  updatedAt?: string
  readAt?: string | null
  chatId?: number
  proId?: number
  customerId?: number
  files?: ChatFileType[]
  location?: ChatLocationType
}

export type ChatProType = {
  id: number
  registeredName: string
  businessName?: string
  screenName?: string
  proType?: "individual" | "company"
  profilePhoto?: string
  profilePhoto150?: string
  profilePhoto720?: string
  lastSeen?: string
  accountStatus?: string
}

export type ChatCustomerType = {
  id: number
  firstName?: string
  lastName?: string
}

export type ChatServiceCategoryType = {
  id: number
  nameEn: string
  nameAr: string
}

export type ChatType = {
  id: number
  status: "active" | "archived"
  proId: number
  customerId: number
  pro: ChatProType
  customer?: ChatCustomerType
  serviceCategoryId?: number
  serviceCategory?: ChatServiceCategoryType
  jobId?: number
  job?: JobType
  archivedAt?: string
  createdAt?: string
  /** Who placed a block between this customer and pro, or null for none. */
  blockedBy?: "customer" | "pro" | null
}

/** What the customer can report a pro for (POST /chats/:chatId/report). */
export type ChatReportReason =
  "harassment" | "offPlatform" | "scam" | "noShow" | "inappropriate" | "other"

export type ChatPreviewType = {
  chat: ChatType
  notReadMessages: number
  /** True when the chat holds at least one pro/customer (non-system) message. */
  hasHumanMessages?: boolean
  /** True when the CUSTOMER has sent at least one message (engagement gate). */
  hasCustomerMessages?: boolean
  lastMessage?: ChatMessageType
}

/** GET /chats filters: no statuses lists every chat; the pro app asks the same way. */
export type GetChatsRequest = {
  statuses?: ChatType["status"][]
}

export type ListChatsResponse = {
  data: ChatPreviewType[]
}

export type ListMessagesResponse = {
  data: ChatMessageType[]
  page: number
  perPage: number
  total: number
}
