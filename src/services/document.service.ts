import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DocumentContent, UpdateDocumentInput } from "@/lib/validations";

export async function getUserDocuments(userId: string) {
  const documents = await prisma.document.findMany({
    where: {
      OR: [
        { ownerId: userId },
        {
          shares: {
            some: { userId },
          },
        },
      ],
    },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      shares: {
        where: { userId },
        select: {
          permission: true,
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  return documents.map((document) => {
    const isOwner = document.ownerId === userId;

    return {
      id: document.id,
      title: document.title,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      version: document.version,
      owner: document.owner,
      ownerId: document.ownerId,
      isOwner,
      permission: isOwner
        ? "EDITOR"
        : (document.shares[0]?.permission ?? "VIEWER"),
    };
  });
}

export async function createDocument(
  userId: string,
  title?: string,
  content?: DocumentContent,
) {
  const defaultContent: DocumentContent = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [],
      },
    ],
  };

  return prisma.document.create({
    data: {
      title: title ?? "Untitled document",
      content: (content ?? defaultContent) as Prisma.InputJsonValue,
      ownerId: userId,
    },
  });
}

export async function getDocumentById(documentId: string, userId: string) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
      OR: [
        { ownerId: userId },
        {
          shares: {
            some: { userId },
          },
        },
      ],
    },
    include: {
      owner: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      shares: {
        where: { userId },
        select: {
          permission: true,
        },
      },
    },
  });

  if (!document) return null;

  const isOwner = document.ownerId === userId;

  return {
    ...document,
    isOwner,
    permission: isOwner
      ? "EDITOR"
      : (document.shares[0]?.permission ?? "VIEWER"),
  };
}

export type UpdateDocumentResult =
  | {
      success: true;
      document: NonNullable<Awaited<ReturnType<typeof getDocumentById>>>;
    }
  | {
      success: false;
      reason: "NOT_FOUND" | "FORBIDDEN" | "CONFLICT";
      currentVersion?: number;
    };

export async function updateDocument(
  documentId: string,
  userId: string,
  data: UpdateDocumentInput,
): Promise<UpdateDocumentResult> {
  const existing = await prisma.document.findFirst({
    where: {
      id: documentId,
      OR: [
        { ownerId: userId },
        {
          shares: {
            some: {
              userId,
              permission: "EDITOR",
            },
          },
        },
      ],
    },
    select: {
      id: true,
      ownerId: true,
      version: true,
    },
  });

  if (!existing) {
    const accessible = await prisma.document.findFirst({
      where: {
        id: documentId,
        OR: [{ ownerId: userId }, { shares: { some: { userId } } }],
      },
      select: { id: true },
    });

    return {
      success: false,
      reason: accessible ? "FORBIDDEN" : "NOT_FOUND",
    };
  }

  // Shared editors may update content, but only owners may rename.
  if (
    !existing.ownerId ||
    (data.title !== undefined && existing.ownerId !== userId)
  ) {
    return {
      success: false,
      reason: "FORBIDDEN",
    };
  }

  const result = await prisma.document.updateMany({
    where: {
      id: documentId,
      version: data.expectedVersion,
      OR: [
        { ownerId: userId },
        ...(data.title === undefined
          ? [
              {
                shares: {
                  some: {
                    userId,
                    permission: "EDITOR" as const,
                  },
                },
              },
            ]
          : []),
      ],
    },
    data: {
      ...(data.title !== undefined && { title: data.title }),
      ...(data.content !== undefined && {
        content: data.content as Prisma.InputJsonValue,
      }),
      version: {
        increment: 1,
      },
    },
  });

  if (result.count === 0) {
    const current = await prisma.document.findUnique({
      where: { id: documentId },
      select: { version: true },
    });

    return {
      success: false,
      reason: current ? "CONFLICT" : "NOT_FOUND",
      currentVersion: current?.version,
    };
  }

  const updated = await getDocumentById(documentId, userId);

  if (!updated) {
    return {
      success: false,
      reason: "NOT_FOUND",
    };
  }

  return {
    success: true,
    document: updated,
  };
}

export async function deleteDocument(documentId: string, userId: string) {
  const result = await prisma.document.deleteMany({
    where: {
      id: documentId,
      ownerId: userId,
    },
  });

  return result.count > 0;
}
