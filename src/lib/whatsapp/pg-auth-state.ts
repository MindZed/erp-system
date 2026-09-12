import { initAuthCreds, BufferJSON, AuthenticationState, SignalDataTypeMap } from "@whiskeysockets/baileys";
import prisma from "../prisma";

export async function getPostgresAuthState(): Promise<{ state: AuthenticationState, saveCreds: () => Promise<void> }> {
  // Helpers
  const writeData = async (data: any, id: string) => {
    try {
      const serialized = JSON.stringify(data, BufferJSON.replacer);
      await prisma.whatsAppAuthState.upsert({
        where: { id },
        update: { data: serialized },
        create: { id, data: serialized },
      });
    } catch (error) {
      console.error(`Error writing auth state for '${id}' to DB:`, error);
      throw error;
    }
  };

  const readData = async (id: string) => {
    try {
      const record = await prisma.whatsAppAuthState.findUnique({
        where: { id },
      });
      if (record?.data) {
        return JSON.parse(record.data, BufferJSON.reviver);
      }
      return null;
    } catch (error) {
      console.error(`Error reading auth state for '${id}' from DB:`, error);
      throw error;
    }
  };

  const removeData = async (id: string) => {
    try {
      await prisma.whatsAppAuthState.deleteMany({
        where: { id },
      });
    } catch (error) {
      console.error(`Error removing auth state for '${id}' from DB:`, error);
    }
  };

  // 1. Fetch credentials
  let creds = await readData("creds");
  if (!creds) {
    creds = initAuthCreds();
    await writeData(creds, "creds");
  }

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data: { [key: string]: SignalDataTypeMap[typeof type] } = {};
          await Promise.all(
            ids.map(async (id) => {
              try {
                const value = await readData(`${type}-${id}`);
                if (value) {
                  // Determine structure based on type for parsing
                  if (type === "app-state-sync-key" && value) {
                    data[id] = value;
                  } else {
                    data[id] = value;
                  }
                }
              } catch {
                // Individual key miss or read error
              }
            })
          );
          return data;
        },
        set: async (data) => {
          const tasks: Promise<void>[] = [];
          for (const category in data) {
            for (const id in (data as any)[category]) {
              const value = (data as any)[category][id];
              const dbId = `${category}-${id}`;
              if (value) {
                tasks.push(writeData(value, dbId));
              } else {
                tasks.push(removeData(dbId));
              }
            }
          }
          await Promise.all(tasks);
        },
      },
    },
    saveCreds: () => writeData(creds, "creds"),
  };
}
