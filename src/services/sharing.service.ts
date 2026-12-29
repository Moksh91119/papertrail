import { prisma } from "@/lib/prisma";

type SharePermission = "VIEWER" | "EDITOR";

export async function shareDocument(
  documentId: string,
  ownerId: string,
  email: string,
  permission: SharePermission,
) {
  // Only the document owner can share it.
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      ownerId,
    },
    select: {
      id: true,
    },
  });

  if (!document) {
    return { error: "DOCUMENT_NOT_FOUND" as const };
  }

  const recipient = await prisma.user.findUnique({
    where: {
      email: email.toLowerCase(),
    },
    select: {
      id: true,
      name: true,
      email: true,
    },
  });

  if (!recipient) {
    return { error: "USER_NOT_FOUND" as const };
  }

  if (recipient.id === ownerId) {
    return { error: "CANNOT_SHARE_WITH_SELF" as const };
  }

  const share = await prisma.documentShare.upsert({
    where: {
      documentId_userId: {
        documentId,
        userId: recipient.id,
      },
    },
    update: {
      permission,
    },
    create: {
      documentId,
      userId: recipient.id,
      permission,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return { share };
}

export async function getDocumentShares(documentId: string, ownerId: string) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      ownerId,
    },
    select: {
      id: true,
    },
  });

  if (!document) {
    return null;
  }

  return prisma.documentShare.findMany({
    where: {
      documentId,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
  });
}

export async function revokeDocumentShare(
  documentId: string,
  ownerId: string,
  email: string,
) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      ownerId,
    },
    select: {
      id: true,
    },
  });

  if (!document) {
    return { error: "DOCUMENT_NOT_FOUND" as const };
  }

  const recipient = await prisma.user.findUnique({
    where: {
      email: email.toLowerCase(),
    },
    select: {
      id: true,
    },
  });

  if (!recipient) {
    return { error: "SHARE_NOT_FOUND" as const };
  }

  const result = await prisma.documentShare.deleteMany({
    where: {
      documentId,
      userId: recipient.id,
    },
  });

  if (result.count === 0) {
    return { error: "SHARE_NOT_FOUND" as const };
  }

  return { success: true as const };
}
