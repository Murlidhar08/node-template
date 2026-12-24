import { deleteDirectory, deleteFile } from "./file-operations";
import { prisma } from "./prisma";

export async function deleteUserPhysicalFiles(userId: string) {
  try {
    if (
      !userId ||
      userId.includes("/") ||
      userId.includes("\\") ||
      userId.includes("..") ||
      userId.includes("\0")
    ) {
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        image: true,
        userDocuments: {
          select: { documentRelativePath: true },
        },
      },
    });

    if (!user) return;

    if (user.image && !user.image.startsWith("http")) {
      const oldRelativePath = user.image.replace(/^\/api\/files\//, "").split("?")[0];
      const safeUserIdPattern = userId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const avatarPattern = new RegExp(`^profile\\/${safeUserIdPattern}\\.(png|jpg|jpeg|webp)$`, "i");
      if (avatarPattern.test(oldRelativePath)) {
        try {
          await deleteFile(oldRelativePath);
        } catch (e) {
          console.error("Failed to delete user profile image during cleanup:", e);
        }
      }
    }

    if (user.userDocuments && user.userDocuments.length > 0) {
      const expectedPrefix = `document/${userId}/`;
      for (const doc of user.userDocuments) {
        const docRelativePath = doc.documentRelativePath.replace(/^\/api\/files\//, "").split("?")[0];
        if (docRelativePath.startsWith(expectedPrefix)) {
          try {
            await deleteFile(docRelativePath);
          } catch (e) {
            console.error("Failed to delete user document file during cleanup:", e);
          }
        }
      }
    }

    try {
      await deleteDirectory(`document/${userId}`);
    } catch (e) {
      console.error("Failed to delete user document folder during cleanup:", e);
    }
  } catch (e) {
    console.error("Error during deleteUserPhysicalFiles:", e);
  }
}

export async function deleteUserAndAllData(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });

  await deleteUserPhysicalFiles(userId);

  return prisma.$transaction(async (tx) => {
    if (user?.email) {
      await tx.verification
        .deleteMany({
          where: {
            OR: [
              { value: userId },
              { identifier: user.email },
              { identifier: { startsWith: "delete-account-" }, value: userId },
            ],
          },
        })
        .catch(() => {});
    }

    await tx.userDocument.deleteMany({ where: { userId } });
    await tx.account.deleteMany({ where: { userId } });
    await tx.session.deleteMany({ where: { userId } });
    await tx.twoFactor.deleteMany({ where: { userId } });
    await tx.passkey.deleteMany({ where: { userId } });
    await tx.userSettings.deleteMany({ where: { userId } });

    return tx.user.delete({ where: { id: userId } });
  });
}
