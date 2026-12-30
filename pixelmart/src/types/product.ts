export interface Product {
  _id: string;
  name: string;
  slug: string;
  category: string;
  shortDescription: string;
  fullDescription: string;
  thumbnail: string;
  previewImages: string[];
  fileKey: string;
  price: number;
  discountPrice: number | null;
  tags: string[];
  fileType: string;
  fileSize: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  storeName?: string;
  status: "approved" | "pending" | "rejected" | "archived";
  rejectionReason?: string | null;
  totalSales: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  updatedAt: string;
}
