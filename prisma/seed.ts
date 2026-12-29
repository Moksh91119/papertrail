import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  const password = "Papertrail123!";
  const passwordHash = await bcrypt.hash(password, 12);

  const users = [
    {
      name: "Moksh",
      email: "moksh@papertrail.demo",
    },
    {
      name: "Rahul",
      email: "rahul@papertrail.demo",
    },
  ];

  for (const user of users) {
    await prisma.user.upsert({
      where: {
        email: user.email,
      },
      update: {
        name: user.name,
        passwordHash,
      },
      create: {
        ...user,
        passwordHash,
      },
    });
  }

  console.log("Database seeded successfully.");
  console.log("Created/updated demo users:");

  users.forEach((user) => {
    console.log(`- ${user.name}: ${user.email}`);
  });
}

main()
  .catch((error) => {
    console.error("Database seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
