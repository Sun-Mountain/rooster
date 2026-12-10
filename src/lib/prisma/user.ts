import db from "@/lib/prisma";
import { User, Prisma } from "@client";

interface UserWithSelectedFields {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  pronouns: string | null;
}

// DELETE

export const deleteUserById = async (id: string): Promise<User> => {
  return await db.user.delete({
    where: { id },
  });
};

// GET

// Get a list of all users
export const getAllUsers = async (): Promise<UserWithSelectedFields[]> => {
  return await db.user.findMany({
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      role: true,
      pronouns: true
    },
  });
};

// Get user by a specified user id
export const getUserById = async (id: string): Promise<User | null> => {
  return await db.user.findUnique({
    where: { id },
  });
};

// Update info for a single user based on a user id. The user id will remain the same but all other fields may be changed
export const updateUserById = async (userId: string, data: Prisma.UserUpdateInput): Promise<User> => {
  return await db.user.update({
    where: {
      id: userId,
    },
    data,
  });
};

export const deactivateUserById = async (userId: string): Promise<User> => {
  return await db.user.update({
    where: {
      id: userId,
    },
    data: {
      profileActive: false,
    },
  });
};

// Create a new user in the database
export const createUser = async (data: Prisma.UserCreateInput): Promise<User> => {
  return await db.user.create({
    data,
  });
};