"use server";

import prisma from "@/lib/prisma";
import { UserRole } from "@prisma/client";
import { auth } from "@/auth";
import { revalidatePath } from "next/cache";

const checkManagerAuth = async () => {
  const session = await auth();
  const user = session?.user as { id: string; role: UserRole } | undefined;
  if (!user || (user.role !== UserRole.ADMIN && user.role !== UserRole.MANAGER)) {
    throw new Error("Unauthorized: Lead management requires Manager or Admin access.");
  }
  return user;
};

export async function getCategories() {
  await checkManagerAuth();
  return prisma.leadCategory.findMany({
    include: {
      _count: {
        select: { leads: true }
      }
    },
    orderBy: { createdAt: "asc" }
  });
}

export async function createCategory(data: { name: string; description?: string; color?: string; icon?: string }) {
  await checkManagerAuth();
  
  const trimmedName = data.name.trim();
  if (!trimmedName) {
    throw new Error("Category name is required.");
  }

  let baseSlug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!baseSlug) baseSlug = "category";

  // Check if name already exists
  const existingName = await prisma.leadCategory.findFirst({
    where: { name: { equals: trimmedName, mode: "insensitive" } }
  });
  if (existingName) {
    throw new Error(`Category "${trimmedName}" already exists.`);
  }

  // Ensure unique slug
  let slug = baseSlug;
  let counter = 1;
  while (await prisma.leadCategory.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  
  const category = await prisma.leadCategory.create({
    data: {
      name: trimmedName,
      slug,
      description: data.description?.trim() || null,
      color: data.color || "#3b82f6",
      icon: data.icon || "building",
    }
  });
  
  revalidatePath("/dashboard/leads");
  return category;
}

export async function updateCategory(id: string, data: { name: string; description?: string; color?: string; icon?: string }) {
  await checkManagerAuth();
  
  const trimmedName = data.name.trim();
  if (!trimmedName) {
    throw new Error("Category name is required.");
  }

  // Check if another category has this name
  const existingName = await prisma.leadCategory.findFirst({
    where: { 
      name: { equals: trimmedName, mode: "insensitive" },
      id: { not: id }
    }
  });
  if (existingName) {
    throw new Error(`Another category with name "${trimmedName}" already exists.`);
  }

  let baseSlug = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  if (!baseSlug) baseSlug = "category";

  let slug = baseSlug;
  let counter = 1;
  while (await prisma.leadCategory.findFirst({ where: { slug, id: { not: id } } })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }
  
  const category = await prisma.leadCategory.update({
    where: { id },
    data: {
      name: trimmedName,
      slug,
      description: data.description?.trim() || null,
      color: data.color || "#3b82f6",
      icon: data.icon || "building",
    }
  });
  
  revalidatePath("/dashboard/leads");
  return category;
}

export async function deleteCategory(id: string) {
  await checkManagerAuth();
  
  const category = await prisma.leadCategory.findUnique({
    where: { id },
    include: { _count: { select: { leads: true } } }
  });
  
  if (!category) throw new Error("Category not found");
  if (category._count.leads > 0) {
    throw new Error(`Cannot delete category "${category.name}" because it contains ${category._count.leads} lead(s). Please reassign or remove them first.`);
  }
  
  await prisma.leadCategory.delete({ where: { id } });
  revalidatePath("/dashboard/leads");
  return { success: true };
}
