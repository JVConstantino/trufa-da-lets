import { Client, Databases, ID, Query } from 'appwrite';

// Configuração Appwrite
const APPWRITE_ENDPOINT = 'https://teste-appwrite.m2lqbf.easypanel.host/v1';
const APPWRITE_PROJECT_ID = '696e60f7002880481202';
const DATABASE_ID = 'trufas_db'; // Você precisará criar este banco no Appwrite Console

// Inicialização do cliente Appwrite
const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT)
  .setProject(APPWRITE_PROJECT_ID);

export const databases = new Databases(client);

// Collection IDs - Criar no Appwrite Console
const COLLECTIONS = {
  ingredients: 'ingredients',
  recipes: 'recipes',
  sales: 'sales'
} as const;

type CollectionName = keyof typeof COLLECTIONS;

export const initDB = async (): Promise<boolean> => {
  try {
    // Testa a conexão tentando listar documentos
    await databases.listDocuments(DATABASE_ID, COLLECTIONS.ingredients, [
      Query.limit(1)
    ]);
    console.log('Conectado ao Appwrite com sucesso.');
    return true;
  } catch (error: any) {
    // Se o erro for 404 (collection não existe), a conexão está ok, só falta criar as collections
    if (error?.code === 404) {
      console.warn('Conexão OK, mas as collections ainda não foram criadas no Appwrite.');
      console.warn('Por favor, crie as collections: ingredients, recipes, sales no Appwrite Console.');
      return true;
    }
    console.error('Erro de conexão com Appwrite:', error);
    return false;
  }
};

export const getAll = async (storeName: CollectionName) => {
  try {
    const response = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS[storeName],
      [Query.limit(1000)] // Limite alto para pegar todos os documentos
    );
    
    // Mapeia os documentos para o formato esperado pela aplicação
    return response.documents.map(doc => ({
      ...doc,
      id: doc.$id, // Usa o $id do Appwrite como id
    }));
  } catch (error: any) {
    if (error?.code === 404) {
      console.warn(`Collection ${storeName} não encontrada. Retornando array vazio.`);
      return [];
    }
    console.error(`Erro ao buscar ${storeName}:`, error);
    return [];
  }
};

export const syncStore = async (storeName: CollectionName, items: any[]) => {
  try {
    if (items.length === 0) {
      return;
    }

    // Busca todos os documentos atuais do banco
    const currentDocs = await databases.listDocuments(
      DATABASE_ID,
      COLLECTIONS[storeName],
      [Query.limit(1000)]
    );
    const existingIds = new Set(currentDocs.documents.map(doc => doc.$id));
    const localIds = new Set(items.map(item => item.id));

    // 1. Upsert: Criar ou atualizar cada item
    for (const item of items) {
      const { id, ...data } = item;
      
      // Remove campos do Appwrite se existirem
      delete data.$id;
      delete data.$createdAt;
      delete data.$updatedAt;
      delete data.$permissions;
      delete data.$databaseId;
      delete data.$collectionId;

      try {
        if (existingIds.has(id)) {
          // Atualiza documento existente
          await databases.updateDocument(DATABASE_ID, COLLECTIONS[storeName], id, data);
        } else {
          // Cria novo documento com o ID especificado
          await databases.createDocument(DATABASE_ID, COLLECTIONS[storeName], id, data);
        }
      } catch (docError: any) {
        // Se o documento não existe ao tentar atualizar, cria
        if (docError?.code === 404) {
          await databases.createDocument(DATABASE_ID, COLLECTIONS[storeName], id, data);
        } else {
          console.error(`Erro ao sincronizar documento ${id}:`, docError);
        }
      }
    }

    // 2. Remove documentos que não estão mais na lista local
    for (const doc of currentDocs.documents) {
      if (!localIds.has(doc.$id)) {
        try {
          await databases.deleteDocument(DATABASE_ID, COLLECTIONS[storeName], doc.$id);
        } catch (deleteError) {
          console.error(`Erro ao excluir documento ${doc.$id}:`, deleteError);
        }
      }
    }

  } catch (error: any) {
    if (error?.code === 404) {
      console.warn(`Collection ${storeName} não encontrada. Crie-a no Appwrite Console.`);
      return;
    }
    console.error(`Erro ao sincronizar ${storeName}:`, error);
  }
};

// Helper para gerar IDs únicos (compatível com o formato UUID usado anteriormente)
export const generateId = (): string => {
  return ID.unique();
};