// types/inventory.ts
export type UserRole = 'Admin' | 'Manager' | 'Staff';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  profilePic?: string;
}

export interface Product {
  _id: string;
  name: string;
  sku: string;
  description?: string;
  price: number;
  quantity: number;
  reorderLevel: number;
  isLowStock?: boolean;
  images?: string[];
  video?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SalePayload {
  productId: string;
  quantity: number;
  notes?: string;
}

export interface StockInPayload {
  productId: string;
  supplierId?: string;
  quantity: number;
  notes?: string;
}