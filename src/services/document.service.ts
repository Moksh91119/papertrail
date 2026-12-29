import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { DocumentContent } from "@/lib/validations";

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

  return documents.map((document) => ({
    id: document.id,
    title: document.title,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    owner: document.owner,
    isOwner: document.ownerId === userId,
    permission:
      document.ownerId === userId
        ? "OWNER"
        : (document.shares[0]?.permission ?? "VIEWER"),
  }));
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
            some: {
              userId,
            },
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
        where: {
          userId,
        },
        select: {
          permission: true,
        },
      },
    },
  });

  if (!document) {
    return null;
  }

  const isOwner = document.ownerId === userId;

  return {
    ...document,
    isOwner,
    permission: isOwner
      ? "EDITOR"
      : (document.shares[0]?.permission ?? "VIEWER"),
  };
}

export async function updateDocument(
  documentId: string,
  userId: string,
  data: {
    title?: string;
    content?: DocumentContent;
  },
) {
  const document = await prisma.document.findFirst({
    where: {
      id: documentId,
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
    select: {
      id: true,
    },
  });

  if (!document) return null;

  return prisma.document.update({
    where: { id: documentId },
    data: {
      ...(data.title !== undefined && {
        title: data.title,
      }),
      ...(data.content !== undefined && {
        content: data.content as Prisma.InputJsonValue,
      }),
    },
  });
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
