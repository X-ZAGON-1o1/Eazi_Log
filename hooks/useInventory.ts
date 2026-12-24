import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../services/api";

export interface Product {
  _id: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  reorderLevel?: number;
  description?: string;
  isLowStock?: boolean;
  images?: string[];
  video?: string;
}

// 1. Fetch all products
export const useProducts = (search?: string, category?: string) => {
  return useQuery<Product[]>({
    queryKey: ["products", search, category],
    queryFn: async () => {
      const res = await api.get("/api/products");
      const raw = res.data?.data || res.data?.products || res.data;
      return Array.isArray(raw) ? raw : [];
    },
    staleTime: 1000 * 30,
  });
};

// 2. Fetch single product by ID
export function useProduct(id: string) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const response = await api.get(`/api/products/${id}`);
      return (response.data.product || response.data) as Product;
    },
    enabled: !!id,
  });
}

// 3. Create Product (Multipart Form Data for images/video support)
export function useAddProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      sku: string;
      price: number;
      quantity: number;
      reorderLevel?: number;
      description?: string;
      imageUri?: string;
    }) => {
      const formData = new FormData();
      formData.append("name", payload.name);
      formData.append("sku", payload.sku);
      formData.append("price", String(payload.price));
      formData.append("quantity", String(payload.quantity));
      if (payload.reorderLevel !== undefined) {
        formData.append("reorderLevel", String(payload.reorderLevel));
      }
      if (payload.description) {
        formData.append("description", payload.description);
      }

      if (payload.imageUri) {
        const filename = payload.imageUri.split("/").pop() || "photo.jpg";
        const match = /\.(\w+)$/.exec(filename);
        const type = match ? `image/${match[1]}` : `image/jpeg`;

        formData.append("images", {
          uri: payload.imageUri,
          name: filename,
          type,
        } as any);
      }

      const response = await api.post("/api/products", formData);
      return response.data.product || response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

// 4. Add Incoming Stock (matches POST /api/transactions/stock-in)
export function useStockIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      product: string; // product ID
      supplier?: string;
      quantity: number;
      notes?: string;
    }) => {
      const response = await api.post("/api/transactions/stock-in", payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

// 5. Record a Sale (matches POST /api/sales)
export function useRecordSale() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      productId: string;
      quantity: number;
      note?: string;
    }) => {
      const response = await api.post("/api/sales", payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
