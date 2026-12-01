import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  return new PrismaClient();
}

function getPrismaClient(): PrismaClient {
  const existing = globalForPrisma.prisma;
  // En développement, si le schéma Prisma a été régénéré (nouveaux modèles Addon/ContactMessage)
  // pendant que `next dev` tournait, on remplace l'ancien singleton obsolète.
  const cached = existing as unknown as {
    addon?: { findMany?: unknown };
    contactMessage?: { findMany?: unknown };
  };
  if (
    existing &&
    typeof cached.addon?.findMany === 'function' &&
    typeof cached.contactMessage?.findMany === 'function'
  ) {
    return existing;
  }

  if (existing) {
    existing.$disconnect().catch(() => {});
  }

  const fresh = createPrismaClient();
  if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = fresh;
  }
  return fresh;
}

export const prisma = getPrismaClient();
