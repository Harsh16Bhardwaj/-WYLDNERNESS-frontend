export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export type CollectionGroup = 'wear' | 'carry' | 'dwell';

export type Availability = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface RatingSummary {
  average: number | null;
  count: number;
  includesDemoReviews: boolean;
}

export interface ProductColor {
  color: string;
  colorName: string;
  colorHex: string;
  primaryImageUrl: string;
  hoverImageUrl: string | null;
  startingPriceMinor: number;
  compareAtPriceMinor: number;
  available: boolean;
  availability: Availability;
  defaultVariantId: string;
  priceRangeMinor: {
    min: number;
    max: number;
  };
}

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  category: {
    id: string;
    slug: string;
    name: string;
  };
  collectionGroup: CollectionGroup;
  shortDescription: string;
  badge: string | null;
  startingPriceMinor: number;
  compareAtPriceMinor: number;
  discountPercent: number;
  priceRangeMinor: {
    min: number;
    max: number;
  };
  rating: RatingSummary;
  defaultColor: string;
  mainImageUrl: string;
  colors: ProductColor[];
  matchingVariantIds: string[];
  availability: Availability;
}

export interface ProductVariant {
  id: string;
  sku: string;
  options: {
    color: string;
    size: string;
  };
  colorHex: string;
  priceMinor: number;
  compareAtPriceMinor: number;
  availableStock: number;
  maxOrderQuantity: number;
  availability: Availability;
  weightG: number | null;
  primaryImageUrl: string;
}

export interface ProductImage {
  id: string;
  url: string;
  alt: string;
  role: string;
  color: string;
  sortOrder: number;
}

export interface ProductDetail extends ProductSummary {
  description: string;
  features: string[];
  materials: string[];
  specifications: Record<string, unknown>;
  specificationStatus: string;
  care: string[];
  gender: string;
  fit: string | null;
  sizeGuideId: string | null;
  defaultVariantId: string;
  variants: ProductVariant[];
  galleryByColor: Record<string, ProductImage[]>;
  personalization: {
    activities: string[];
    seasons: string[];
    conditions: string[];
    tripDuration: string[];
    carryStyle: string;
    useCase: string;
  };
  shipping: {
    dispatchDays: number[];
    returnDays: number;
    warrantyMonths: number;
    policyStatus: string;
  };
  relatedProductIds: string[];
}

export interface CategorySummary {
  id: string;
  slug: string;
  name: string;
  collectionGroup: CollectionGroup;
  productCount: number;
  sizes: string[];
}

export interface FilterOptions {
  colors: {
    value: string;
    label: string;
    hex: string;
  }[];
  activities: string[];
  priceRangeMinor: {
    min: number;
    max: number;
  };
}

export interface CategoriesResponse {
  categories: CategorySummary[];
  collectionGroups: {
    id: CollectionGroup;
    name: string;
    productCount: number;
  }[];
  filterOptions: FilterOptions;
}

export interface ProductListResponse {
  items: ProductSummary[];
  totalItems: number;
}

export interface Review {
  id: string;
  productId: string;
  reviewerName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  isDemo: boolean;
}

export interface ReviewsResponse {
  reviews: Review[];
  summary: RatingSummary & {
    distribution: Record<number, number>;
  };
}
