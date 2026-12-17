export interface FileItem { id: string; ownerId: string; folderId: string | null; originalName: string; mimeType: string; size: number; createdAt: string; role?: "OWNER" | "VIEWER" }
export interface FolderItem { id: string; name: string; parentId: string | null; _count?: { files: number; children: number } }
export interface Me { id: string; email: string; name: string; role: string; usage: { bytes: number; files: number } }
export interface ShareByMe { id: string; role: string; createdAt: string; grantee: { id: string; name: string; email: string }; file: { id: string; originalName: string; size: number; mimeType: string } }
export interface ShareWithMe { id: string; role: string; createdAt: string; owner: { id: string; name: string; email: string }; file: { id: string; originalName: string; size: number; mimeType: string } }
export interface LinkItem { id: string; expiresAt: string; revokedAt: string | null; createdAt: string; active: boolean }
export interface AuditItem { id: string; action: string; resourceType: string; resourceId: string | null; createdAt: string; actor: string | null; metadata: Record<string, unknown> | null }
