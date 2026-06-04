import { api } from "@/lib/api";

// ====== Types ======

export type Category = {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
};

export type Brand = {
  id: string;
  name: string;
  active: boolean;
};

export type ProductImage = {
  id: string;
  url: string;
  isPrimary: boolean;
};

export type Product = {
  id: string;
  sku: string;
  barcode?: string | null;
  name: string;
  description?: string | null;
  categoryId?: string | null;
  brandId?: string | null;
  category?: Category | null;
  brand?: Brand | null;
  costPrice: string | number;
  salePrice: string | number;
  profitMargin: string | number;
  estimatedProfit: string | number;
  stockQty: string | number;
  minStock: string | number;
  unit: string;
  color?: string | null;
  size?: string | null;
  variation?: string | null;
  status: "ACTIVE" | "INACTIVE";
  images: ProductImage[];
  createdAt: string;
};

export type Paginated<T> = {
  data: T[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

export type StockMovement = {
  id: string;
  type: "IN" | "OUT" | "ADJUSTMENT" | "RETURN_IN" | "RETURN_OUT" | "TRANSFER";
  quantity: string | number;
  unitCost?: string | number | null;
  reason?: string | null;
  notes?: string | null;
  createdAt: string;
  product: { id: string; name: string; sku: string; unit: string };
  user?: { id: string; name: string } | null;
  supplier?: { id: string; companyName: string } | null;
};

// ====== APIs ======

export const categoriesApi = {
  list: (q?: string) =>
    api
      .get<{ data: Category[] }>("/categories", { params: { q } })
      .then((r) => r.data.data),
  create: (data: { name: string; description?: string }) =>
    api.post<Category>("/categories", data).then((r) => r.data),
  update: (id: string, data: Partial<Category>) =>
    api.put<Category>(`/categories/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/categories/${id}`),
};

export const brandsApi = {
  list: (q?: string) =>
    api.get<{ data: Brand[] }>("/brands", { params: { q } }).then((r) => r.data.data),
  create: (data: { name: string }) =>
    api.post<Brand>("/brands", data).then((r) => r.data),
  update: (id: string, data: Partial<Brand>) =>
    api.put<Brand>(`/brands/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/brands/${id}`),
};

export const productsApi = {
  list: (params: {
    page?: number;
    pageSize?: number;
    q?: string;
    categoryId?: string;
    brandId?: string;
    status?: string;
    lowStock?: boolean;
  }) =>
    api.get<Paginated<Product>>("/products", { params }).then((r) => r.data),
  get: (id: string) => api.get<Product>(`/products/${id}`).then((r) => r.data),
  create: (data: Partial<Product>) =>
    api.post<Product>("/products", data).then((r) => r.data),
  update: (id: string, data: Partial<Product>) =>
    api.put<Product>(`/products/${id}`, data).then((r) => r.data),
  remove: (id: string) => api.delete(`/products/${id}`),
  uploadImages: (id: string, files: File[]) => {
    const fd = new FormData();
    files.forEach((f) => fd.append("images", f));
    return api
      .post<ProductImage[]>(`/products/${id}/images`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },
  removeImage: (id: string, imageId: string) =>
    api.delete(`/products/${id}/images/${imageId}`),
  lowStock: () =>
    api.get<{ data: Product[] }>("/products/low-stock").then((r) => r.data.data),
  summary: () =>
    api
      .get<{
        totalProducts: number;
        activeProducts: number;
        lowStockProducts: number;
        totalStockUnits: number;
      }>("/products/summary")
      .then((r) => r.data),
};

export const movementsApi = {
  list: (params: { page?: number; pageSize?: number; productId?: string; type?: string }) =>
    api
      .get<Paginated<StockMovement>>("/stock-movements", { params })
      .then((r) => r.data),
  create: (data: {
    productId: string;
    type: string;
    quantity: number;
    unitCost?: number;
    supplierId?: string | null;
    reason?: string;
    notes?: string;
  }) => api.post<StockMovement>("/stock-movements", data).then((r) => r.data),
};
